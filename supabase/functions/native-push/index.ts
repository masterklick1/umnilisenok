import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

const base64Url = (value: Uint8Array | string) => {
  const bytes = typeof value === "string" ? new TextEncoder().encode(value) : value;
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replaceAll("+", "-").replaceAll("/", "_");
};
const pemToBytes = (pem: string) => {
  const body = pem.replace("-----BEGIN PRIVATE KEY-----", "").replace("-----END PRIVATE KEY-----", "").replaceAll("\\n", "").replaceAll("\n", "").replaceAll("\r", "").replaceAll(" ", "").replaceAll("\t", "");
  const binary = atob(body);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
};
async function getFcmAccessToken(serviceAccount: { client_email: string; private_key: string; token_uri?: string }) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64Url(JSON.stringify({ iss: serviceAccount.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: serviceAccount.token_uri || "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const unsigned = `${header}.${claims}`;
  const key = await crypto.subtle.importKey("pkcs8", pemToBytes(serviceAccount.private_key), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned)));
  const response = await fetch(serviceAccount.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${base64Url(signature)}` }),
  });
  if (!response.ok) throw new Error("fcm_oauth_failed");
  const data = await response.json();
  if (typeof data.access_token !== "string") throw new Error("fcm_oauth_missing_token");
  return data.access_token as string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return reply({ error: "unauthorized" }, 401);
    const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anon || !service) return reply({ error: "server_not_configured" }, 503);
    const userClient = createClient(url, anon, { global: { headers: { Authorization: authorization } } });
    const { data: { user }, error } = await userClient.auth.getUser();
    if (error || !user) return reply({ error: "unauthorized" }, 401);
    const body = await req.json().catch(() => null);
    if (!body || body.action !== "test") return reply({ error: "invalid_request" }, 400);
    const language = body.language === "en" ? "en" : "ru";
    const admin = createClient(url, service);
    const { data: devices, error: deviceError } = await admin.from("push_device_tokens").select("token").eq("user_id", user.id);
    if (deviceError) throw deviceError;
    const tokens = [...new Set((devices ?? []).map((d: { token: string }) => d.token).filter(Boolean))];
    if (!tokens.length) return reply({ error: "no_registered_device" }, 404);
    const raw = Deno.env.get("FIREBASE_SERVICE_ACCOUNT_JSON");
    if (!raw) return reply({ error: "fcm_not_configured" }, 503);
    const account = JSON.parse(raw);
    if (!account.project_id || !account.client_email || !account.private_key) return reply({ error: "fcm_credentials_invalid" }, 503);
    const accessToken = await getFcmAccessToken(account);
    const notification = language === "en"
      ? { title: "Hello from Clever Little Fox! 🦊", body: "Wishing you a wonderful day, a happy smile, and exciting new discoveries! Keep learning and shining!" }
      : { title: "Привет от Умного Лисёнка! 🦊", body: "Желаем тебе чудесного дня, отличного настроения и новых интересных открытий! Учись, играй и улыбайся!" };
    const response = await fetch("https://umnilisenok-push.masterklick1.workers.dev/send", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ project_id: account.project_id, tokens, notification }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) return reply({ error: "cloudflare_push_failed", detail: result }, 502);
    return reply(result);
  } catch (error) {
    console.error("Native push test failed:", error instanceof Error ? error.message : "unknown");
    return reply({ error: "push_test_unavailable" }, 503);
  }
});
