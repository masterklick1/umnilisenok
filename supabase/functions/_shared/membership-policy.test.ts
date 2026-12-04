import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { membershipGrantsAccess, membershipPlan, type MembershipRow } from './membership-policy.ts';

const prices = { month: 'monthly', year: 'annual' };
const row: MembershipRow = { subscription_id: 'sub_test', status: 'trialing', price_id: prices.month,
  product_id: 'full_access', scheduled_change_action: 'cancel', scheduled_change_at: '2030-01-04T00:00:00Z', access_until: '2030-01-04T00:00:00Z' };
const now = Date.parse('2030-01-02T00:00:00Z');
test('trial and scheduled cancellation retain access until the actual deadline', () => {
  assert.equal(membershipGrantsAccess(row, 'full_access', prices, now), true);
  assert.equal(membershipGrantsAccess(row, 'full_access', prices, Date.parse(row.access_until!)), false);
  assert.equal(membershipGrantsAccess({ ...row, access_until: null }, 'full_access', prices, now), false);
});
test('a different app, price or terminal subscription cannot grant full access', () => {
  for (const status of ['canceled', 'paused', 'past_due']) assert.equal(membershipGrantsAccess({ ...row, status }, 'full_access', prices, now), false);
  assert.equal(membershipGrantsAccess({ ...row, product_id: 'another_app' }, 'full_access', prices, now), false);
  assert.equal(membershipGrantsAccess({ ...row, price_id: 'sandbox_trial' }, 'full_access', prices, now), false);
  assert.equal(membershipPlan('not_allowed', prices), null);
});
test('annual paid subscriptions grant the same access as monthly subscriptions', () => {
  assert.equal(membershipGrantsAccess({ ...row, status: 'active', price_id: prices.year }, 'full_access', prices, now), true);
});
