-- Secure, server-verified Safety School pilot.
-- The answer key is stored only in a private schema and never returned to clients.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS private.safety_questions (
  question_id text PRIMARY KEY,
  block_id text NOT NULL CHECK (block_id IN ('traffic', 'home', 'emergency')),
  prompt_ru text NOT NULL,
  options_ru jsonb NOT NULL CHECK (jsonb_typeof(options_ru) = 'array' AND jsonb_array_length(options_ru) = 2),
  explanation_ru text NOT NULL,
  correct_index smallint NOT NULL CHECK (correct_index IN (0, 1)),
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS private.safety_question_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id text NOT NULL REFERENCES private.safety_questions(question_id),
  block_id text NOT NULL CHECK (block_id IN ('traffic', 'home', 'emergency')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 3),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed_first_try', 'completed_with_errors', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS safety_one_active_session_per_question
ON private.safety_question_sessions(user_id, question_id)
WHERE status = 'active';

CREATE TABLE IF NOT EXISTS private.safety_question_attempts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES private.safety_question_sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  option_index smallint NOT NULL CHECK (option_index IN (0, 1)),
  request_id uuid NOT NULL,
  is_correct boolean NOT NULL,
  attempt_number integer NOT NULL CHECK (attempt_number BETWEEN 1 AND 3),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(session_id, attempt_number),
  UNIQUE(session_id, request_id)
);

CREATE TABLE IF NOT EXISTS private.safety_first_try_credits (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id text NOT NULL REFERENCES private.safety_questions(question_id),
  session_id uuid NOT NULL UNIQUE REFERENCES private.safety_question_sessions(id),
  credited_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(user_id, question_id)
);

REVOKE ALL ON ALL TABLES IN SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO postgres, service_role;

INSERT INTO private.safety_questions
(question_id, block_id, prompt_ru, options_ru, explanation_ru, correct_index)
VALUES
('traffic-light','traffic','Лисёнок подошёл к дороге. Горит красный свет. Что делать?','["Стоять и ждать","Быстро перебежать"]'::jsonb,'На красный свет всегда стой. Переходить дорогу можно только со взрослым.',0),
('zebra','traffic','Где нужно переходить дорогу?','["Между машинами","По пешеходному переходу вместе со взрослым"]'::jsonb,'Ищи зебру и знак перехода. Перед дорогой остановись и возьми взрослого за руку.',1),
('ball','traffic','Мяч укатился под припаркованную машину. Что делать?','["Самому залезть за мячом","Позвать взрослого и не подходить к машине"]'::jsonb,'Не выбегай за мячом. Позови взрослого и оставайся в безопасном месте.',1),
('reflector','traffic','На улице темно. Что поможет водителю заметить пешехода?','["Светоотражатель на одежде или рюкзаке","Тёмная одежда"]'::jsonb,'Светоотражатель ярко отражает свет фар. Но идти всё равно нужно рядом со взрослым.',0),
('socket','home','Ты увидел розетку. Можно ли трогать её пальцами или предметами?','["Нет, никогда. Позови взрослого","Можно попробовать осторожно"]'::jsonb,'Не трогай розетки, провода и вилки. Если заметил повреждение — отойди и скажи взрослому.',0),
('hot-kettle','home','Чайник кипит, над ним идёт пар. Что делать?','["Не трогать и держаться подальше","Потрогать, горячий ли он"]'::jsonb,'Пар, плита, утюг и горячая посуда могут обжечь. Не подходи и позови взрослого.',0),
('sharp','home','На столе лежат игрушка и кухонный нож. Что можно взять?','["Игрушку, если она безопасна","Нож, чтобы посмотреть"]'::jsonb,'Ножи и острые инструменты трогать нельзя. Скажи взрослому, если увидел их там, где играешь.',0),
('chemicals','home','Таблетки и чистящее средство похожи на конфеты. Можно попробовать?','["Только одну","Нет! Не трогать и сразу сказать взрослому"]'::jsonb,'Лекарства и бытовая химия опасны. Никогда не пробуй их самостоятельно.',1),
('stranger','emergency','Незнакомец зовёт тебя с собой и предлагает конфету. Что делать?','["Пойти за ним","Громко сказать «Нет!» и сразу обратиться к своему взрослому или сотруднику рядом"]'::jsonb,'Не уходи с незнакомцем и не бери у него подарки. Иди к своему взрослому или безопасному сотруднику.',1),
('lost','emergency','Ты потерялся в магазине. Что делать?','["Выйти на улицу искать родителей","Остаться внутри и обратиться к сотруднику магазина или охране"]'::jsonb,'Оставайся в безопасном месте. Обратись к сотруднику в форме или на кассе. Не уходи с незнакомцем.',1),
('fire','emergency','Ты заметил дым или огонь дома. Что делать?','["Спрятаться и молчать","Не прятаться, отойти в безопасное место и позвать взрослого"]'::jsonb,'Не пытайся тушить пожар сам. Отойди в безопасное место и сразу сообщи взрослому.',1),
('numbers','emergency','Как поступить, если кому-то срочно нужна помощь?','["Сказать взрослому, чтобы он вызвал нужную службу","Играть с телефоном и звонить ради интереса"]'::jsonb,'Экстренные номера используют только при настоящей опасности. Попроси взрослого вызвать помощь. Не звони ради игры.',0)
ON CONFLICT (question_id) DO UPDATE SET
 block_id=EXCLUDED.block_id, prompt_ru=EXCLUDED.prompt_ru,
 options_ru=EXCLUDED.options_ru, explanation_ru=EXCLUDED.explanation_ru,
 correct_index=EXCLUDED.correct_index, is_active=true;

CREATE OR REPLACE FUNCTION public.start_safety_question(p_block_id text, p_question_id text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, private, auth
AS $$
DECLARE v_user uuid := auth.uid(); v_q private.safety_questions%ROWTYPE; v_s private.safety_question_sessions%ROWTYPE;
BEGIN
 IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF p_block_id NOT IN ('traffic','home','emergency') THEN RAISE EXCEPTION 'Invalid block'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(v_user::text || ':' || p_question_id, 0));
 SELECT * INTO v_q FROM private.safety_questions WHERE question_id=p_question_id AND block_id=p_block_id AND is_active;
 IF NOT FOUND THEN RAISE EXCEPTION 'Question not found'; END IF;
 SELECT * INTO v_s FROM private.safety_question_sessions
 WHERE user_id=v_user AND question_id=p_question_id AND status='active'
 ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
 IF NOT FOUND THEN
   INSERT INTO private.safety_question_sessions(user_id,question_id,block_id)
   VALUES(v_user,p_question_id,p_block_id) RETURNING * INTO v_s;
 END IF;
 RETURN jsonb_build_object('session_id',v_s.id,'question_id',v_q.question_id,'block_id',v_q.block_id,
   'prompt',v_q.prompt_ru,'options',v_q.options_ru,'explanation',v_q.explanation_ru,
   'attempts',v_s.attempts,'max_attempts',3,'status',v_s.status);
END; $$;

DROP FUNCTION IF EXISTS public.submit_safety_answer(uuid, integer);
CREATE OR REPLACE FUNCTION public.submit_safety_answer(p_session_id uuid, p_option_index integer, p_request_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, private, auth
AS $$
DECLARE v_user uuid := auth.uid(); v_s private.safety_question_sessions%ROWTYPE;
 v_q private.safety_questions%ROWTYPE; v_attempt integer; v_correct boolean; v_credit boolean := false; v_rows integer := 0;
 v_existing private.safety_question_attempts%ROWTYPE;
BEGIN
 IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF p_option_index NOT IN (0,1) THEN RAISE EXCEPTION 'Invalid option'; END IF;
 SELECT * INTO v_s FROM private.safety_question_sessions
 WHERE id=p_session_id AND user_id=v_user FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Session not found'; END IF;
 SELECT * INTO v_existing FROM private.safety_question_attempts
 WHERE session_id=v_s.id AND request_id=p_request_id;
 IF FOUND THEN
   RETURN jsonb_build_object('correct',v_existing.is_correct,'attempts',v_existing.attempt_number,
     'max_attempts',3,'remaining_attempts',3-v_existing.attempt_number,
     'session_status',v_s.status,
     'first_try_credit',EXISTS(SELECT 1 FROM private.safety_first_try_credits WHERE user_id=v_user AND question_id=v_s.question_id),
     'explanation',(SELECT explanation_ru FROM private.safety_questions WHERE question_id=v_s.question_id));
 END IF;
 IF v_s.status <> 'active' THEN RAISE EXCEPTION 'Session is not active'; END IF;
 IF v_s.attempts >= 3 THEN RAISE EXCEPTION 'No attempts remaining'; END IF;
 SELECT * INTO v_q FROM private.safety_questions WHERE question_id=v_s.question_id AND is_active;
 v_attempt := v_s.attempts + 1;
 v_correct := (p_option_index = v_q.correct_index);
 INSERT INTO private.safety_question_attempts(session_id,user_id,option_index,request_id,is_correct,attempt_number)
 VALUES(v_s.id,v_user,p_option_index,p_request_id,v_correct,v_attempt);
 UPDATE private.safety_question_sessions SET attempts=v_attempt,
   status=CASE WHEN v_correct AND v_attempt=1 THEN 'completed_first_try'
               WHEN v_correct THEN 'completed_with_errors'
               WHEN v_attempt=3 THEN 'failed' ELSE 'active' END,
   completed_at=CASE WHEN v_correct OR v_attempt=3 THEN now() ELSE NULL END
 WHERE id=v_s.id RETURNING * INTO v_s;
 IF v_correct AND v_attempt=1 THEN
   INSERT INTO private.safety_first_try_credits(user_id,question_id,session_id)
   VALUES(v_user,v_s.question_id,v_s.id) ON CONFLICT(user_id,question_id) DO NOTHING;
   GET DIAGNOSTICS v_rows = ROW_COUNT;
   v_credit := (v_rows > 0);
 END IF;
 RETURN jsonb_build_object('correct',v_correct,'attempts',v_attempt,'max_attempts',3,
   'remaining_attempts',3-v_attempt,'session_status',v_s.status,
   'first_try_credit',v_credit,'explanation',v_q.explanation_ru);
END; $$;

CREATE OR REPLACE FUNCTION public.get_safety_progress()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public, private, auth
AS $$
DECLARE v_user uuid := auth.uid();
BEGIN
 IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 RETURN jsonb_build_object(
  'credited_count',(SELECT count(*) FROM private.safety_first_try_credits WHERE user_id=v_user),
  'blocks',(SELECT jsonb_agg(jsonb_build_object('block_id',b.block_id,'credited_count',b.cnt,'total_count',4,'completed',b.cnt=4))
    FROM (SELECT x.block_id, count(c.question_id)::integer cnt
      FROM (VALUES('traffic'),('home'),('emergency')) x(block_id)
      LEFT JOIN private.safety_questions q ON q.block_id=x.block_id AND q.is_active
      LEFT JOIN private.safety_first_try_credits c ON c.question_id=q.question_id AND c.user_id=v_user
      GROUP BY x.block_id ORDER BY x.block_id) b)
 );
END; $$;

-- Align the displayed achievement requirement with the 12 unique first-try credits.
UPDATE public.achievements
SET description = 'Правильно ответь на все 12 вопросов с первой попытки',
    requirement_type = 'count',
    requirement_value = 12
WHERE id = 'eeb315e1-c8c1-4eb9-973d-91201c8b5e6a'::uuid
  AND category = 'safety';

-- Restrictive RLS guard: the existing permissive self-insert policy must not
-- allow clients to award this specific achievement without all 12 verified credits.
CREATE OR REPLACE FUNCTION public.safety_young_inspector_eligible(p_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public, private, auth
AS $$
  SELECT auth.uid() IS NOT NULL
     AND auth.uid() = p_user_id
     AND (SELECT count(*) FROM private.safety_first_try_credits WHERE user_id = p_user_id) = 12
     AND (SELECT count(*) FROM private.safety_questions WHERE is_active) = 12;
$$;
REVOKE ALL ON FUNCTION public.safety_young_inspector_eligible(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.safety_young_inspector_eligible(uuid) TO authenticated;

DROP POLICY IF EXISTS "Verified Young Inspector only" ON public.user_achievements;
CREATE POLICY "Verified Young Inspector only"
ON public.user_achievements
AS RESTRICTIVE
FOR INSERT
TO authenticated
WITH CHECK (
  achievement_id <> 'eeb315e1-c8c1-4eb9-973d-91201c8b5e6a'::uuid
  OR public.safety_young_inspector_eligible(user_id)
);

CREATE OR REPLACE FUNCTION public.claim_young_inspector()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public, private, auth
AS $$
DECLARE v_user uuid := auth.uid(); v_count integer; v_inserted uuid;
BEGIN
 IF v_user IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 SELECT count(*) INTO v_count FROM private.safety_first_try_credits WHERE user_id=v_user;
 IF v_count < 12 THEN RETURN jsonb_build_object('unlocked',false,'credited_count',v_count); END IF;
 IF (SELECT count(*) FROM private.safety_questions WHERE is_active) <> 12 THEN
   RAISE EXCEPTION 'Safety question bank configuration mismatch';
 END IF;
 INSERT INTO public.user_achievements(user_id,achievement_id)
 VALUES(v_user,'eeb315e1-c8c1-4eb9-973d-91201c8b5e6a'::uuid)
 ON CONFLICT(user_id,achievement_id) DO NOTHING
 RETURNING id INTO v_inserted;
 RETURN jsonb_build_object('unlocked',true,'already_unlocked',v_inserted IS NULL,'credited_count',v_count);
END; $$;

REVOKE ALL ON FUNCTION public.start_safety_question(text,text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_safety_answer(uuid,integer,uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_safety_progress() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.claim_young_inspector() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_safety_question(text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_safety_answer(uuid,integer,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_safety_progress() TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_young_inspector() TO authenticated;
