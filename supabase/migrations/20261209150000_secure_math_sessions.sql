-- Secure Math Sessions — single migration
-- Apply only after reviewing the matching frontend integration.
-- Correct answers remain in private.math_sessions.answer_key.
-- Clients can only start sessions and submit answers; they cannot award rewards.

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS private.math_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  level smallint NOT NULL CHECK (level BETWEEN 1 AND 4),
  exercise_type text NOT NULL,
  presentation jsonb NOT NULL CHECK (jsonb_typeof(presentation) = 'object'),
  answer_key text NOT NULL,
  attempts smallint NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 3),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','failed')),
  reward_awarded boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 minutes')
);
CREATE INDEX IF NOT EXISTS math_sessions_user_created_idx
  ON private.math_sessions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS math_sessions_active_idx
  ON private.math_sessions(user_id, status, expires_at);

CREATE TABLE IF NOT EXISTS private.math_session_attempts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES private.math_sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  request_id uuid NOT NULL,
  answer text NOT NULL,
  is_correct boolean NOT NULL,
  attempt_number smallint NOT NULL CHECK (attempt_number BETWEEN 1 AND 3),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(session_id, request_id),
  UNIQUE(session_id, attempt_number)
);
REVOKE ALL ON ALL TABLES IN SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO postgres, service_role;

-- One authoritative generator for all 24 exercise types.
CREATE OR REPLACE FUNCTION public.start_math_session(p_level integer, p_exercise_type text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, private, auth
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_p jsonb;
  v_answer text;
  v_a integer; v_b integer; v_c integer; v_d integer;
  v_i integer; v_arr jsonb; v_opts jsonb;
  v_emoji text; v_emoji2 text; v_kind text;
  v_id uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT (
    (p_level = 1 AND p_exercise_type = ANY(ARRAY['count','shapes','sort','compare','colors','bigsmall'])) OR
    (p_level = 2 AND p_exercise_type = ANY(ARRAY['abacus','building','3dshapes','patterns','neighbors','comparenum'])) OR
    (p_level = 3 AND p_exercise_type = ANY(ARRAY['count20','problems','measurement','charts','doubles','missing'])) OR
    (p_level = 4 AND p_exercise_type = ANY(ARRAY['count100','multiplication','puzzles','spatial','division','addbig']))
  ) THEN RAISE EXCEPTION 'Invalid level or exercise type'; END IF;

  CASE p_exercise_type
    WHEN 'count' THEN
      v_a := 1 + floor(random()*5)::int;
      v_emoji := (ARRAY['🐰','🐶','🐱','🐼','🐨'])[1+floor(random()*5)::int];
      v_p := jsonb_build_object('kind','count','count',v_a,'emoji',v_emoji,'options',jsonb_build_array(1,2,3,4,5));
      v_answer := v_a::text;
    WHEN 'shapes' THEN
      v_emoji := (ARRAY['circle','square','triangle','star'])[1+floor(random()*4)::int];
      v_arr := '["circle","square","triangle","star","circle","square","triangle","star"]'::jsonb;
      v_p := jsonb_build_object('kind','shapes','target',v_emoji,'options',v_arr);
      v_answer := v_emoji;
    WHEN 'sort' THEN
      v_p := jsonb_build_object('kind','sort','items','[{"id":1,"size":1,"label":"🟢"},{"id":2,"size":2,"label":"🟢"},{"id":3,"size":3,"label":"🟢"}]'::jsonb);
      v_answer := '[1,2,3]';
    WHEN 'compare' THEN
      v_a := 1+floor(random()*5)::int;
      v_b := 1+floor(random()*5)::int;
      WHILE v_b=v_a LOOP v_b := 1+floor(random()*5)::int; END LOOP;
      v_emoji := (ARRAY['🍎','🍐','🍊','🍇','🍓'])[1+floor(random()*5)::int];
      v_p := jsonb_build_object('kind','compare','a',v_a,'b',v_b,'emoji',v_emoji,'choices',jsonb_build_array('a','b'));
      v_answer := CASE WHEN v_a>v_b THEN 'a' ELSE 'b' END;
    WHEN 'colors' THEN
      v_emoji := (ARRAY['red','blue','yellow','green','orange','purple'])[1+floor(random()*6)::int];
      v_p := jsonb_build_object('kind','colors','target',v_emoji,'options','["red","blue","yellow","green","orange","purple"]'::jsonb);
      v_answer := v_emoji;
    WHEN 'bigsmall' THEN
      v_emoji := (ARRAY['🐘','🍎','⭐','🎈','🐻','🚗'])[1+floor(random()*6)::int];
      v_kind := CASE WHEN random() > 0.5 THEN 'big' ELSE 'small' END;
      v_a := CASE WHEN random() > 0.5 THEN 0 ELSE 1 END;
      v_p := jsonb_build_object('kind','bigsmall','emoji',v_emoji,'target',v_kind,'left_size',CASE WHEN v_a=0 THEN v_kind ELSE CASE WHEN v_kind='big' THEN 'small' ELSE 'big' END END,'right_size',CASE WHEN v_a=1 THEN v_kind ELSE CASE WHEN v_kind='big' THEN 'small' ELSE 'big' END END);
      v_answer := CASE WHEN (v_kind='big' AND v_a=0) OR (v_kind='small' AND v_a=1) THEN 'left' ELSE 'right' END;
    WHEN 'abacus' THEN
      v_a := 1+floor(random()*10)::int;
      v_p := jsonb_build_object('kind','abacus','count',v_a,'options','[1,2,3,4,5,6,7,8,9,10]'::jsonb);
      v_answer := v_a::text;
    WHEN 'building' THEN
      v_a := 1+floor(random()*5)::int; v_b := 1+floor(random()*5)::int;
      IF random()>0.5 THEN v_p:=jsonb_build_object('kind','building','expression',v_a||' + '||v_b,'options','[1,2,3,4,5,6,7,8,9,10]'::jsonb); v_answer:=(v_a+v_b)::text;
      ELSE v_c:=greatest(v_a,v_b); v_d:=least(v_a,v_b); v_p:=jsonb_build_object('kind','building','expression',v_c||' - '||v_d,'options','[1,2,3,4,5,6,7,8,9,10]'::jsonb); v_answer:=(v_c-v_d)::text; END IF;
    WHEN '3dshapes' THEN
      v_emoji := (ARRAY['cube','sphere','pyramid','cylinder'])[1+floor(random()*4)::int];
      v_p := jsonb_build_object('kind','3dshapes','target',v_emoji,'options','["cube","sphere","pyramid","cylinder"]'::jsonb);
      v_answer := v_emoji;
    WHEN 'patterns' THEN
      v_a:=1+floor(random()*4)::int; v_b:=1+floor(random()*3)::int;
      IF v_b>=v_a THEN v_b:=v_b+1; END IF;
      v_emoji:=(ARRAY['🔴','🔵','🟡','🟢'])[v_a];
      v_emoji2:=(ARRAY['🔴','🔵','🟡','🟢'])[v_b];
      v_p:=jsonb_build_object('kind','patterns','sequence',jsonb_build_array(v_emoji,v_emoji2,v_emoji,v_emoji2,v_emoji),'options',jsonb_build_array(v_emoji,v_emoji2,'🟡','🟢'));
      v_answer:=v_emoji2;
    WHEN 'neighbors' THEN
      v_a:=1+floor(random()*9)::int;
      v_p:=jsonb_build_object('kind','neighbors','number',v_a,'options',jsonb_build_array(v_a,v_a+1,v_a+2, greatest(1,v_a-1)));
      v_answer:=(v_a+1)::text;
    WHEN 'comparenum' THEN
      v_a:=1+floor(random()*10)::int; v_b:=1+floor(random()*10)::int;
      WHILE v_b=v_a LOOP v_b:=1+floor(random()*10)::int; END LOOP;
      v_p:=jsonb_build_object('kind','comparenum','a',v_a,'b',v_b,'choices',jsonb_build_array('a','b'));
      v_answer:=CASE WHEN v_a>v_b THEN 'a' ELSE 'b' END;
    WHEN 'count20' THEN
      v_a:=1+floor(random()*20)::int;
      v_arr:=jsonb_build_array(v_a);
      WHILE jsonb_array_length(v_arr)<4 LOOP
        v_b:=greatest(1,least(20,v_a+floor(random()*7)::int-3));
        IF NOT v_arr @> jsonb_build_array(v_b) THEN v_arr:=v_arr||jsonb_build_array(v_b); END IF;
      END LOOP;
      v_p:=jsonb_build_object('kind','count20','number',v_a,'tens',floor(v_a/10.0)::int,'ones',v_a%10,'options',v_arr);
      v_answer:=v_a::text;
    WHEN 'problems' THEN
      v_a:=2+floor(random()*6)::int; v_b:=1+floor(random()*5)::int;
      v_kind:=CASE WHEN random()>0.5 THEN 'add' ELSE 'subtract' END;
      v_emoji:=(ARRAY['🥕','🍎','🌸'])[1+floor(random()*3)::int];
      IF v_kind='add' THEN v_c:=v_a+v_b; v_p:=jsonb_build_object('kind','problems','operation','add','first',v_a,'second',v_b,'emoji',v_emoji,'answer_options',jsonb_build_array(v_c,greatest(1,v_c-1),v_c+1,v_c+2));
      ELSE v_c:=v_a; v_p:=jsonb_build_object('kind','problems','operation','subtract','first',v_a+v_b,'removed',v_b,'emoji',v_emoji,'answer_options',jsonb_build_array(v_c,greatest(1,v_c-1),v_c+1,v_c+2)); END IF;
      v_answer:=v_c::text;
    WHEN 'measurement' THEN
      v_i:=1+floor(random()*3)::int;
      IF v_i=1 THEN v_p:=jsonb_build_object('kind','measurement','question','longer','items','[{"emoji":"🚂","value":5},{"emoji":"🚗","value":2},{"emoji":"✏️","value":1}]'::jsonb); v_answer:='🚂';
      ELSIF v_i=2 THEN v_p:=jsonb_build_object('kind','measurement','question','heavier','items','[{"emoji":"🐘","value":5},{"emoji":"🐈","value":2},{"emoji":"🐭","value":1}]'::jsonb); v_answer:='🐘';
      ELSE v_p:=jsonb_build_object('kind','measurement','question','taller','items','[{"emoji":"🌳","value":5},{"emoji":"🌷","value":2},{"emoji":"🍄","value":1}]'::jsonb); v_answer:='🌳'; END IF;
    WHEN 'charts' THEN
      v_a:=1+floor(random()*5)::int; v_b:=1+floor(random()*5)::int; v_c:=1+floor(random()*5)::int;
      v_i:=CASE WHEN v_a>=v_b AND v_a>=v_c THEN 1 WHEN v_b>=v_c THEN 2 ELSE 3 END;
      v_p:=jsonb_build_object('kind','charts','labels','["🍎","🍌","🍇"]'::jsonb,'values',jsonb_build_array(v_a,v_b,v_c));
      v_answer:=CASE v_i WHEN 1 THEN '🍎' WHEN 2 THEN '🍌' ELSE '🍇' END;
    WHEN 'doubles' THEN
      v_a:=1+floor(random()*9)::int; v_b:=v_a*2;
      v_p:=jsonb_build_object('kind','doubles','number',v_a,'options',jsonb_build_array(v_b,greatest(1,v_b-1),v_b+1,v_b+2));
      v_answer:=v_b::text;
    WHEN 'missing' THEN
      v_a:=1+floor(random()*8)::int; v_b:=1+floor(random()*8)::int; v_c:=v_a+v_b;
      v_p:=jsonb_build_object('kind','missing','first',v_a,'sum',v_c,'options',jsonb_build_array(v_b,greatest(1,v_b-1),least(16,v_b+1),least(16,v_b+2)));
      v_answer:=v_b::text;
    WHEN 'count100' THEN
      v_a:=1+floor(random()*99)::int;
      v_p:=jsonb_build_object('kind','count100','number',v_a);
      v_answer:=CASE WHEN v_a%2=0 THEN 'even' ELSE 'odd' END;
    WHEN 'multiplication' THEN
      v_a:=2+floor(random()*4)::int; v_b:=2+floor(random()*4)::int; v_c:=v_a*v_b;
      v_emoji:=(ARRAY['🍓','⭐','🍎','🌸'])[1+floor(random()*4)::int];
      v_p:=jsonb_build_object('kind','multiplication','groups',v_a,'per_group',v_b,'emoji',v_emoji,'options',jsonb_build_array(v_c,greatest(1,v_c-1),v_c+1,v_c+2));
      v_answer:=v_c::text;
    WHEN 'puzzles' THEN
      v_a:=1+floor(random()*5)::int; v_b:=(ARRAY[1,2,2,3,5])[1+floor(random()*5)::int];
      v_p:=jsonb_build_object('kind','puzzles','sequence',jsonb_build_array(v_a,v_a+v_b,v_a+2*v_b,v_a+3*v_b),'options',jsonb_build_array(v_a+4*v_b,greatest(0,v_a+4*v_b-1),v_a+4*v_b+1,v_a+4*v_b+2));
      v_answer:=(v_a+4*v_b)::text;
    WHEN 'spatial' THEN
      v_emoji:=(ARRAY['🐶','🚗','🌳','⭐','🎈'])[1+floor(random()*5)::int];
      v_p:=jsonb_build_object('kind','spatial','target',v_emoji,'options','["🐶","🚗","🌳","⭐","🎈"]'::jsonb);
      v_answer:=v_emoji;
    WHEN 'division' THEN
      v_a:=2+floor(random()*4)::int; v_b:=2+floor(random()*4)::int; v_c:=v_a*v_b;
      v_p:=jsonb_build_object('kind','division','total',v_c,'groups',v_a,'options',jsonb_build_array(v_b,greatest(1,v_b-1),least(12,v_b+1),least(12,v_b+2)));
      v_answer:=v_b::text;
    WHEN 'addbig' THEN
      v_a:=(1+floor(random()*8)::int)*10+floor(random()*10)::int;
      v_b:=1+floor(random()*(99-v_a))::int; v_c:=v_a+v_b;
      v_p:=jsonb_build_object('kind','addbig','a',v_a,'b',v_b,'options',jsonb_build_array(v_c,greatest(1,v_c-1),least(100,v_c+1),least(100,v_c+2)));
      v_answer:=v_c::text;
  END CASE;

  INSERT INTO private.math_sessions(user_id,level,exercise_type,presentation,answer_key)
  VALUES(v_user,p_level,p_exercise_type,v_p,v_answer)
  RETURNING id INTO v_id;
  RETURN jsonb_build_object('session_id',v_id,'level',p_level,'exercise_type',p_exercise_type,
    'presentation',v_p,'attempts',0,'max_attempts',3,'status','active');
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_math_answer(
  p_session_id uuid,
  p_answer text,
  p_request_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, private, auth
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_s private.math_sessions%ROWTYPE;
  v_old private.math_session_attempts%ROWTYPE;
  v_attempt smallint;
  v_correct boolean;
  v_stars integer;
  v_xp integer;
  v_tickets integer;
  v_progress public.user_progress%ROWTYPE;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_session_id IS NULL OR p_request_id IS NULL OR p_answer IS NULL OR length(p_answer)>200 THEN
    RAISE EXCEPTION 'Invalid answer request';
  END IF;
  SELECT * INTO v_s FROM private.math_sessions
   WHERE id=p_session_id AND user_id=v_user FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Session not found'; END IF;

  SELECT * INTO v_old FROM private.math_session_attempts
   WHERE session_id=v_s.id AND request_id=p_request_id;
  IF FOUND THEN
    RETURN jsonb_build_object('correct',v_old.is_correct,'attempts',v_old.attempt_number,
      'remaining_attempts',3-v_old.attempt_number,'session_status',v_s.status,
      'reward_awarded',v_s.reward_awarded,'idempotent_replay',true);
  END IF;
  IF v_s.status <> 'active' OR v_s.expires_at <= now() THEN
    RAISE EXCEPTION 'Session is not active or has expired';
  END IF;
  IF v_s.attempts >= 3 THEN RAISE EXCEPTION 'No attempts remaining'; END IF;

  v_attempt:=v_s.attempts+1;
  v_correct := btrim(p_answer)=v_s.answer_key;
  INSERT INTO private.math_session_attempts(session_id,user_id,request_id,answer,is_correct,attempt_number)
  VALUES(v_s.id,v_user,p_request_id,btrim(p_answer),v_correct,v_attempt);

  UPDATE private.math_sessions SET attempts=v_attempt,
    status=CASE WHEN v_correct THEN 'completed' WHEN v_attempt=3 THEN 'failed' ELSE 'active' END,
    completed_at=CASE WHEN v_correct OR v_attempt=3 THEN now() ELSE NULL END
  WHERE id=v_s.id RETURNING * INTO v_s;

  IF v_correct AND NOT v_s.reward_awarded THEN
    v_stars:=1;
    v_xp:=10;
    v_tickets:=CASE WHEN v_s.level IN (1,3,4) THEN 1 ELSE 0 END;
    INSERT INTO public.user_progress(user_id,stars,experience,level,daily_streak,game_tickets,last_activity_date,updated_at)
    VALUES(v_user,v_stars,v_xp,1,1,v_tickets,(now() AT TIME ZONE 'UTC')::date,now())
    ON CONFLICT(user_id) DO UPDATE SET
      stars=COALESCE(public.user_progress.stars,0)+EXCLUDED.stars,
      experience=COALESCE(public.user_progress.experience,0)+EXCLUDED.experience,
      level=floor((COALESCE(public.user_progress.experience,0)+EXCLUDED.experience)/100.0)::integer+1,
      game_tickets=COALESCE(public.user_progress.game_tickets,0)+EXCLUDED.game_tickets,
      daily_streak=CASE
        WHEN public.user_progress.last_activity_date=(now() AT TIME ZONE 'UTC')::date THEN COALESCE(public.user_progress.daily_streak,0)
        WHEN public.user_progress.last_activity_date=(now() AT TIME ZONE 'UTC')::date-1 THEN COALESCE(public.user_progress.daily_streak,0)+1
        ELSE 1 END,
      last_activity_date=(now() AT TIME ZONE 'UTC')::date,
      updated_at=now()
    RETURNING * INTO v_progress;

    UPDATE private.math_sessions SET reward_awarded=true WHERE id=v_s.id;
    v_s.reward_awarded:=true;
  END IF;

  RETURN jsonb_build_object(
    'correct',v_correct,'attempts',v_attempt,'remaining_attempts',3-v_attempt,
    'session_status',v_s.status,'reward_awarded',v_s.reward_awarded,
    'reward',CASE WHEN v_correct THEN jsonb_build_object('stars',1,'experience',10,'tickets',CASE WHEN v_s.level IN (1,3,4) THEN 1 ELSE 0 END) ELSE NULL END,
    'progress',CASE WHEN v_correct THEN jsonb_build_object('stars',v_progress.stars,'experience',v_progress.experience,'level',v_progress.level,'game_tickets',v_progress.game_tickets) ELSE NULL END
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_math_session_progress()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, private, auth
AS $$
DECLARE v_user uuid:=auth.uid();
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  RETURN jsonb_build_object(
    'completed_sessions',(SELECT count(*) FROM private.math_sessions WHERE user_id=v_user AND status='completed'),
    'completed_by_level',(SELECT COALESCE(jsonb_object_agg(level,cnt),'{}'::jsonb) FROM (
      SELECT level,count(*) cnt FROM private.math_sessions WHERE user_id=v_user AND status='completed' GROUP BY level
    ) s),
    'failed_sessions',(SELECT count(*) FROM private.math_sessions WHERE user_id=v_user AND status='failed')
  );
END;
$$;

REVOKE ALL ON FUNCTION public.start_math_session(integer,text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_math_answer(uuid,text,uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_math_session_progress() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_math_session(integer,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_math_answer(uuid,text,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_math_session_progress() TO authenticated;

COMMENT ON FUNCTION public.start_math_session(integer,text) IS 'Creates a server-generated math question; never returns its answer key.';
COMMENT ON FUNCTION public.submit_math_answer(uuid,text,uuid) IS 'Checks a math answer and grants at most one server-side reward per session.';
