import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { catalogPrice } from './catalog.ts';

const offerId = '12b2f5e4-d280-4717-9cb4-dcffc65fa88b';
// Public price fields from the actual v2 products response; no buyer data.
const catalog = { items: [{ offers: [{ id: offerId, prices: [
  { currency: 'USD', amount: 3.59, periodicity: 'MONTHLY' },
  { currency: 'RUB', amount: 299, periodicity: 'MONTHLY' },
  { currency: 'RUB', amount: 2490, periodicity: 'PERIOD_YEAR' },
] }] }] };

test('direct product offers contain the approved monthly RUB price', () => {
  assert.equal(catalogPrice(catalog, offerId, 'MONTHLY')?.amount, 299);
});
test('the same direct offer contains the approved annual RUB price', () => {
  assert.equal(catalogPrice(catalog, offerId, 'PERIOD_YEAR')?.amount, 2490);
});
test('another offer, currency or period cannot satisfy the price check', () => {
  assert.equal(catalogPrice(catalog, 'other-offer', 'MONTHLY'), undefined);
  assert.equal(catalogPrice(catalog, offerId, 'WEEKLY'), undefined);
  assert.equal(catalogPrice({ items: [{ offers: [{ id: offerId, prices: [
    { currency: 'USD', amount: 299, periodicity: 'MONTHLY' },
  ] }] }] }, offerId, 'MONTHLY'), undefined);
});
test('a mismatched provider amount is not accepted as the approved price', () => {
  const wrongPrice = { items: [{ offers: [{ id: offerId, prices: [
    { currency: 'RUB', amount: 300, periodicity: 'MONTHLY' },
  ] }] }] };
  assert.notEqual(catalogPrice(wrongPrice, offerId, 'MONTHLY')?.amount, 299);
});