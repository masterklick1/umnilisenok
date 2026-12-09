CREATE OR REPLACE FUNCTION public.apply_learning_reward(_amount integer, _tickets integer DEFAULT 0)
RETURNS public.user_progress LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_row public.user_progress;
DECLARE v_today date := (now() AT TIME ZONE 'UTC')::date;
BEGIN
  IF auth.uid() IS NULL OR _amount < 0 OR _amount > 100 OR _tickets < 0 OR _tickets > 1 THEN
    RAISE EXCEPTION 'Invalid reward request';
  END IF;
  INSERT INTO public.user_progress (user_id, stars, experience, level, daily_streak, game_tickets, last_activity_date, updated_at)
  VALUES (auth.uid(), _amount, _amount, floor(_amount / 100.0)::integer + 1, 1, _tickets, v_today, now())
  ON CONFLICT (user_id) DO UPDATE SET
    stars = COALESCE(user_progress.stars, 0) + EXCLUDED.stars,
    experience = COALESCE(user_progress.experience, 0) + EXCLUDED.experience,
    level = floor((COALESCE(user_progress.experience, 0) + EXCLUDED.experience) / 100.0)::integer + 1,
    game_tickets = COALESCE(user_progress.game_tickets, 0) + EXCLUDED.game_tickets,
    daily_streak = CASE
      WHEN user_progress.last_activity_date = v_today THEN COALESCE(user_progress.daily_streak, 0)
      WHEN user_progress.last_activity_date = v_today - 1 THEN COALESCE(user_progress.daily_streak, 0) + 1
      ELSE 1 END,
    last_activity_date = v_today, updated_at = now()
  RETURNING * INTO v_row;
  RETURN v_row;
END; $$;

CREATE OR REPLACE FUNCTION public.add_game_tickets(_amount integer DEFAULT 1)
RETURNS public.user_progress LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_row public.user_progress;
BEGIN
  IF auth.uid() IS NULL OR _amount < 1 OR _amount > 100 THEN RAISE EXCEPTION 'Invalid ticket amount'; END IF;
  UPDATE public.user_progress SET game_tickets = COALESCE(game_tickets, 0) + _amount, updated_at = now()
  WHERE user_id = auth.uid() RETURNING * INTO v_row;
  IF NOT FOUND THEN RAISE EXCEPTION 'Progress row not found'; END IF;
  RETURN v_row;
END; $$;

CREATE OR REPLACE FUNCTION public.award_achievement_stars(_amount integer)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR _amount < 0 OR _amount > 1000 THEN RAISE EXCEPTION 'Invalid achievement reward'; END IF;
  UPDATE public.user_progress SET stars = COALESCE(stars, 0) + _amount,
    experience = COALESCE(experience, 0) + _amount,
    level = floor((COALESCE(experience, 0) + _amount) / 100.0)::integer + 1, updated_at = now()
  WHERE user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Progress row not found'; END IF;
  RETURN _amount;
END; $$;

REVOKE ALL ON FUNCTION public.apply_learning_reward(integer, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.add_game_tickets(integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.award_achievement_stars(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_learning_reward(integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_game_tickets(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.award_achievement_stars(integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.claim_achievement_reward(_achievement_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_reward integer;
DECLARE v_inserted uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT GREATEST(0, LEAST(1000, COALESCE(reward_stars, 0))) INTO v_reward
  FROM public.achievements WHERE id = _achievement_id;
  IF NOT FOUND THEN RETURN NULL; END IF;
  INSERT INTO public.user_achievements (user_id, achievement_id)
  VALUES (auth.uid(), _achievement_id)
  ON CONFLICT (user_id, achievement_id) DO NOTHING
  RETURNING achievement_id INTO v_inserted;
  IF v_inserted IS NULL THEN RETURN NULL; END IF;
  UPDATE public.user_progress SET stars = COALESCE(stars, 0) + v_reward,
    experience = COALESCE(experience, 0) + v_reward,
    level = floor((COALESCE(experience, 0) + v_reward) / 100.0)::integer + 1,
    updated_at = now()
  WHERE user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Progress row not found'; END IF;
  RETURN v_reward;
END; $$;
REVOKE ALL ON FUNCTION public.claim_achievement_reward(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_achievement_reward(uuid) TO authenticated;
