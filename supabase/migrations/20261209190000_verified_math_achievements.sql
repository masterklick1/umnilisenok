-- Award math achievements only from server-verified completed math sessions.
-- Resolve achievement rows by their stable business fields, not generated UUIDs.

CREATE OR REPLACE FUNCTION private.award_verified_math_achievements()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, private
AS $$
DECLARE
  v_completed integer;
  v_achievement record;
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

  FOR v_achievement IN
    SELECT a.id, a.requirement_value, GREATEST(0, LEAST(1000, COALESCE(a.reward_stars, 0))) AS reward_stars
      FROM public.achievements a
     WHERE a.category = 'math'
       AND a.requirement_type = 'count'
       AND a.title IN ('Первые шаги', 'Счетовод', 'Математик')
       AND a.requirement_value IN (1, 10, 50)
       AND v_completed >= a.requirement_value
  LOOP
    INSERT INTO public.user_achievements(user_id, achievement_id)
    VALUES (NEW.user_id, v_achievement.id)
    ON CONFLICT (user_id, achievement_id) DO NOTHING
    RETURNING achievement_id INTO v_inserted;

    IF v_inserted IS NOT NULL THEN
      INSERT INTO public.user_progress(user_id, stars, experience, level)
      VALUES (NEW.user_id, v_achievement.reward_stars, v_achievement.reward_stars,
              floor(v_achievement.reward_stars / 100.0)::integer + 1)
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
