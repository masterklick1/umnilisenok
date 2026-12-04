# Full access membership — staged rollout

Repository: `masterklick1/umnilisenok`. Code may be merged with both rollout flags disabled. This does not activate memberships. Enable the customer offer only after the checks below pass.
The agent did not modify live catalog entities, tokens, secrets, customers or subscriptions. The user created the two membership prices through the dashboard.

## Agreed offer

- Full access: Russian/English activities, math, games, creativity, narrated stories,
  page reading, parent dashboard and existing parental features.
- Monthly: USD 3, a **free, card-required 3-day trial**, then monthly renewal.
- Annual: USD 25 immediately and each year thereafter, **no trial**. The request
  specified the 3-day trial for monthly; annual terms are explicit on the page.
- Cancel through Paddle Customer Portal. Scheduled cancellation retains access
  until its deadline; actual cancellation/expiry denies it. No grace for `past_due`.
- Preserve earlier Paddle one-time purchases and approved manual payments.
- Free samples: app catalog, Russian alphabet and settings. Demo sessions may
  browse these sections without payment; paid activities use the entitlement guard.

## Catalog — dashboard step if Paddle MCP remains unavailable

In **live** Catalog → Products, reuse the existing full-access product
`pro_01m7hmx1psx9rm0yfm161y2ar5`. Keep its USD 1 one-time price
`pri_01m7hmyq4c89kvbatnev8mppd0` unchanged for historical purchases.
The user created the two additional live prices and supplied these IDs. Their complete API settings still need an authenticated read or checkout verification:

- Monthly, reported as USD 3/month with 3 trial days: `pri_01m900ah3hzry1s20m78dx7pjg`.
- Annual, reported as USD 25/year: `pri_01m900h2ea10eew8crahtnkm7h`.

Expected settings (the old one-time price is unchanged):

| Price | Base amount | Billing cycle | Free trial | Payment method |
|---|---|---|---|---|
| Full access monthly | USD `300` | month × 1 | day × 3; trial unit price null | required |
| Full access annual | USD `2500` | year × 1 | none | required |

No regional overrides are assumed. Do not silently change account tax mode,
currency or payment methods. Show the final tax/currency/first charge date in checkout.
The server validates the selected Paddle price before creating any transaction,
including explicit `trial_period.requires_payment_method: true` for the monthly plan.
Never put API keys or signing secrets in the repository or chat.

## Database and function deployment

The user applies SQL manually in the **Lovable Cloud database for this app**,
not either unrelated connected Supabase project.
Prerequisite: `20261125130000_paddle_sandbox_subscriptions.sql` must already be
applied. Then run `docs/paddle-membership-setup.sql` in Lovable SQL Editor. It bundles both new migrations in one transaction and can safely be retried. Alternatively apply the two numbered membership migrations in order, but do not run the original non-idempotent checkout-guard migration again.
It only adds a nullable expiry column and updates the existing guarded RPC.
No hosted SQL was executed during this change.

Deploy `paddle-membership`, `paddle-webhook`, `paddle-account`, `analyze-child`, and `analyze-monitoring` together.
Keep the existing live webhook URL and **its existing signing secret**.
In the existing live notification destination, add:
`subscription.created`, `subscription.updated`, `subscription.trialing`,
`subscription.activated`, `subscription.canceled`, `subscription.paused`,
`subscription.resumed`, `subscription.past_due`. Keep existing customer and transaction events.
Do not recreate or delete the destination. Verify the portal's cancellation action.

Server secrets, with the actual new live IDs (not placeholders):

```dotenv
PADDLE_ENVIRONMENT=live
PADDLE_MEMBERSHIP_PRODUCT_ID=pro_01m7hmx1psx9rm0yfm161y2ar5
PADDLE_MEMBERSHIP_MONTH_PRICE_ID=pri_01m900ah3hzry1s20m78dx7pjg
PADDLE_MEMBERSHIP_YEAR_PRICE_ID=pri_01m900h2ea10eew8crahtnkm7h
PADDLE_LIVE_CLIENT_TOKEN=live_...
PADDLE_MEMBERSHIP_ENABLED=true
```

Reuse the existing `PADDLE_API_KEY` and `PADDLE_WEBHOOK_SECRET` if they are correct.
**Keep `PADDLE_FULL_ACCESS_PRICE_ID` as the original one-time price.** Otherwise
historical purchases would no longer match. The backend blocks new one-time checkout
requests when memberships are enabled but continues recognizing earlier purchases.

Frontend `VITE_PADDLE_MEMBERSHIP_ENABLED=true` switches `/checkout` to memberships
and enables the route guard. The new `/membership` page is available for staging.
Both flags default disabled: do not set either on the customer build before validation.
The build plugin `config/membership-pages.ts` publishes membership pricing, terms and refund pages only when the frontend flag is true. With the flag false, the public pages retain the original offer. This keeps a code-only merge from advertising an unconfigured subscription.

## Required checks before publication

1. Confirm card-required 3-day monthly trial in the actual live catalog and checkout;
   confirm no trial and USD 25 yearly recurrence on annual. Complete the zero-charge
   monthly trial checkout yourself, with awareness that it starts a real subscription.
2. Confirm signature-verified 2xx deliveries, an owned `paddle_customers` row,
   live subscription/transaction rows, and correct `access_until` from Paddle.
3. Confirm parent access and inherited access for their linked child; another family
   and unrelated Paddle product must not grant access. Verify paid-feature behavior before costly operations. Both existing Lovable AI
   endpoints (`analyze-child` and `analyze-monitoring`) now check server-owned
   entitlements before the AI request. The page reader and speech lesson use
   on-device/browser processing; the route guard controls their normal UI access.
   Existing basic parental safety services are not disabled by the payment guard.
4. Schedule cancellation: access stays until `access_until`. Immediate cancellation:
   denied. A stale/duplicate webhook cannot restore an older active state. Expiry
   denies access even if an ending webhook is delayed; missing renewal notifications
   may require reconciliation to restore access (no reconciliation job added here).
5. Confirm existing approved manual payments and historical lifetime purchases still
   grant access without a new subscription; never modify their rows.
6. Confirm closing/erroring checkout re-enables its button; repeat clicks and multiple
   tabs must not create duplicate subscriptions. The server-only checkout guard serializes attempts per parent and reuses the same
   transaction instead of creating another. Selecting another plan after checkout
   has started requires returning to the original plan or support. If the process
   fails after claiming but before saving the transaction, it fails closed; support
   must inspect Paddle before resetting the internal coordination state. No timed
   retry blindly creates a second transaction.
7. Returning customers who canceled monthly cannot receive another trial: this initial
   implementation explicitly asks them to contact support. A self-service restart
   without a trial needs a separate no-trial monthly price and remains follow-up work.
8. Validate the Android build: no new native purchase link is introduced by the guard.
   The membership page also hides external portal links in the native runtime.
9. Confirm public HTTPS legal pages, prices, contact path and approved checkout domain.
10. Confirm webhook IP restrictions at a trusted ingress; preserve signature checks.
    The existing Edge webhook still uses signature verification only. Do not trust a
    client-supplied `X-Forwarded-For` as a substitute for a trusted proxy allowlist.

## Checks run locally

- Frontend TypeScript and targeted ESLint.
- Production Vite builds with the membership flag both true and false; checked the emitted pricing page in each build.
- Server typecheck for all five affected functions.
- Membership policy tests: trial/annual access, exact expiry, scheduled cancellation,
  invalid product/price, and revoked statuses.
- Disposable PostgreSQL migration/RPC tests: ordering, replay, environment isolation,
  expiry storage and restricted roles. No hosted DB access.

This document lists pending checks explicitly; local checks do not prove a live payment.
