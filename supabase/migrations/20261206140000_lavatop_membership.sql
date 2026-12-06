-- Lava.top membership integration. Additive only: Paddle tables and records remain untouched.
BEGIN;

CREATE TABLE IF NOT EXISTS public.lavatop_checkout_intents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  buyer_email text NOT NULL,
  offer_id uuid NOT NULL,
  periodicity text NOT NULL CHECK (periodicity IN ('MONTHLY','PERIOD_YEAR')),
  currency text NOT NULL DEFAULT 'RUB' CHECK (currency IN ('RUB','USD','EUR')),
  contract_id uuid UNIQUE,
  payment_url text,
  state text NOT NULL DEFAULT 'creating'
    CHECK (state IN ('creating','pending','completed','failed','cancelled','expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lavatop_checkout_user_state_idx
  ON public.lavatop_checkout_intents(user_id,state,created_at DESC);

CREATE TABLE IF NOT EXISTS public.lavatop_subscriptions (
  parent_contract_id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  buyer_email text NOT NULL,
  periodicity text NOT NULL CHECK (periodicity IN ('MONTHLY','PERIOD_90_DAYS','PERIOD_180_DAYS','PERIOD_YEAR')),
  status text NOT NULL CHECK (status IN ('ACTIVE','CANCELLED','FAILED','NEW','IN_PROGRESS','COMPLETED')),
  access_until timestamptz,
  cancelled_at timestamptz,
  last_event_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lavatop_subscriptions_user_access_idx
  ON public.lavatop_subscriptions(user_id,status,access_until DESC);

CREATE TABLE IF NOT EXISTS public.lavatop_webhook_events (
  event_key text PRIMARY KEY,
  event_type text NOT NULL,
  contract_id uuid,
  processed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.lavatop_checkout_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lavatop_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lavatop_webhook_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lavatop_checkout_intents, public.lavatop_subscriptions, public.lavatop_webhook_events
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lavatop_checkout_intents TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.lavatop_subscriptions TO service_role;
GRANT SELECT, INSERT ON public.lavatop_webhook_events TO service_role;

COMMIT;

-- Keep subscription state monotonic when webhook delivery order differs.
CREATE OR REPLACE FUNCTION public.record_lavatop_subscription(
  p_parent_contract_id uuid,
  p_user_id uuid,
  p_buyer_email text,
  p_periodicity text,
  p_status text,
  p_access_until timestamptz,
  p_cancelled_at timestamptz,
  p_event_at timestamptz
) RETURNS void
LANGUAGE sql
SET search_path = ''
AS $$
  INSERT INTO public.lavatop_subscriptions AS existing (
    parent_contract_id, user_id, buyer_email, periodicity, status,
    access_until, cancelled_at, last_event_at
  ) VALUES (
    p_parent_contract_id, p_user_id, p_buyer_email, p_periodicity, p_status,
    p_access_until, p_cancelled_at, p_event_at
  )
  ON CONFLICT (parent_contract_id) DO UPDATE SET
    buyer_email = EXCLUDED.buyer_email,
    periodicity = EXCLUDED.periodicity,
    status = EXCLUDED.status,
    access_until = EXCLUDED.access_until,
    cancelled_at = EXCLUDED.cancelled_at,
    last_event_at = EXCLUDED.last_event_at,
    updated_at = now()
  WHERE existing.user_id = EXCLUDED.user_id
    AND existing.last_event_at <= EXCLUDED.last_event_at;
$$;

REVOKE ALL ON FUNCTION public.record_lavatop_subscription(uuid,uuid,text,text,text,timestamptz,timestamptz,timestamptz)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_lavatop_subscription(uuid,uuid,text,text,text,timestamptz,timestamptz,timestamptz)
  TO service_role;
