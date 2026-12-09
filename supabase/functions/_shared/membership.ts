import { billingDatabase, hasFullAccess, paddleClient, paddleConfig, requiredEnv } from './paddle.ts';
import { membershipGrantsAccess, type MembershipPlan } from './membership-policy.ts';
import { lavaGrantsAccess } from './lavatop-policy.ts';

export function membershipConfig() {
  if (Deno.env.get('PADDLE_MEMBERSHIP_ENABLED') !== 'true') throw new Error('Membership launch is disabled');
  if (requiredEnv('PADDLE_ENVIRONMENT') !== 'live') throw new Error('Live membership requires live environment');
  const productId = requiredEnv('PADDLE_MEMBERSHIP_PRODUCT_ID');
  const prices = { month: requiredEnv('PADDLE_MEMBERSHIP_MONTH_PRICE_ID'), year: requiredEnv('PADDLE_MEMBERSHIP_YEAR_PRICE_ID') };
  if (!/^pro_[a-z0-9]{26}$/.test(productId) || Object.values(prices).some(id => !/^pri_[a-z0-9]{26}$/.test(id)) || prices.month === prices.year) {
    throw new Error('Invalid membership catalog');
  }
  return { productId, prices };
}

export async function membershipStatus(database: ReturnType<typeof billingDatabase>, customerId: string) {
  const config = membershipConfig();
  const { data, error } = await database.from('paddle_subscriptions')
    .select('subscription_id,status,price_id,product_id,scheduled_change_action,scheduled_change_at,access_until')
    .eq('environment', 'live').eq('customer_id', customerId).eq('product_id', config.productId)
    .order('paddle_created_at', { ascending: false });
  if (error) throw error;
  return { paid: data.some(row => membershipGrantsAccess(row, config.productId, config.prices)), subscriptions: data };
}

export async function validateMembershipPrice(plan: MembershipPlan) {
  const config = membershipConfig();
  const price = await paddleClient('live').prices.get(config.prices[plan]);
  const trial = price.trialPeriod;
  if (price.status !== 'active' || price.productId !== config.productId ||
    price.unitPrice.currencyCode !== 'USD' || price.unitPrice.amount !== (plan === 'month' ? '300' : '2500') ||
    price.billingCycle?.interval !== plan || price.billingCycle?.frequency !== 1 ||
    (plan === 'month' && (trial?.interval !== 'day' || trial.frequency !== 3)) ||
    (plan === 'year' && trial != null) || (price.unitPriceOverrides?.length ?? 0) > 0) {
    throw new Error('Membership price does not match published offer');
  }
  // Trial prices must be card-required and free; verify current API fields separately
  // because the pinned SDK predates requires_payment_method and trial unit_price.
  const response = await fetch(`https://api.paddle.com/prices/${price.id}`, {
    headers: { Authorization: `Bearer ${requiredEnv('PADDLE_API_KEY')}` },
  });
  if (!response.ok) throw new Error('Cannot validate trial settings');
  const { data } = await response.json();
  if (plan === 'month' && (data.trial_period?.requires_payment_method !== true || data.trial_period?.unit_price != null)) {
    throw new Error('A free card-required trial is required');
  }
  return price.id;
}

export async function manualLifetimeAccess(database: ReturnType<typeof billingDatabase>, userId: string) {
  const { data, error } = await database.from('manual_payments').select('id').eq('user_id', userId).eq('status', 'approved').limit(1);
  if (error) throw error;
  return data.length > 0;
}

export async function parentHasFullAccess(userId: string) {
  const database = billingDatabase();
  if (await manualLifetimeAccess(database, userId)) return true;

  let providerCheckFailed = false;
  try {
    const { data: lava, error } = await database.from('lavatop_subscriptions')
      .select('status,access_until').eq('user_id', userId);
    if (error) throw error;
    if (lava?.some(row => lavaGrantsAccess(row))) return true;
  } catch (error) {
    providerCheckFailed = true;
    console.warn('Lava entitlement lookup failed', { error: error instanceof Error ? error.name : 'unknown' });
  }

  try {
    const { data: owner, error } = await database.from('paddle_customers').select('customer_id')
      .eq('environment', 'live').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    if (owner && ((await hasFullAccess(database, paddleConfig(), owner.customer_id)) ||
      (await membershipStatus(database, owner.customer_id)).paid)) return true;
  } catch (error) {
    providerCheckFailed = true;
    console.warn('Paddle entitlement lookup failed', { error: error instanceof Error ? error.name : 'unknown' });
  }

  // Do not deny a valid subscription because one provider's database read failed.
  // If no provider can confirm access and at least one source failed, surface a
  // temporary error instead of reporting a definitive unpaid state.
  if (providerCheckFailed) throw new Error('membership_provider_check_unavailable');
  return false;
}
