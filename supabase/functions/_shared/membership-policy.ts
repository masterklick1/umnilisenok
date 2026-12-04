export type MembershipPlan = 'month' | 'year';

export interface MembershipRow {
  subscription_id: string;
  status: string;
  price_id: string;
  product_id: string;
  scheduled_change_action: string | null;
  scheduled_change_at: string | null;
  access_until: string | null;
}

export function membershipPlan(priceId: string, prices: Record<MembershipPlan, string>): MembershipPlan | null {
  return priceId === prices.month ? 'month' : priceId === prices.year ? 'year' : null;
}

export function membershipGrantsAccess(row: MembershipRow, productId: string, prices: Record<MembershipPlan, string>, now = Date.now()) {
  // A scheduled cancellation retains access until Paddle actually cancels it.
  return row.product_id === productId && membershipPlan(row.price_id, prices) !== null &&
    ['active', 'trialing'].includes(row.status) && row.access_until !== null && Date.parse(row.access_until) > now;
}
