import { createClient } from 'npm:@supabase/supabase-js@2.84.0';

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
  if (!expected || supplied.length !== expected.length ||
      !crypto.subtle.timingSafeEqual) {
    // Deno Web Crypto does not expose timingSafeEqual in all runtimes; use a constant-time byte comparison below.
    if (!expected || supplied.length !== expected.length) return json({ error: 'unauthorized' }, 401);
  }
  let diff = 0;
  for (let i = 0; i < supplied.length; i++) diff |= supplied.charCodeAt(i) ^ expected.charCodeAt(i);
  if (diff !== 0) return json({ error: 'unauthorized' }, 401);

  const raw = await request.text();
  let event: any;
  try { event = JSON.parse(raw); } catch { return json({ error: 'invalid_json' }, 400); }

  const eventType = typeof event.eventType === 'string' ? event.eventType : event.event_type;
  const data = eventType === 'refund.success' || eventType === 'chargeback.initiated' ? event.data : event;
  const contractId = data?.contractId ?? data?.parentContractId ?? null;
  const eventKey = typeof event.event_id === 'string' ? event.event_id : await fingerprint(raw);

  let database;
  try {
    database = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: seen, error: seenError } = await database.from('lavatop_webhook_events')
      .select('event_key').eq('event_key', eventKey).maybeSingle();
    if (seenError) throw seenError;
    if (seen) return json({ received: true, duplicate: true });

    if (eventType === 'payment.success' || eventType === 'subscription.recurring.payment.success' ||
        eventType === 'subscription.cancelled' || eventType === 'subscription.recurring.payment.failed') {
      const parentId = eventType === 'payment.success' ? data?.contractId : (data?.parentContractId ?? data?.contractId);
      if (typeof parentId !== 'string' || !/^[0-9a-f-]{36}$/i.test(parentId)) {
        // A valid but unrelated event should not be retried forever.
        return json({ received: true, ignored: true });
      }

      let userId: string | null = null;
      let email: string | null = null;
      const { data: existing } = await database.from('lavatop_subscriptions')
        .select('user_id,buyer_email').eq('parent_contract_id', parentId).maybeSingle();
      if (existing) { userId = existing.user_id; email = existing.buyer_email; }
      if (!userId) {
        const lookupContract = data?.contractId ?? parentId;
        const { data: intent, error: intentError } = await database.from('lavatop_checkout_intents')
          .select('user_id,buyer_email,periodicity').eq('contract_id', lookupContract).maybeSingle();
        if (intentError) throw intentError;
        if (intent) { userId = intent.user_id; email = intent.buyer_email; }
      }
      if (!userId || !email) {
        // Do not grant access from an unlinked email-only webhook.
        console.error('Lava webhook has no matching checkout intent', eventType, parentId);
        return json({ received: true, ignored: true });
      }

      const apiResponse = await fetch(`https://gate.lava.top/api/v1/subscriptions/${parentId}`, {
        headers: { 'X-Api-Key': env('LAVA_TOP_API_KEY'), 'Accept': 'application/json' },
      });
      const subscription = await apiResponse.json().catch(() => ({}));
      if (!apiResponse.ok) throw new Error(`Lava subscription lookup failed: ${apiResponse.status}`);
      const periodicity = subscription.periodicity;
      if (!['MONTHLY','PERIOD_90_DAYS','PERIOD_180_DAYS','PERIOD_YEAR'].includes(periodicity)) {
        throw new Error('Unexpected Lava subscription periodicity');
      }
      const remoteStatus = subscription.subscriptionStatus;
      if (!['ACTIVE','CANCELLED','FAILED'].includes(remoteStatus)) throw new Error('Unexpected Lava subscription status');
      const expiresAt = typeof subscription.expiredAt === 'string' ? subscription.expiredAt : null;
      const cancelledAt = typeof subscription.cancelledAt === 'string' ? subscription.cancelledAt : null;
      const eventAt = typeof data.timestamp === 'string' ? data.timestamp : new Date().toISOString();

      const { error: upsertError } = await database.from('lavatop_subscriptions').upsert({
        parent_contract_id: parentId, user_id: userId, buyer_email: email,
        periodicity, status: remoteStatus, access_until: expiresAt,
        cancelled_at: cancelledAt, last_event_at: eventAt, updated_at: new Date().toISOString(),
      }, { onConflict: 'parent_contract_id' });
      if (upsertError) throw upsertError;

      if (data?.contractId) {
        await database.from('lavatop_checkout_intents').update({
          state: remoteStatus === 'ACTIVE' ? 'completed' : remoteStatus.toLowerCase(),
          updated_at: new Date().toISOString(),
        }).eq('contract_id', data.contractId);
      }
    } else if (eventType === 'refund.success' || eventType === 'chargeback.initiated') {
      // Refunds/chargebacks do not necessarily cancel a subscription. The provider explicitly
      // marks subscription_cancelled when the subscription itself was cancelled.
      if (data?.subscription_cancelled === true) {
        const buyerEmail = data?.customer_email?.toLowerCase();
        if (buyerEmail) {
          const { data: rows, error } = await database.from('lavatop_subscriptions')
            .select('parent_contract_id').eq('buyer_email', buyerEmail);
          if (error) throw error;
          for (const row of rows ?? []) {
            await database.from('lavatop_subscriptions').update({
              status: 'CANCELLED', access_until: new Date().toISOString(),
              cancelled_at: new Date().toISOString(), updated_at: new Date().toISOString(),
            }).eq('parent_contract_id', row.parent_contract_id);
          }
        }
      }
    } else if (!['payment.failed'].includes(eventType)) {
      // Unknown events are acknowledged so Lava.top does not retry indefinitely.
      return json({ received: true, ignored: true });
    }

    const { error: logError } = await database.from('lavatop_webhook_events')
      .insert({ event_key: eventKey, event_type: String(eventType ?? 'unknown'), contract_id: contractId });
    if (logError && logError.code !== '23505') throw logError;
    return json({ received: true });
  } catch (error) {
    console.error('Lava webhook processing failed', error instanceof Error ? error.message : 'unknown');
    return json({ error: 'webhook_processing_failed' }, 500);
  }
});
