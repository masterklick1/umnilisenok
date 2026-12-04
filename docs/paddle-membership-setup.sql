-- Run only in the Lovable Cloud database for umnilisenok.
-- Prerequisite: existing Paddle customer and subscription migrations.
-- Additive and retryable: no purchases, customers or subscriptions are deleted.
BEGIN;

-- Additive; preserves existing lifetime purchases and sandbox subscriptions.
-- Apply after 20261125130000_paddle_sandbox_subscriptions.sql.

ALTER TABLE public.paddle_subscriptions ADD COLUMN IF NOT EXISTS access_until timestamptz;
CREATE OR REPLACE FUNCTION public.record_paddle_subscription(p_environment text, p_event_at timestamptz, p_data jsonb)
RETURNS void LANGUAGE sql SET search_path = '' AS $$
  INSERT INTO public.paddle_subscriptions AS existing (
    environment, subscription_id, customer_id, status, price_id, product_id, items,
    scheduled_change_action, scheduled_change_at, paddle_created_at, last_event_at, access_until
  ) VALUES (
    p_environment, p_data->>'id', p_data->>'customerId', p_data->>'status',
    COALESCE(p_data->>'priceId', ''), COALESCE(p_data->>'productId', ''), p_data->'items',
    p_data->>'scheduledChangeAction', (p_data->>'scheduledChangeAt')::timestamptz,
    (p_data->>'createdAt')::timestamptz, p_event_at, (p_data->>'accessUntil')::timestamptz
  ) ON CONFLICT (environment, subscription_id) DO UPDATE SET
    status = EXCLUDED.status, price_id = EXCLUDED.price_id,
    product_id = EXCLUDED.product_id, items = EXCLUDED.items,
    scheduled_change_action = EXCLUDED.scheduled_change_action,
    scheduled_change_at = EXCLUDED.scheduled_change_at,
    access_until = EXCLUDED.access_until,
    last_event_at = EXCLUDED.last_event_at, updated_at = now()
  WHERE existing.last_event_at < EXCLUDED.last_event_at
    AND existing.customer_id = EXCLUDED.customer_id;
$$;
REVOKE ALL ON FUNCTION public.record_paddle_subscription(text, timestamptz, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_paddle_subscription(text, timestamptz, jsonb) TO service_role;

-- Server-only coordination; never delete customer/transaction/subscription records.

CREATE TABLE IF NOT EXISTS public.paddle_membership_checkouts (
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

CREATE OR REPLACE FUNCTION public.claim_membership_checkout(p_user_id uuid, p_product_id text, p_price_id text)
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
