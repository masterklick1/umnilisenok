# Умный Лисёнок — isolated push Worker

This Worker is deliberately separate from the app's existing Web Push functions.

## Current scope

- `GET /health`: non-sensitive health check.
- `POST /test`: sends one test notification only to devices registered to the authenticated Supabase user.
- No cron schedule, broadcast endpoint, parent/child fan-out, database writes, or changes to existing notification functions.

## Required Cloudflare Worker secrets

Add these in the Cloudflare dashboard under **Workers & Pages → umnilisenok-push → Settings → Variables and Secrets**. Mark each as a secret:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `FIREBASE_SERVICE_ACCOUNT_JSON`

Never put secret values in this repository or in chat.

## Manual test request

After the Worker is deployed and the app has registered an FCM token, call:

```http
POST /test
Authorization: Bearer <current Supabase access token>
Content-Type: application/json

{"language":"ru"}
```

Use `"en"` for English. The Worker verifies the session with Supabase Auth and queries device tokens only for that same user ID. It cannot target another account through this endpoint.

## Not enabled yet

Scheduled inactivity reminders and parent/child recipient selection are intentionally not included in this first safe stage. They require a separate review of the app's parent-child relationship and activity data before any scheduled sending is added.
