interface PushRequest {
  project_id?: string;
  tokens?: string[];
  notification?: { title?: string; body?: string };
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
});
export default {
  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (request.method === "GET" && path === "/health") {
      return json({ ok: true, service: "umnilisenok-push", mode: "lovable-proxy" });
    }
    if (request.method !== "POST" || path !== "/send") return json({ error: "Not found" }, 404);
    const auth = request.headers.get("authorization") || "";
    if (!auth.startsWith("Bearer ")) return json({ error: "Firebase access token required" }, 401);
    const accessToken = auth.slice(7);
    // Confirm the short-lived token is a Google OAuth token with the FCM messaging scope.
    const verify = await fetch("https://oauth2.googleapis.com/tokeninfo?access_token=" + encodeURIComponent(accessToken));
    if (!verify.ok) return json({ error: "Invalid Google access token" }, 401);
    const tokenInfo = await verify.json() as { scope?: string; expires_in?: string };
    if (!tokenInfo.scope?.split(" ").includes("https://www.googleapis.com/auth/firebase.messaging") ||
        Number(tokenInfo.expires_in ?? 0) <= 0) return json({ error: "Token lacks FCM scope or is expired" }, 403);
    const body = await request.json().catch(() => null) as PushRequest | null;
    if (!body || typeof body.project_id !== "string" || !Array.isArray(body.tokens) ||
        body.tokens.length < 1 || body.tokens.length > 20 ||
        body.tokens.some((t) => typeof t !== "string" || t.length < 20 || t.length > 4096) ||
        typeof body.notification?.title !== "string" || typeof body.notification?.body !== "string") {
      return json({ error: "Invalid push payload" }, 400);
    }
    let sent = 0, failed = 0;
    for (const token of [...new Set(body.tokens)]) {
      const result = await fetch("https://fcm.googleapis.com/v1/projects/" + encodeURIComponent(body.project_id) + "/messages:send", {
        method: "POST",
        headers: { authorization: "Bearer " + accessToken, "content-type": "application/json" },
        body: JSON.stringify({ message: { token, notification: body.notification, android: { priority: "HIGH" } } }),
      });
      if (result.ok) sent++; else failed++;
    }
    return json({ ok: sent > 0, sent, failed, target: "lovable_authenticated_user_devices" }, sent > 0 ? 200 : 502);
  },
};
