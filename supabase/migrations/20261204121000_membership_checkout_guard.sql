-- Server-only coordination; never delete customer/transaction/subscription records.
BEGIN;
CREATE TABLE public.paddle_membership_checkouts (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id),
  product_id text NOT NULL,
  price_id text NOT NULL,
  transaction_id text,
  state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'settled')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.paddle_membership_checkouts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.paddle_membership_checkouts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.paddle_membership_checkouts TO service_role;

CREATE FUNCTION public.claim_membership_checkout(p_user_id uuid, p_product_id text, p_price_id text)
RETURNS jsonb LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE result public.paddle_membership_checkouts; acquired boolean := false;
BEGIN
  -- Serialize every checkout attempt for this parent, including different plans.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));
  IF EXISTS (
    SELECT 1 FROM public.paddle_subscriptions s JOIN public.paddle_customers c
      ON c.environment=s.environment AND c.customer_id=s.customer_id
    WHERE c.user_id=p_user_id AND s.environment='live' AND s.product_id=p_product_id
      AND s.status IN ('active','trialing','paused','past_due')
  ) THEN RETURN jsonb_build_object('blocked',true); END IF;
  SELECT * INTO result FROM public.paddle_membership_checkouts WHERE user_id=p_user_id;
  IF NOT FOUND THEN
    INSERT INTO public.paddle_membership_checkouts(user_id,product_id,price_id)
    VALUES(p_user_id,p_product_id,p_price_id) RETURNING * INTO result;
    acquired := true;
  ELSIF result.state='settled' THEN
    UPDATE public.paddle_membership_checkouts SET product_id=p_product_id,price_id=p_price_id,
      transaction_id=NULL,state='pending',updated_at=now() WHERE user_id=p_user_id RETURNING * INTO result;
    acquired := true;
  END IF;
  RETURN jsonb_build_object('acquired',acquired,'priceId',result.price_id,'transactionId',result.transaction_id);
END;
$$;
REVOKE ALL ON FUNCTION public.claim_membership_checkout(uuid,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_membership_checkout(uuid,text,text) TO service_role;
COMMIT;
