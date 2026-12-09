import { createClient } from 'npm:@supabase/supabase-js@2.84.0';
import { z } from 'npm:zod@3.25.76';
import { lavaInvoiceBody, lavaPlans, lavaGrantsAccess } from '../_shared/lavatop-policy.ts';
import { catalogPrice, type LavaCatalog } from './catalog.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};
const reply = (body: object, status = 200) => Response.json(body, { status, headers: cors });
const env = (name: string) => {
  const value = Deno.env.get(name)?.trim();
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
};

Deno.serve(async request => {
  let diagnosticStage = 'request_received';
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405);

  try {
    diagnosticStage = 'authentication';
    const bearer = request.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!bearer) return reply({ error: 'unauthorized' }, 401);
    const auth = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: authError } = await auth.auth.getUser(bearer);
    if (authError || !user?.email || user.is_anonymous) return reply({ error: 'unauthorized' }, 401);

    diagnosticStage = 'profile_lookup';
    const database = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: profile, error: profileError } = await database.from('profiles')
      .select('role').eq('id', user.id).maybeSingle();
    if (profileError) throw profileError;
    if (profile?.role !== 'parent') return reply({ error: 'parent_account_required' }, 403);

    const action = new URL(request.url).searchParams.get('action') ?? 'checkout';
    if (action === 'status') {
      const { data: subscriptions, error } = await database.from('lavatop_subscriptions')
        .select('parent_contract_id,status,periodicity,access_until,cancelled_at')
        .eq('user_id', user.id).order('last_event_at', { ascending: false });
      if (error) throw error;
      const active = (subscriptions ?? []).find(s => lavaGrantsAccess(s));
      return reply({ paid: Boolean(active), subscription: active ?? null, subscriptions: subscriptions ?? [] });
    }
    if (action === 'cancel') {
      const parsed = z.object({ contractId: z.string().uuid() }).strict().safeParse(await request.json().catch(() => null));
      if (!parsed.success) return reply({ error: 'invalid_contract' }, 400);
      const { data: owned, error } = await database.from('lavatop_subscriptions').select('buyer_email')
        .eq('parent_contract_id', parsed.data.contractId).eq('user_id', user.id).maybeSingle();
      if (error) throw error;
      if (!owned) return reply({ error: 'subscription_not_found' }, 404);
      const query = new URLSearchParams({ contractId: parsed.data.contractId, email: owned.buyer_email });
      const response = await fetch(`https://gate.lava.top/api/v1/subscriptions?${query}`, {
        method: 'DELETE', headers: { 'X-Api-Key': env('LAVA_TOP_API_KEY') }, signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) return reply({ error: 'cancellation_unavailable' }, 502);
      // Only the authenticated webhook changes entitlement, never this button or a return URL.
      return reply({ cancelled: true, awaitingConfirmation: true });
    }
    if (action !== 'checkout') return reply({ error: 'unknown_action' }, 400);
    const parsed = z.object({ plan: z.enum(['month', 'year']), language: z.enum(['RU', 'EN']).default('RU') })
      .strict().safeParse(await request.json().catch(() => null));
    if (!parsed.success) return reply({ error: 'invalid_plan' }, 400);
    const { plan, language } = parsed.data;

    // Preserve existing Paddle and lifetime access: never start a second provider subscription.
    const { data: lifetime, error: lifetimeError } = await database.from('manual_payments')
      .select('id').eq('user_id', user.id).eq('status', 'approved').limit(1);
    if (lifetimeError) throw lifetimeError;
    if (lifetime?.length) return reply({ error: 'already_has_full_access' }, 409);

    // Check Paddle entitlements when its billing tables are reachable, but never
    // make Lava checkout depend on Paddle's availability or configuration.
    try {
      const { data: paddleCustomer, error: customerError } = await database.from('paddle_customers')
        .select('customer_id').eq('environment', 'live').eq('user_id', user.id).maybeSingle();
      if (customerError) throw customerError;
      if (paddleCustomer) {
        const fullAccessPriceId = Deno.env.get('PADDLE_FULL_ACCESS_PRICE_ID')?.trim();
        if (fullAccessPriceId) {
          const { data: purchases, error: purchaseError } = await database.from('paddle_purchases')
            .select('transaction_id').eq('environment', 'live').eq('customer_id', paddleCustomer.customer_id)
            .eq('price_id', fullAccessPriceId).not('completed_at', 'is', null).limit(1);
          if (purchaseError) throw purchaseError;
          if (purchases?.length) return reply({ error: 'already_has_full_access' }, 409);
        }
        const { data: paddleSubs, error: paddleSubError } = await database.from('paddle_subscriptions')
          .select('status,access_until').eq('environment', 'live').eq('customer_id', paddleCustomer.customer_id)
          .in('status', ['active','trialing','past_due','paused']);
        if (paddleSubError) throw paddleSubError;
        if (paddleSubs?.some(s => ['active','trialing'].includes(s.status) &&
          s.access_until && Date.parse(s.access_until) > Date.now())) {
          return reply({ error: 'already_has_active_subscription' }, 409);
        }
      }
    } catch (error) {
      console.warn('Lava checkout: Paddle cross-check unavailable; continuing Lava independently', {
        error: error instanceof Error ? error.name : 'unknown',
      });
    }

    const { data: lavaSubs, error: lavaSubError } = await database.from('lavatop_subscriptions')
      .select('parent_contract_id,status,access_until').eq('user_id', user.id);
    if (lavaSubError) throw lavaSubError;
    if (lavaSubs?.some(s => ['ACTIVE','CANCELLED'].includes(s.status) && s.access_until && Date.parse(s.access_until) > Date.now())) {
      return reply({ error: 'already_has_active_subscription' }, 409);
    }

    diagnosticStage = 'lava_configuration';
    const offerId = env('LAVA_TOP_OFFER_ID');
    if (!/^[0-9a-f-]{36}$/i.test(offerId)) throw new Error('Invalid Lava offer ID');

    // The official v2 products API omits annual prices unless explicitly requested.
    let catalogUrl: string | null = 'https://gate.lava.top/api/v2/products?feedVisibility=ALL&showAllSubscriptionPeriods=true';
    let priceVerified = false;
    for (let page = 0; catalogUrl && page < 10; page++) {
      const catalogResponse: Response = await fetch(catalogUrl, { headers: { 'X-Api-Key': env('LAVA_TOP_API_KEY') }, signal: AbortSignal.timeout(15000) });
      if (!catalogResponse.ok) {
        console.error('Lava catalog request failed', { status: catalogResponse.status, page });
        throw new Error('Lava catalog unavailable');
      }
      diagnosticStage = 'catalog_response';
      const catalog: LavaCatalog = await catalogResponse.json();
      const price = catalogPrice(catalog, offerId, lavaPlans[plan].periodicity);
      console.info('Lava catalog price validation', {
        page, plan, periodicity: lavaPlans[plan].periodicity,
        productCount: catalog.items?.length ?? 0,
        priceFound: Boolean(price), amountMatches: price?.amount === lavaPlans[plan].amount,
      });
      if (price) { priceVerified = price.amount === lavaPlans[plan].amount; break; }
      const next: URL | null = catalog.nextPage ? new URL(catalog.nextPage) : null;
      catalogUrl = next?.origin === 'https://gate.lava.top' && next.pathname === '/api/v2/products' ? next.href : null;
    }
    if (!priceVerified) {
      console.error('Lava offer price not found or mismatched', { plan, periodicity: lavaPlans[plan].periodicity });
      return reply({ error: 'lavatop_price_unavailable' }, 503);
    }

    diagnosticStage = 'pending_checkout_lookup';
    // Reuse a recent pending checkout instead of creating duplicate payment contracts.
    const { data: pending, error: pendingError } = await database.from('lavatop_checkout_intents')
      .select('contract_id,payment_url,periodicity,created_at,state').eq('user_id', user.id)
      .in('state', ['creating','pending']).gt('created_at', new Date(Date.now() - 20 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (pendingError) throw pendingError;
    const periodicity = lavaPlans[plan].periodicity;
    if (pending?.state === 'creating') return reply({ error: 'checkout_preparing' }, 409);
    if (pending?.payment_url && pending.periodicity === periodicity) {
      return reply({ url: pending.payment_url, invoiceId: pending.contract_id, provider: 'lavatop' });
    }
    if (pending) return reply({ error: 'checkout_pending_other_plan' }, 409);

    diagnosticStage = 'checkout_intent_insert';
    const { data: intent, error: intentError } = await database.from('lavatop_checkout_intents')
      .insert({ user_id: user.id, buyer_email: user.email.toLowerCase(), offer_id: offerId,
        periodicity, currency: 'RUB', state: 'creating' })
      .select('id').single();
    if (intentError) throw intentError;

    diagnosticStage = 'lava_invoice_request';
    const apiResponse = await fetch('https://gate.lava.top/api/v3/invoice', {
      method: 'POST',
      headers: { 'X-Api-Key': env('LAVA_TOP_API_KEY'), 'Accept': 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(lavaInvoiceBody(plan, offerId, user.email, language)),
      signal: AbortSignal.timeout(15000),
    });
    const result = await apiResponse.json().catch(() => ({}));
    if (!apiResponse.ok || typeof result?.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(result.id) ||
        typeof result?.paymentUrl !== 'string' || !result.paymentUrl.startsWith('https://')) {
      await database.from('lavatop_checkout_intents').update({ state: 'failed', updated_at: new Date().toISOString() }).eq('id', intent.id);
      console.error('Lava invoice creation failed', { status: apiResponse.status });
      return reply({ error: 'lavatop_checkout_unavailable' }, 502);
    }

    diagnosticStage = 'checkout_intent_update';
    const { error: updateError } = await database.from('lavatop_checkout_intents')
      .update({ contract_id: result.id, payment_url: result.paymentUrl, state: 'pending', updated_at: new Date().toISOString() })
      .eq('id', intent.id);
    if (updateError) throw updateError;
    return reply({ url: result.paymentUrl, invoiceId: result.id, provider: 'lavatop' });
  } catch (error) {
    const errorName = error instanceof Error ? error.name : typeof error;
    const rawMessage = error instanceof Error ? error.message : String(error);
    const safeMessage = rawMessage
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
      .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
      .replace(/\b[a-f0-9]{32,}\b/gi, '[redacted-token]')
      .slice(0, 240);
    console.error('Lava membership checkout failed', { stage: diagnosticStage, errorName, message: safeMessage });
    return reply({ error: 'lavatop_checkout_unavailable' }, 503);
  }
});
