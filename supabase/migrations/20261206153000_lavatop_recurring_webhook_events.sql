-- Accept recurring-payment event names emitted by the Lava.top webhook.
-- Replaces only the RPC body; existing records and Paddle objects are untouched.
CREATE OR REPLACE FUNCTION public.process_lavatop_event(
  p_event_key text, p_event_type text, p_contract_id uuid,
  p_event_at timestamptz, p_subscription jsonb DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SET search_path = ''
AS $function$
DECLARE
  v_inserted integer;
  v_user_id uuid;
  v_email text;
  v_periodicity text;
  v_parent_id uuid;
  v_status text;
  v_access_until timestamptz;
  v_cancelled_at timestamptz;
  v_linked boolean := false;
BEGIN
  IF p_event_key IS NULL OR length(p_event_key) = 0
     OR p_event_type NOT IN (
       'payment.success','payment.failed',
       'subscription.recurring.payment.success',
       'subscription.recurring.payment.failed','subscription.cancelled'
     )
     OR p_event_at IS NULL OR p_contract_id IS NULL THEN
    RAISE EXCEPTION 'Invalid Lava.top event';
  END IF;

  IF p_subscription IS NOT NULL THEN
    v_parent_id := (p_subscription->>'parent_contract_id')::uuid;
    v_user_id := (p_subscription->>'user_id')::uuid;
    v_email := lower(p_subscription->>'buyer_email');
    v_periodicity := p_subscription->>'periodicity';
    v_status := p_subscription->>'status';
    v_access_until := NULLIF(p_subscription->>'access_until', '')::timestamptz;
    v_cancelled_at := NULLIF(p_subscription->>'cancelled_at', '')::timestamptz;

    IF v_parent_id IS NULL OR v_user_id IS NULL OR v_email IS NULL OR v_email = ''
       OR v_periodicity NOT IN ('MONTHLY','PERIOD_90_DAYS','PERIOD_180_DAYS','PERIOD_YEAR')
       OR v_status NOT IN ('ACTIVE','CANCELLED','FAILED') THEN
      RAISE EXCEPTION 'Invalid Lava.top subscription snapshot';
    END IF;

    SELECT EXISTS (
      SELECT 1 FROM public.lavatop_checkout_intents i
      WHERE i.user_id = v_user_id AND lower(i.buyer_email) = v_email
        AND i.periodicity = v_periodicity AND i.contract_id IN (p_contract_id, v_parent_id)
      UNION ALL
      SELECT 1 FROM public.lavatop_subscriptions s
      WHERE s.parent_contract_id = v_parent_id AND s.user_id = v_user_id
        AND lower(s.buyer_email) = v_email
    ) INTO v_linked;
    IF NOT v_linked THEN RAISE EXCEPTION 'Lava.top subscription is not linked to this user'; END IF;
  ELSIF p_event_type <> 'payment.failed' THEN
    RAISE EXCEPTION 'Subscription snapshot required for this event';
  ELSE
    SELECT EXISTS (SELECT 1 FROM public.lavatop_checkout_intents WHERE contract_id = p_contract_id)
    INTO v_linked;
    IF NOT v_linked THEN RAISE EXCEPTION 'Lava.top checkout intent not found'; END IF;
  END IF;

  INSERT INTO public.lavatop_webhook_events(event_key,event_type,contract_id)
  VALUES (p_event_key,p_event_type,p_contract_id)
  ON CONFLICT (event_key) DO NOTHING;
  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  IF v_inserted = 0 THEN RETURN false; END IF;

  IF p_subscription IS NOT NULL THEN
    PERFORM public.record_lavatop_subscription(
      v_parent_id,v_user_id,v_email,v_periodicity,v_status,
      v_access_until,v_cancelled_at,p_event_at
    );
  END IF;

  IF p_event_type = 'payment.success' THEN
    UPDATE public.lavatop_checkout_intents SET state='completed',updated_at=now()
    WHERE contract_id=p_contract_id;
  ELSIF p_event_type = 'payment.failed' THEN
    UPDATE public.lavatop_checkout_intents SET state='failed',updated_at=now()
    WHERE contract_id=p_contract_id;
  ELSIF p_event_type = 'subscription.cancelled' THEN
    UPDATE public.lavatop_checkout_intents SET state='cancelled',updated_at=now()
    WHERE contract_id IN (p_contract_id,v_parent_id);
  END IF;
  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION public.process_lavatop_event(text,text,uuid,timestamptz,jsonb)
FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.process_lavatop_event(text,text,uuid,timestamptz,jsonb)
TO service_role;
