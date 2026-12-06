import { createClient } from 'npm:@supabase/supabase-js@2.84.0';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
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
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405);

  try {
    const bearer = request.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!bearer) return reply({ error: 'unauthorized' }, 401);
    const auth = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: authError } = await auth.auth.getUser(bearer);
    if (authError || !user?.email || user.is_anonymous) return reply({ error: 'unauthorized' }, 401);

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
      const active = (subscriptions ?? []).find(s =>
        ['ACTIVE','CANCELLED'].includes(s.status) && s.access_until && Date.parse(s.access_until) > Date.now());
      return reply({ paid: Boolean(active), subscription: active ?? null, subscriptions: subscriptions ?? [] });
    }
    if (action !== 'checkout') return reply({ error: 'unknown_action' }, 400);
    const body = await request.json().catch(() => ({}));
    const plan = body?.plan === 'month' || body?.plan === 'year' ? body.plan : null;
    if (!plan) return reply({ error: 'invalid_plan' }, 400);

    // Preserve existing Paddle and lifetime access: never start a second provider subscription.
    const { data: lifetime, error: lifetimeError } = await database.from('manual_payments')
      .select('id').eq('user_id', user.id).eq('status', 'approved').limit(1);
    if (lifetimeError) throw lifetimeError;
    if (lifetime?.length) return reply({ error: 'already_has_full_access' }, 409);

    const { data: paddleCustomer, error: customerError } = await database.from('paddle_customers')
      .select('customer_id').eq('environment', 'live').eq('user_id', user.id).maybeSingle();
    if (customerError) throw customerError;
    if (paddleCustomer) {
      const { data: paddleSubs, error: paddleSubError } = await database.from('paddle_subscriptions')
        .select('status,access_until').eq('environment', 'live').eq('customer_id', paddleCustomer.customer_id)
        .in('status', ['active','trialing','past_due','paused']);
      if (paddleSubError) throw paddleSubError;
      if (paddleSubs?.some(s => ['active','trialing'].includes(s.status) &&
        s.access_until && Date.parse(s.access_until) > Date.now())) {
        return reply({ error: 'already_has_active_subscription' }, 409);
      }
    }

    const { data: lavaSubs, error: lavaSubError } = await database.from('lavatop_subscriptions')
      .select('parent_contract_id,status,access_until').eq('user_id', user.id);
    if (lavaSubError) throw lavaSubError;
    if (lavaSubs?.some(s => ['ACTIVE','CANCELLED'].includes(s.status) && s.access_until && Date.parse(s.access_until) > Date.now())) {
      return reply({ error: 'already_has_active_subscription' }, 409);
    }

    const offerId = env(plan === 'month' ? 'LAVA_TOP_MONTH_OFFER_ID' : 'LAVA_TOP_YEAR_OFFER_ID');
    if (!/^[0-9a-f-]{36}$/i.test(offerId)) throw new Error('Invalid Lava offer ID');

    // Reuse a recent pending checkout instead of creating duplicate payment contracts.
    const { data: pending, error: pendingError } = await database.from('lavatop_checkout_intents')
      .select('contract_id,payment_url,periodicity,created_at,state').eq('user_id', user.id)
      .in('state', ['creating','pending']).gt('created_at', new Date(Date.now() - 20 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (pendingError) throw pendingError;
    const periodicity = plan === 'month' ? 'MONTHLY' : 'PERIOD_YEAR';
    if (pending?.state === 'creating') return reply({ error: 'checkout_preparing' }, 409);
    if (pending?.payment_url && pending.periodicity === periodicity) {
      return reply({ url: pending.payment_url, invoiceId: pending.contract_id, provider: 'lavatop' });
    }
    if (pending) return reply({ error: 'checkout_pending_other_plan' }, 409);

    const { data: intent, error: intentError } = await database.from('lavatop_checkout_intents')
      .insert({ user_id: user.id, buyer_email: user.email.toLowerCase(), offer_id: offerId,
        periodicity, currency: 'RUB', state: 'creating' })
      .select('id').single();
    if (intentError) throw intentError;

    const siteUrl = 'https://umnilisenok.lovable.app';
    const apiResponse = await fetch('https://gate.lava.top/api/v3/invoice', {
      method: 'POST',
      headers: { 'X-Api-Key': env('LAVA_TOP_API_KEY'), 'Accept': 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: user.email,
        offerId,
        currency: 'RUB',
        periodicity,
        buyerLanguage: 'RU',
        successful_return_url: `${siteUrl}/membership?provider=lava&result=returned`,
        failure_return_url: `${siteUrl}/membership?provider=lava&result=failed`,
        cancel_return_url: `${siteUrl}/membership?provider=lava&result=cancelled`,
      }),
    });
    const result = await apiResponse.json().catch(() => ({}));
    if (!apiResponse.ok || typeof result?.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(result.id) ||
        typeof result?.paymentUrl !== 'string' || !result.paymentUrl.startsWith('https://')) {
      await database.from('lavatop_checkout_intents').update({ state: 'failed', updated_at: new Date().toISOString() }).eq('id', intent.id);
      console.error('Lava invoice creation failed', apiResponse.status);
      return reply({ error: 'lavatop_checkout_unavailable' }, 502);
    }

    const { error: updateError } = await database.from('lavatop_checkout_intents')
      .update({ contract_id: result.id, payment_url: result.paymentUrl, state: 'pending', updated_at: new Date().toISOString() })
      .eq('id', intent.id);
    if (updateError) throw updateError;
    return reply({ url: result.paymentUrl, invoiceId: result.id, provider: 'lavatop' });
  } catch (error) {
    console.error('Lava membership checkout failed', error instanceof Error ? error.message : 'unknown');
    return reply({ error: 'lavatop_checkout_unavailable' }, 503);
  }
});
