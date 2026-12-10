-- Math generator quality fixes. Replaces only the math session generator.
-- Payment, subscription, access and reward functions are intentionally untouched.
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
      v_arr := '["circle","square","triangle","star"]'::jsonb;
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
      v_p := jsonb_build_object('kind','abacus','count',v_a,'options','[0,1,2,3,4,5,6,7,8,9,10]'::jsonb);
      v_answer := v_a::text;
    WHEN 'building' THEN
      v_a := 1+floor(random()*5)::int; v_b := 1+floor(random()*5)::int;
      IF random()>0.5 THEN v_p:=jsonb_build_object('kind','building','expression',v_a||' + '||v_b,'options','[0,1,2,3,4,5,6,7,8,9,10]'::jsonb); v_answer:=(v_a+v_b)::text;
      ELSE v_c:=greatest(v_a,v_b); v_d:=least(v_a,v_b); v_p:=jsonb_build_object('kind','building','expression',v_c||' - '||v_d,'options','[0,1,2,3,4,5,6,7,8,9,10]'::jsonb); v_answer:=(v_c-v_d)::text; END IF;
    WHEN '3dshapes' THEN
      v_emoji := (ARRAY['cube','sphere','pyramid','cylinder'])[1+floor(random()*4)::int];
      v_p := jsonb_build_object('kind','3dshapes','target',v_emoji,'options','["cube","sphere","pyramid","cylinder"]'::jsonb);
      v_answer := v_emoji;
    WHEN 'patterns' THEN
      v_a:=1+floor(random()*4)::int; v_b:=1+floor(random()*3)::int;
      IF v_b>=v_a THEN v_b:=v_b+1; END IF;
      v_emoji:=(ARRAY['🔴','🔵','🟡','🟢'])[v_a];
      v_emoji2:=(ARRAY['🔴','🔵','🟡','🟢'])[v_b];
      v_p:=jsonb_build_object('kind','patterns','sequence',jsonb_build_array(v_emoji,v_emoji2,v_emoji,v_emoji2,v_emoji),'options','["🔴","🔵","🟡","🟢"]'::jsonb);
      v_answer:=v_emoji2;
    WHEN 'neighbors' THEN
      v_a:=1+floor(random()*9)::int;
      v_p:=jsonb_build_object('kind','neighbors','number',v_a,'options',jsonb_build_array(v_a+1,v_a,CASE WHEN v_a<=7 THEN v_a+2 ELSE v_a-1 END,CASE WHEN v_a<=6 THEN v_a+3 ELSE v_a-2 END));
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
      -- Avoid ties so the child always has exactly one correct chart answer.
      WHILE v_a=v_b OR v_a=v_c OR v_b=v_c LOOP
        v_a:=1+floor(random()*5)::int; v_b:=1+floor(random()*5)::int; v_c:=1+floor(random()*5)::int;
      END LOOP;
      v_i:=CASE WHEN v_a>v_b AND v_a>v_c THEN 1 WHEN v_b>v_c THEN 2 ELSE 3 END;
      v_p:=jsonb_build_object('kind','charts','labels','["🍎","🍌","🍇"]'::jsonb,'values',jsonb_build_array(v_a,v_b,v_c));
      v_answer:=CASE v_i WHEN 1 THEN '🍎' WHEN 2 THEN '🍌' ELSE '🍇' END;
    WHEN 'doubles' THEN
      v_a:=1+floor(random()*9)::int; v_b:=v_a*2;
      v_p:=jsonb_build_object('kind','doubles','number',v_a,'options',jsonb_build_array(v_b,greatest(1,v_b-1),v_b+1,v_b+2));
      v_answer:=v_b::text;
    WHEN 'missing' THEN
      v_a:=1+floor(random()*8)::int; v_b:=1+floor(random()*8)::int; v_c:=v_a+v_b;
      v_p:=jsonb_build_object('kind','missing','first',v_a,'sum',v_c,'options',jsonb_build_array(v_b,v_b+1,v_b+2,CASE WHEN v_b>1 THEN v_b-1 ELSE v_b+3 END));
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
      v_b:=1+floor(random()*(97-v_a))::int; v_c:=v_a+v_b;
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
