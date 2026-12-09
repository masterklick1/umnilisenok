import { createClient } from 'npm:@supabase/supabase-js@2.84.0';
import { billingDatabase, hasFullAccess, paddleClient, paddleConfig, requiredEnv } from '../_shared/paddle.ts';
import { manualLifetimeAccess, membershipConfig, membershipStatus, validateMembershipPrice } from '../_shared/membership.ts';
import { membershipPlan } from '../_shared/membership-policy.ts';

const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Cache-Control': 'no-store' };
const reply = (body: object, status = 200) => Response.json(body, { status, headers });

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405);
  try {
    const config = membershipConfig();
    const action = new URL(request.url).searchParams.get('action');
    if (action === 'config') {
      const token = requiredEnv('PADDLE_LIVE_CLIENT_TOKEN');
      if (!token.startsWith('live_')) throw new Error('Live public token required');
      return reply({ token, environment: 'live', prices: config.prices });
    }
    const bearer = request.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!bearer) return reply({ error: 'unauthorized' }, 401);
    const auth = createClient(requiredEnv('SUPABASE_URL'), requiredEnv('SUPABASE_ANON_KEY'), { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error: authError } = await auth.auth.getUser(bearer);
    if (authError || !user?.email || user.is_anonymous) return reply({ error: 'unauthorized' }, 401);
    const database = billingDatabase();
    const { data: profile, error: profileError } = await database.from('profiles').select('role').eq('id', user.id).maybeSingle();
    if (profileError) throw profileError;
    if (action === 'access') {
      const userIds = [user.id];
      if (profile?.role === 'child') {
        const { data: links, error } = await database.from('parent_child_links').select('parent_id').eq('child_id', user.id);
        if (error) throw error;
        userIds.push(...links.map(link => link.parent_id));
      }
      let providerCheckFailed = false;
      for (const id of userIds) {
        // Separate internal test entitlement; never represented as a payment.
        const { data: testGrant, error: testGrantError } = await database.from('test_access_grants')
          .select('user_id').eq('user_id', id).maybeSingle();
        if (testGrantError) throw testGrantError;
        if (testGrant) return reply({ paid: true });
        if (await manualLifetimeAccess(database, id)) return reply({ paid: true });

        // Each payment provider is checked independently. A failure in one source
        // must not hide a valid entitlement recorded by the other provider.
        try {
          const { data: lavaRows, error: lavaError } = await database.from('lavatop_subscriptions')
            .select('status,access_until').eq('user_id', id);
          if (lavaError) throw lavaError;
          if (lavaRows?.some(row => ['ACTIVE','CANCELLED'].includes(row.status) &&
            row.access_until && Date.parse(row.access_until) > Date.now())) return reply({ paid: true });
        } catch (error) {
          providerCheckFailed = true;
          console.warn('Lava entitlement lookup failed during shared access check', { error: error instanceof Error ? error.name : 'unknown' });
        }

        try {
          const { data: payer, error } = await database.from('paddle_customers')
            .select('customer_id').eq('environment', 'live').eq('user_id', id).maybeSingle();
          if (error) throw error;
          if (payer && ((await hasFullAccess(database, paddleConfig(), payer.customer_id)) ||
            (await membershipStatus(database, payer.customer_id)).paid)) return reply({ paid: true });
        } catch (error) {
          providerCheckFailed = true;
          console.warn('Paddle entitlement lookup failed during shared access check', { error: error instanceof Error ? error.name : 'unknown' });
        }
      }
      if (providerCheckFailed) return reply({ error: 'entitlement_check_unavailable' }, 503);
      return reply({ paid: false });
    }
    if (profile?.role !== 'parent') return reply({ error: 'parent_account_required' }, 403);
    const { data: owner, error: ownerError } = await database.from('paddle_customers').select('customer_id').eq('environment', 'live').eq('user_id', user.id).maybeSingle();
    if (ownerError) throw ownerError;
    const status = owner ? await membershipStatus(database, owner.customer_id) : { paid: false, subscriptions: [] };
    const legacy = await manualLifetimeAccess(database, user.id) || (owner ? await hasFullAccess(database, paddleConfig(), owner.customer_id) : false);
    if (action === 'status') return reply({ ...status, paid: status.paid || legacy, lifetime: legacy, customerId: owner?.customer_id ?? null });
    const paddle = paddleClient('live');
    if (action === 'portal') {
      if (!owner) return reply({ error: 'no_billing_customer' }, 404);
      const session = await paddle.customerPortalSessions.create(owner.customer_id, status.subscriptions.slice(0, 25).map(row => row.subscription_id));
      return reply({ url: session.urls.general.overview });
    }
    if (action !== 'checkout') return reply({ error: 'unknown_action' }, 400);
    if (legacy) return reply({ error: 'already_purchased' }, 409);
    // Cross-provider conflict check is advisory: Paddle checkout must remain available
    // when Lava's subscription table is temporarily unavailable.
    try {
      const { data: lavaRows, error: lavaError } = await database.from('lavatop_subscriptions')
        .select('status,access_until').eq('user_id', user.id);
      if (lavaError) throw lavaError;
      const lavaPaid = lavaRows?.some(row => ['ACTIVE','CANCELLED'].includes(row.status) &&
        row.access_until && Date.parse(row.access_until) > Date.now()) ?? false;
      if (lavaPaid) return reply({ error: 'manage_existing_subscription' }, 409);
    } catch (error) {
      console.warn('Paddle checkout: Lava cross-check unavailable; continuing Paddle independently', {
        error: error instanceof Error ? error.name : 'unknown',
      });
    }
    if (status.subscriptions.some(row => ['active', 'trialing', 'past_due', 'paused'].includes(row.status))) return reply({ error: 'manage_existing_subscription' }, 409);
    const body = await request.json();
    const plan = typeof body.priceId === 'string' ? membershipPlan(body.priceId, config.prices) : null;
    if (!plan) return reply({ error: 'invalid_price' }, 400);
    // Never silently grant another trial to a previously subscribed account.
    if (plan === 'month' && status.subscriptions.length) return reply({ error: 'trial_already_used' }, 409);
    const priceId = await validateMembershipPrice(plan);
    let customerId = owner?.customer_id;
    if (!customerId) {
      const customer = await paddle.customers.create({ email: user.email });
      const { error } = await database.rpc('record_paddle_customer', { p_environment: 'live', p_customer_id: customer.id, p_email: customer.email, p_updated_at: customer.updatedAt, p_user_id: user.id });
      if (error) throw error;
      customerId = customer.id;
    }
    // Only the signed-in parent's server-owned customer is used. No client ownership data.
    const { data: claim, error: claimError } = await database.rpc('claim_membership_checkout', {
      p_user_id: user.id, p_product_id: config.productId, p_price_id: priceId,
    });
    if (claimError) throw claimError;
    if (claim.blocked) return reply({ error: 'manage_existing_subscription' }, 409);
    if (!claim.acquired) {
      if (claim.priceId !== priceId) return reply({ error: 'checkout_pending_other_plan' }, 409);
      if (!claim.transactionId) return reply({ error: 'checkout_preparing' }, 409);
      return reply({ transactionId: claim.transactionId, priceId, customerId });
    }
    const transaction = await paddle.transactions.create({ customerId, items: [{ priceId, quantity: 1 }] });
    const { error: lockError } = await database.from('paddle_membership_checkouts')
      .update({ transaction_id: transaction.id, updated_at: new Date().toISOString() })
      .eq('user_id', user.id).eq('price_id', priceId).eq('state', 'pending');
    if (lockError) throw lockError;
    return reply({ transactionId: transaction.id, priceId, customerId });
  } catch (error) {
    const errorName = error instanceof Error ? error.name : typeof error;
    const rawMessage = error instanceof Error ? error.message : String(error);
    const safeMessage = rawMessage.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
      .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]').slice(0, 200);
    console.error('Paddle membership request failed', { action: new URL(request.url).searchParams.get('action'), errorName, message: safeMessage });
    return reply({ error: 'membership_unavailable' }, 503);
  }
});
