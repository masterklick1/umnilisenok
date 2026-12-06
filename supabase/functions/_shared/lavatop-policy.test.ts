import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { lavaInvoiceBody, lavaPlans, lavaGrantsAccess, lavaSnapshot } from './lavatop-policy.ts';

test('monthly subscription uses 299 RUB and MONTHLY with the shared offer', () => {
  assert.equal(lavaPlans.month.amount, 299);
  assert.deepEqual(lavaInvoiceBody('month', 'shared-offer', 'parent@example.com').periodicity, 'MONTHLY');
  assert.equal(lavaInvoiceBody('month', 'shared-offer', 'parent@example.com').offerId, 'shared-offer');
});
test('annual subscription uses 2490 RUB and PERIOD_YEAR with the same offer', () => {
  assert.equal(lavaPlans.year.amount, 2490);
  assert.equal(lavaInvoiceBody('year', 'shared-offer', 'parent@example.com').periodicity, 'PERIOD_YEAR');
  assert.equal(lavaInvoiceBody('year', 'shared-offer', 'parent@example.com').offerId, 'shared-offer');
});
const remote = { id: 'contract', status: 'COMPLETED', buyer: { email: 'parent@example.com' },
  periodicity: 'MONTHLY', subscriptionStatus: 'ACTIVE', expiredAt: '2030-02-01T00:00:00Z' };
const snapshot = (value = remote) => lavaSnapshot(value, 'contract', 'parent@example.com', 'MONTHLY');
test('opening checkout without a completed payment never grants Premium', () => {
  assert.equal(lavaGrantsAccess(snapshot({ ...remote, status: 'NEW' }), Date.parse('2030-01-01')), false);
  assert.equal(lavaGrantsAccess({ status: 'pending', access_until: remote.expiredAt }, Date.parse('2030-01-01')), false);
});
test('confirmed payment grants Premium and renewal extends its deadline', () => {
  assert.equal(lavaGrantsAccess(snapshot(), Date.parse('2030-01-10')), true);
  assert.equal(lavaGrantsAccess(snapshot({ ...remote, expiredAt: '2030-03-01T00:00:00Z' }), Date.parse('2030-02-10')), true);
});
test('cancellation retains paid time, but expiry revokes Premium exactly at the deadline', () => {
  const cancelled = snapshot({ ...remote, subscriptionStatus: 'CANCELLED' });
  assert.equal(lavaGrantsAccess(cancelled, Date.parse('2030-01-31')), true);
  assert.equal(lavaGrantsAccess(cancelled, Date.parse(remote.expiredAt)), false);
});
test('a terminated or failed subscription cannot extend access', () => {
  assert.equal(lavaGrantsAccess(lavaSnapshot({ ...remote, terminatedAt: '2030-01-15T00:00:00Z' }, 'contract', 'parent@example.com', 'MONTHLY'), Date.parse('2030-01-16')), false);
  assert.equal(lavaGrantsAccess(snapshot({ ...remote, subscriptionStatus: 'FAILED' }), Date.parse('2030-01-10')), false);
});
test('another buyer or subscription period is rejected', () => {
  assert.throws(() => lavaSnapshot(remote, 'contract', 'other@example.com', 'MONTHLY'));
  assert.throws(() => lavaSnapshot(remote, 'contract', 'parent@example.com', 'PERIOD_YEAR'));
});