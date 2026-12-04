# Requests for full access: launch

The frontend and Edge handler support Russian and English. No Paddle products, prices, subscriptions, API keys or payment records change.

## Lovable deployment

1. Execute `supabase/migrations/20261204160000_child_access_requests.sql` against this project's Lovable Cloud database. It is additive and can be reapplied. Do not use a different Supabase project.
2. Deploy `child-access-request` with the settings in `supabase/config.toml`. The handler verifies the bearer token itself. Keep existing secrets.
3. Push uses the existing `VAPID_PRIVATE_KEY`, `VAPID_PUBLIC_KEY`, and `VAPID_SUBJECT` setup. Do not rotate keys. Missing VAPID configuration or disabled browser notifications does not block saving requests in the parent dashboard.
4. Open the parent dashboard once in each parent's chosen language. This saves their preference for future request pushes. Until a preference is saved, push copy defaults to Russian. Child and dashboard copy always follows the app language.
5. Sync the frontend and verify in Preview, then publish after checking.

## Verify

- Use a linked child with no full access. Open Math, click “Ask a parent”. A durable request should appear in the parent's dashboard within 20 seconds, or on refresh. Push is best effort, only on devices with working web push subscriptions.
- In parent “play here” mode, the request must use the active linked child's ID and show no child-facing payment button.
- Multiple taps, another subject and reopening the page within 24 hours must reuse the request without another push. Dismissing it must not reset the cooldown. A reminder may be created after 24 hours.
- In the dashboard, “Review full access” opens the account's full-access settings, without starting a purchase. “Got it, dismiss” hides only that parent's request.
- Test English parent + Russian child, then Russian parent + English child. Push follows the parent's saved preference; the two screens use their respective app languages.
- Disable push: the request must still be visible in the dashboard. Without a linked parent, show linking instructions and never claim the request was sent.
- A child/stranger must not list or dismiss another family's requests. Unauthenticated calls must return 401.

## Local checks

`npx tsc --noEmit -p tsconfig.app.json`

`npm run build`

`npx deno check --no-lock --node-modules-dir=auto supabase/functions/child-access-request/index.ts`

`npx deno run -A --no-lock --node-modules-dir=auto scripts/test-child-access-requests-sql.ts`

Storage is one record per child/parent pair. Each linked parent independently receives and dismisses requests. Retrying after a transport failure does not resend push. Push is not a guaranteed-delivery queue; the durable dashboard record remains the source of truth.
