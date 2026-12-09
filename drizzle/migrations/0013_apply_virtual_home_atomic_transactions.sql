CREATE OR REPLACE FUNCTION public.consume_game_ticket()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_tickets integer;
BEGIN
 IF auth.uid() IS NULL THEN RETURN false; END IF;
 SELECT COALESCE(game_tickets,0) INTO v_tickets FROM public.user_progress WHERE user_id=auth.uid() FOR UPDATE;
 IF NOT FOUND OR v_tickets<1 THEN RETURN false; END IF;
 UPDATE public.user_progress SET game_tickets=v_tickets-1,updated_at=now() WHERE user_id=auth.uid();
 RETURN true;
END; $$;

CREATE OR REPLACE FUNCTION public.buy_virtual_home_item(p_item_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_stars integer; v_price integer;
BEGIN
 IF auth.uid() IS NULL THEN RETURN false; END IF;
 SELECT price_stars INTO v_price FROM public.room_items WHERE id=p_item_id AND unlock_subject IS NULL AND unlock_achievement_id IS NULL;
 IF NOT FOUND OR v_price IS NULL OR v_price<0 THEN RETURN false; END IF;
 SELECT stars INTO v_stars FROM public.user_progress WHERE user_id=auth.uid() FOR UPDATE;
 IF NOT FOUND OR v_stars<v_price THEN RETURN false; END IF;
 IF EXISTS(SELECT 1 FROM public.user_room_items WHERE user_id=auth.uid() AND item_id=p_item_id) THEN RETURN false; END IF;
 UPDATE public.user_progress SET stars=stars-v_price,updated_at=now() WHERE user_id=auth.uid() AND stars>=v_price;
 IF NOT FOUND THEN RETURN false; END IF;
 INSERT INTO public.user_room_items(user_id,item_id) VALUES(auth.uid(),p_item_id);
 RETURN true;
END; $$;

CREATE OR REPLACE FUNCTION public.adopt_virtual_pet(p_pet_id uuid,p_pet_name text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_stars integer; v_price integer; v_name text;
BEGIN
 IF auth.uid() IS NULL THEN RETURN false; END IF;
 v_name:=left(trim(coalesce(p_pet_name,'')),20);
 IF v_name='' THEN RETURN false; END IF;
 SELECT price_stars INTO v_price FROM public.pets WHERE id=p_pet_id AND unlock_achievement_id IS NULL;
 IF NOT FOUND OR v_price IS NULL OR v_price<0 THEN RETURN false; END IF;
 SELECT stars INTO v_stars FROM public.user_progress WHERE user_id=auth.uid() FOR UPDATE;
 IF NOT FOUND OR v_stars<v_price THEN RETURN false; END IF;
 UPDATE public.user_progress SET stars=stars-v_price,updated_at=now() WHERE user_id=auth.uid() AND stars>=v_price;
 IF NOT FOUND THEN RETURN false; END IF;
 INSERT INTO public.user_pets(user_id,pet_id,pet_name,happiness,hunger,energy) VALUES(auth.uid(),p_pet_id,v_name,80,80,100);
 RETURN true;
END; $$;

CREATE OR REPLACE FUNCTION public.feed_virtual_pet(p_user_pet_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_stars integer; v_hunger integer;
BEGIN
 IF auth.uid() IS NULL THEN RETURN false; END IF;
 SELECT stars INTO v_stars FROM public.user_progress WHERE user_id=auth.uid() FOR UPDATE;
 IF NOT FOUND OR v_stars<1 THEN RETURN false; END IF;
 SELECT hunger INTO v_hunger FROM public.user_pets WHERE id=p_user_pet_id AND user_id=auth.uid() FOR UPDATE;
 IF NOT FOUND OR v_hunger>=100 THEN RETURN false; END IF;
 UPDATE public.user_progress SET stars=stars-1,updated_at=now() WHERE user_id=auth.uid() AND stars>=1;
 IF NOT FOUND THEN RETURN false; END IF;
 UPDATE public.user_pets SET hunger=LEAST(100,hunger+30),happiness=LEAST(100,happiness+10) WHERE id=p_user_pet_id AND user_id=auth.uid();
 RETURN true;
END; $$;

REVOKE ALL ON FUNCTION public.consume_game_ticket() FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.buy_virtual_home_item(uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.adopt_virtual_pet(uuid,text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.feed_virtual_pet(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.consume_game_ticket() TO authenticated;
GRANT EXECUTE ON FUNCTION public.buy_virtual_home_item(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.adopt_virtual_pet(uuid,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.feed_virtual_pet(uuid) TO authenticated;
