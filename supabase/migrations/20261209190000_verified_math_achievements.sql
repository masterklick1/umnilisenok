-- Award math achievements only from server-verified completed math sessions.
-- This is additive: it does not alter claim_reward_item or existing reward flows.

CREATE OR REPLACE FUNCTION private.award_verified_math_achievements()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, private
AS $$
DECLARE
  v_completed integer;
  v_achievement_id uuid;
  v_required integer;
  v_reward integer;
  v_inserted uuid;
BEGIN
  IF NEW.status <> 'completed' OR OLD.status = 'completed' THEN
    RETURN NEW;
  END IF;

  SELECT count(*)::integer
    INTO v_completed
    FROM private.math_sessions
   WHERE user_id = NEW.user_id
     AND status = 'completed';

  FOR v_achievement_id, v_required IN
    SELECT x.achievement_id, x.required_count
      FROM (VALUES
        ('4f1239ae-0eb1-4dfd-9cef-2b7ab2fb027b'::uuid, 1),
        ('f19da8fb-ff0e-4058-a6d8-247907559597'::uuid, 10),
        ('1bdadf71-bc6a-4c66-a9b0-12442aa3474a'::uuid, 50)
      ) AS x(achievement_id, required_count)
     WHERE v_completed >= x.required_count
  LOOP
    SELECT GREATEST(0, LEAST(1000, COALESCE(a.reward_stars, 0)))
      INTO v_reward
      FROM public.achievements a
     WHERE a.id = v_achievement_id;

    IF NOT FOUND THEN
      CONTINUE;
    END IF;

    INSERT INTO public.user_achievements(user_id, achievement_id)
    VALUES (NEW.user_id, v_achievement_id)
    ON CONFLICT (user_id, achievement_id) DO NOTHING
    RETURNING achievement_id INTO v_inserted;

    IF v_inserted IS NOT NULL THEN
      INSERT INTO public.user_progress(user_id, stars, experience, level)
      VALUES (NEW.user_id, v_reward, v_reward, floor(v_reward / 100.0)::integer + 1)
      ON CONFLICT (user_id) DO UPDATE
        SET stars = COALESCE(public.user_progress.stars, 0) + EXCLUDED.stars,
            experience = COALESCE(public.user_progress.experience, 0) + EXCLUDED.experience,
            level = floor((COALESCE(public.user_progress.experience, 0) + EXCLUDED.experience) / 100.0)::integer + 1,
            updated_at = now();
    END IF;

    v_inserted := NULL;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS award_verified_math_achievements ON private.math_sessions;
CREATE TRIGGER award_verified_math_achievements
AFTER UPDATE OF status ON private.math_sessions
FOR EACH ROW
WHEN (NEW.status = 'completed' AND OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION private.award_verified_math_achievements();

REVOKE ALL ON FUNCTION private.award_verified_math_achievements() FROM PUBLIC, anon, authenticated;
