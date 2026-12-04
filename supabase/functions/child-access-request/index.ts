import webpush from "npm:web-push@3.6.7";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const sections: Record<string, { ru: string; en: string }> = {
  math: { ru: "Математика", en: "Math" },
  reading: { ru: "Чтение", en: "Reading" },
  tales: { ru: "Сказки", en: "Stories" },
  english: { ru: "Английский", en: "English" },
  world: { ru: "Мир вокруг", en: "World around us" },
  creativity: { ru: "Творчество", en: "Creativity" },
  home: { ru: "Виртуальный дом", en: "Virtual home" },
  intellect: { ru: "Логика и задания", en: "Logic and puzzles" },
  games: { ru: "Игры", en: "Games" },
  voice: { ru: "Занятие с учителем", en: "Teacher lesson" },
};
const reply = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: {
        headers: { Authorization: req.headers.get("Authorization") || "" },
      },
    });
    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();
    if (authError || !user) return reply({ error: "unauthorized" }, 401);
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object")
      return reply({ error: "invalid_request" }, 400);
    if (
      body.action === "list" ||
      body.action === "dismiss" ||
      body.action === "language"
    ) {
      const { data: profile, error: profileError } = await admin
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (profile?.role !== "parent")
        return reply({ error: "parent_required" }, 403);
      if (body.action === "language") {
        if (!["ru", "en"].includes(body.language))
          return reply({ error: "invalid_language" }, 400);
        const { error } = await admin
          .from("access_request_preferences")
          .upsert({ user_id: user.id, language: body.language });
        if (error) throw error;
        return reply({ ok: true });
      }
      const { data: links, error: linkError } = await admin
        .from("parent_child_links")
        .select("child_id")
        .eq("parent_id", user.id);
      if (linkError) throw linkError;
      const childIds = (links || []).map(
        (link: { child_id: string }) => link.child_id,
      );
      if (!childIds.length)
        return body.action === "list"
          ? reply({ requests: [] })
          : reply({ error: "not_found" }, 404);
      if (body.action === "dismiss") {
        if (typeof body.id !== "string")
          return reply({ error: "invalid_id" }, 400);
        const { data, error } = await admin
          .from("child_access_requests")
          .update({ status: "dismissed" })
          .eq("id", body.id)
          .eq("parent_id", user.id)
          .in("child_id", childIds)
          .select("id");
        if (error) throw error;
        return data?.length
          ? reply({ ok: true })
          : reply({ error: "not_found" }, 404);
      }
      const { data: requests, error } = await admin
        .from("child_access_requests")
        .select("id,child_id,section,last_requested_at")
        .eq("parent_id", user.id)
        .eq("status", "pending")
        .in("child_id", childIds)
        .order("last_requested_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      const { data: children, error: childError } = await admin
        .from("profiles")
        .select("id,first_name")
        .in("id", childIds);
      if (childError) throw childError;
      return reply({
        requests: (requests || []).map(
          (row: {
            id: string;
            child_id: string;
            section: string;
            last_requested_at: string;
          }) => ({
            ...row,
            child_name:
              children?.find(
                (child: { id: string; first_name: string | null }) =>
                  child.id === row.child_id,
              )?.first_name || null,
          }),
        ),
      });
    }
    if (
      body.action !== "request" ||
      typeof body.childId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        body.childId,
      ) ||
      typeof body.section !== "string" ||
      !Object.hasOwn(sections, body.section)
    )
      return reply({ error: "invalid_request" }, 400);
    const { data: result, error } = await admin.rpc(
      "create_child_access_requests",
      { p_actor: user.id, p_child: body.childId, p_section: body.section },
    );
    if (error) {
      if (error.message?.includes("Not authorized"))
        return reply({ error: "forbidden" }, 403);
      throw error;
    }
    // The request is durable before any optional push. Retries never create another notification.
    if (result.status !== "saved")
      return reply({ status: result.status, push_sent: 0 });
    let sent = 0;
    try {
      const { data: requests, error: reqError } = await admin
        .from("child_access_requests")
        .select("id,parent_id")
        .in("id", result.ids);
      if (reqError) throw reqError;
      const parents = (requests || []).map(
        (row: { parent_id: string }) => row.parent_id,
      );
      const [
        { data: subs, error: subError },
        { data: prefs, error: prefError },
        { data: child, error: childError },
      ] = await Promise.all([
        admin
          .from("push_subscriptions")
          .select("endpoint,p256dh,auth,user_id")
          .in("user_id", parents),
        admin
          .from("access_request_preferences")
          .select("user_id,language")
          .in("user_id", parents),
        admin
          .from("profiles")
          .select("first_name")
          .eq("id", body.childId)
          .maybeSingle(),
      ]);
      if (subError || prefError || childError)
        throw subError || prefError || childError;
      const privateKey = Deno.env.get("VAPID_PRIVATE_KEY");
      if (privateKey && subs?.length) {
        webpush.setVapidDetails(
          Deno.env.get("VAPID_SUBJECT") || "mailto:support@umnilisenok.app",
          Deno.env.get("VAPID_PUBLIC_KEY") ||
            "BCp-2vIxJ4Rbjk0Zk-1cPN6OCw5O1XFPKmrkVbA7X6nm5lk1Dum59dpnQUt1d6MUPFB0YuN4WvkJuBfTaNIx5Q8",
          privateKey,
        );
        await Promise.all(
          subs.map(
            async (sub: {
              user_id: string;
              endpoint: string;
              p256dh: string;
              auth: string;
            }) => {
              const en =
                prefs?.find(
                  (pref: { user_id: string; language: string }) =>
                    pref.user_id === sub.user_id,
                )?.language === "en";
              const name =
                child?.first_name?.slice(0, 80) ||
                (en ? "Your child" : "Ребёнок");
              const section = sections[body.section][en ? "en" : "ru"];
              const payload = JSON.stringify({
                title: en
                  ? "A request from your child"
                  : "Ребёнок просит открыть занятия",
                body: en
                  ? `${name} wants to try: ${section}. Review full access in your parent dashboard.`
                  : `${name} хочет попробовать: ${section}. Посмотрите условия полного доступа в кабинете родителя.`,
                tag: `access-request-${body.childId}`,
                url: "/parent",
              });
              try {
                await webpush.sendNotification(
                  {
                    endpoint: sub.endpoint,
                    keys: { p256dh: sub.p256dh, auth: sub.auth },
                  },
                  payload,
                  { TTL: 3600 },
                );
                sent++;
              } catch {
                console.warn("Access request push delivery failed");
              }
            },
          ),
        );
      }
    } catch {
      console.warn("Access request saved; optional push unavailable");
    }
    return reply({ status: "saved", push_sent: sent });
  } catch {
    return reply({ error: "request_unavailable" }, 503);
  }
});
