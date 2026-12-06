import { createClient } from 'npm:@supabase/supabase-js@2.84.0';
import { z } from 'npm:zod@3.25.76';
import { lavaSnapshot } from '../_shared/lavatop-policy.ts';

const env = (name: string) => {
  const value = Deno.env.get(name)?.trim();
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
};
const json = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

async function fingerprint(raw: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async request => {
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  const supplied = request.headers.get('X-Api-Key') ?? '';
  const expected = Deno.env.get('LAVA_TOP_WEBHOOK_SECRET')?.trim() ?? '';
  if (!expected || supplied.length !== expected.length) return json({ error: 'unauthorized' }, 401);
  let diff = 0;
  for (let i = 0; i < supplied.length; i++) diff |= supplied.charCodeAt(i) ^ expected.charCodeAt(i);
  if (diff !== 0) return json({ error: 'unauthorized' }, 401);

  const raw = await request.text();
  let decoded: unknown;
  try { decoded = JSON.parse(raw); } catch { return json({ error: 'invalid_json' }, 400); }
  const parsed = z.object({ eventType: z.string().optional(), event_type: z.string().optional(),
    event_id: z.string().uuid().optional(), contractId: z.string().uuid().optional(),
    parentContractId: z.string().uuid().nullable().optional(), timestamp: z.string().datetime({ offset: true }).optional(), createdAt: z.string().datetime({ offset: true }).optional(),
    created_at: z.string().datetime({ offset: true }).optional(), data: z.unknown().optional() }).passthrough().safeParse(decoded);
  if (!parsed.success) return json({ error: 'invalid_event' }, 400);
  const event = parsed.data;

  const eventType = typeof event.eventType === 'string' ? event.eventType : event.event_type;
  const data = event;
  const contractId = data.contractId ?? data.parentContractId ?? null;
  const eventKey = typeof event.event_id === 'string' ? event.event_id : await fingerprint(raw);
  const eventAt = event.timestamp ?? event.createdAt ?? event.created_at;
  const handled = ['payment.success','payment.failed','subscription.recurring.payment.success',
    'subscription.recurring.payment.failed','subscription.cancelled'];
  if (!eventType || !handled.includes(eventType)) return json({ received: true, ignored: true });
  if (!eventAt || !contractId) return json({ error: 'invalid_event' }, 400);

  let database;
  try {
    database = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: seen, error: seenError } = await database.from('lavatop_webhook_events')
      .select('event_key').eq('event_key', eventKey).maybeSingle();
    if (seenError) throw seenError;
    if (seen) return json({ received: true, duplicate: true });

    let subscriptionRecord: object | null = null;
    if (eventType === 'payment.success' || eventType === 'subscription.recurring.payment.success' ||
        eventType === 'subscription.cancelled' || eventType === 'subscription.recurring.payment.failed') {
      const parentId = eventType === 'payment.success' ? data?.contractId : (data?.parentContractId ?? data?.contractId);
      if (typeof parentId !== 'string' || !/^[0-9a-f-]{36}$/i.test(parentId)) {
        // A valid but unrelated event should not be retried forever.
        return json({ received: true, ignored: true });
      }

      let userId: string | null = null;
      let email: string | null = null;
      let expectedPeriod: string | null = null;
      const { data: existing, error: existingError } = await database.from('lavatop_subscriptions')
        .select('user_id,buyer_email,periodicity').eq('parent_contract_id', parentId).maybeSingle();
      if (existingError) throw existingError;
      if (existing) { userId = existing.user_id; email = existing.buyer_email; expectedPeriod = existing.periodicity; }
      if (!userId) {
        const lookupContract = data?.contractId ?? parentId;
        const { data: intent, error: intentError } = await database.from('lavatop_checkout_intents')
          .select('user_id,buyer_email,periodicity').eq('contract_id', lookupContract).maybeSingle();
        if (intentError) throw intentError;
        if (intent) { userId = intent.user_id; email = intent.buyer_email; expectedPeriod = intent.periodicity; }
      }
      if (!userId || !email || !expectedPeriod) {
        // Do not grant access from an unlinked email-only webhook.
        // Invoice creation may still be saving its ID; retry instead of losing the payment.
        return json({ error: 'checkout_not_linked_yet' }, 503);
      }

      const apiResponse = await fetch(`https://gate.lava.top/api/v1/subscriptions/${parentId}`, {
        headers: { 'X-Api-Key': env('LAVA_TOP_API_KEY'), 'Accept': 'application/json' }, signal: AbortSignal.timeout(15000),
      });
      const subscription = await apiResponse.json().catch(() => ({}));
      if (!apiResponse.ok) throw new Error(`Lava subscription lookup failed: ${apiResponse.status}`);
      const snapshot = lavaSnapshot(subscription, parentId, email, expectedPeriod);
      subscriptionRecord = { parent_contract_id: parentId, user_id: userId, buyer_email: email, ...snapshot };
    } else if (eventType === 'payment.failed') {
      // Recorded atomically with the event below.
    } else if (eventType === 'refund.success' || eventType === 'chargeback.initiated') {
      // The provider sends a separate subscription.cancelled event when a refund/chargeback
      // actually terminates a subscription. Do not revoke every subscription for the buyer email.
    } else if (!['payment.failed'].includes(eventType)) {
      // Unknown events are acknowledged so Lava.top does not retry indefinitely.
      return json({ received: true, ignored: true });
    }

    const { data: processed, error: logError } = await database.rpc('process_lavatop_event', {
      p_event_key: eventKey, p_event_type: eventType, p_contract_id: contractId,
      p_event_at: eventAt, p_subscription: subscriptionRecord,
    });
    if (logError) throw logError;
    return json({ received: true, duplicate: processed === false });
  } catch (error) {
    console.error('Lava webhook processing failed');
    return json({ error: 'webhook_processing_failed' }, 500);
  }
});
