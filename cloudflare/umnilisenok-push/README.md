# Умный Лисёнок — isolated push Worker

This Worker is isolated from the app's existing Web Push functions.

## Current scope

- `GET /health`: non-sensitive health check.
- `POST /send`: accepts a short-lived Google OAuth access token created server-side by the Lovable Edge Function, verifies that the token is valid and has the Firebase Messaging scope, then sends the supplied notification to the supplied FCM device tokens.
- No Supabase credentials, Firebase service-account private key, database access, cron schedule, broadcast endpoint, or parent/child fan-out is stored in Cloudflare.
- The Lovable Edge Function remains responsible for authenticating the app user and selecting only that user's device tokens.

## Security boundary

The Worker does not trust a client-supplied FCM token list on its own: it requires a Google OAuth token with the Firebase Messaging scope and verifies it with Google's token-info endpoint. The only code path that creates this token is the authenticated Lovable Edge Function, which reads tokens for the authenticated user only. Do not expose the Worker endpoint directly in the app client.

## Not enabled yet

Scheduled inactivity reminders and parent/child recipient selection are intentionally not included. They require a separate review of parent-child relationships, per-user language preferences, and activity data before scheduled sending is added.
