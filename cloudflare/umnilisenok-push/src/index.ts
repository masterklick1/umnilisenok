interface Env {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  FIREBASE_SERVICE_ACCOUNT_JSON: string;
}

type Language = "ru" | "en";

interface FirebaseServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
  token_uri?: string;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

function base64Url(input: Uint8Array | string): string {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input;
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replaceAll("+", "-").replaceAll("/", "_");
}

function pemToBytes(pem: string): Uint8Array {
  const body = pem
    .replace("-----BEGIN PRIVATE KEY-----", "")
    .replace("-----END PRIVATE KEY-----", "")
    .replaceAll("\n", "").replaceAll("\r", "").replaceAll(" ", "").replaceAll("\t", "");
  const binary = atob(body);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function createGoogleAccessToken(serviceAccount: FirebaseServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64Url(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: serviceAccount.token_uri || "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const unsigned = `${header}.${claims}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToBytes(serviceAccount.private_key).buffer as ArrayBuffer,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned),
  );
  const assertion = `${unsigned}.${base64Url(new Uint8Array(signature))}`;
  const response = await fetch(serviceAccount.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!response.ok) throw new Error("Google authorization failed");
  const data = await response.json() as { access_token?: string };
  if (!data.access_token) throw new Error("Google did not return an access token");
  return data.access_token;
}

async function handleTest(request: Request, env: Env): Promise<Response> {
  const authorization = request.headers.get("authorization") || "";
  if (!authorization.startsWith("Bearer ")) return json({ error: "Authentication required" }, 401);

  const userResponse = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      authorization,
    },
  });
  if (!userResponse.ok) return json({ error: "Invalid session" }, 401);
  const user = await userResponse.json() as { id?: string };
  if (!user.id) return json({ error: "Invalid session" }, 401);

  let language: Language = "ru";
  try {
    const body = await request.json() as { language?: unknown };
    if (body.language === "en") language = "en";
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const tokenResponse = await fetch(
    `${env.SUPABASE_URL}/rest/v1/push_device_tokens?select=token&user_id=eq.${encodeURIComponent(user.id)}`,
    {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      },
    },
  );
  if (!tokenResponse.ok) return json({ error: "Could not load this user's devices" }, 502);
  const rows = await tokenResponse.json() as Array<{ token?: string }>;
  const tokens = [...new Set(rows.map((row) => row.token).filter((token): token is string => Boolean(token)))];
  if (tokens.length === 0) {
    return json({ error: "No registered device for this account. Enable Push on the phone first." }, 404);
  }

  const serviceAccount = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON) as FirebaseServiceAccount;
  if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
    return json({ error: "Firebase service account is incomplete" }, 500);
  }

  const accessToken = await createGoogleAccessToken(serviceAccount);
  const message = language === "en"
    ? {
        title: "Hello! 🦊",
        body: "Wishing you a wonderful day, a happy smile, and exciting new discoveries! Keep learning and shining!",
      }
    : {
        title: "Привет! 🦊",
        body: "Желаем тебе чудесного дня, отличного настроения и новых интересных открытий! Учись, играй и улыбайся!",
      };

  let sent = 0;
  let failed = 0;
  for (const token of tokens) {
    const response = await fetch(
      `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(serviceAccount.project_id)}/messages:send`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${accessToken}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          message: {
            token,
            notification: message,
            android: { priority: "high" },
          },
        }),
      },
    );
    if (response.ok) sent += 1;
    else failed += 1;
  }

  return json({ ok: sent > 0, sent, failed, target: "authenticated_user_only" }, sent > 0 ? 200 : 502);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "GET" && new URL(request.url).pathname === "/health") {
      return json({ ok: true, service: "umnilisenok-push", mode: "manual-self-test-only" });
    }
    if (request.method !== "POST" || new URL(request.url).pathname !== "/test") {
      return json({ error: "Not found" }, 404);
    }

    try {
      return await handleTest(request, env);
    } catch {
      return json({ error: "Push test failed. Check Worker secrets and service logs." }, 500);
    }
  },
};
