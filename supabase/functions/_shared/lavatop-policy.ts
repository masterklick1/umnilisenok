export type LavaPlan = 'month' | 'year';
export const lavaPlans = {
  month: { periodicity: 'MONTHLY', amount: 299, currency: 'RUB' },
  year: { periodicity: 'PERIOD_YEAR', amount: 2490, currency: 'RUB' },
} as const;

export function lavaGrantsAccess(row: { status: string; access_until: string | null }, now = Date.now()) {
  return ['ACTIVE', 'CANCELLED'].includes(row.status) && row.access_until !== null && Date.parse(row.access_until) > now;
}

export function lavaInvoiceBody(plan: LavaPlan, offerId: string, email: string, language: 'RU' | 'EN' = 'RU') {
  return { email, offerId, currency: 'RUB', periodicity: lavaPlans[plan].periodicity, buyerLanguage: language,
    successful_return_url: 'https://umnilisenok.lovable.app/membership?provider=lava&result=returned',
    failure_return_url: 'https://umnilisenok.lovable.app/membership?provider=lava&result=failed',
    cancel_return_url: 'https://umnilisenok.lovable.app/membership?provider=lava&result=cancelled' };
}

export function lavaSnapshot(remote: {
  id: string; status: string; buyer: { email: string }; periodicity: string;
  subscriptionStatus: string; expiredAt?: string | null; terminatedAt?: string | null; cancelledAt?: string | null;
}, contractId: string, email: string, periodicity: string) {
  if (remote.id !== contractId || remote.buyer.email.toLowerCase() !== email.toLowerCase() ||
    remote.periodicity !== periodicity || !['MONTHLY', 'PERIOD_YEAR'].includes(remote.periodicity) ||
    !['ACTIVE', 'CANCELLED', 'FAILED'].includes(remote.subscriptionStatus)) throw new Error('Invalid subscription snapshot');
  const dates = [remote.expiredAt, remote.terminatedAt].filter((v): v is string => Boolean(v));
  if (dates.some(v => !Number.isFinite(Date.parse(v)))) throw new Error('Invalid subscription deadline');
  const deadline = dates.length ? new Date(Math.min(...dates.map(Date.parse))).toISOString() : null;
  return { status: remote.status === 'COMPLETED' ? remote.subscriptionStatus : 'FAILED',
    access_until: deadline, cancelled_at: remote.cancelledAt ?? null, periodicity: remote.periodicity };
}