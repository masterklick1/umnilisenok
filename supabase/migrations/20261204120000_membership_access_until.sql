-- Additive; preserves existing lifetime purchases and sandbox subscriptions.
-- Apply after 20261125130000_paddle_sandbox_subscriptions.sql.
BEGIN;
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
COMMIT;
