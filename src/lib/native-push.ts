import { Capacitor } from "@capacitor/core";
import { PushNotifications } from "@capacitor/push-notifications";
import { supabase } from "@/integrations/supabase/client";

let activeUserId: string | null = null;
let listenersReady: Promise<void> | null = null;

export type NativePushResult =
  | { ok: true }
  | { ok: false; reason: "not-native" | "permission" | "registration" | "save" };

const ensureListeners = () => {
  if (listenersReady) return listenersReady;
  listenersReady = (async () => {
    await PushNotifications.addListener("registration", async ({ value }) => {
      const userId = activeUserId;
      if (!userId || !value) return;
      const { error } = await (supabase.from("push_device_tokens") as any).upsert(
        { user_id: userId, token: value, platform: Capacitor.getPlatform(), updated_at: new Date().toISOString() },
        { onConflict: "token" },
      );
      if (error) console.warn("Native push token save failed:", error.message);
    });
    await PushNotifications.addListener("registrationError", (error) => {
      console.warn("Native push registration failed:", error);
    });
  })();
  return listenersReady;
};

export const registerNativePushForUser = async (userId: string): Promise<NativePushResult> => {
  if (!Capacitor.isNativePlatform()) return { ok: false, reason: "not-native" };
  if (!userId) return { ok: false, reason: "registration" };

  try {
    let permission = await PushNotifications.checkPermissions();
    if (permission.receive === "prompt" || permission.receive === "prompt-with-rationale") {
      permission = await PushNotifications.requestPermissions();
    }
    if (permission.receive !== "granted") return { ok: false, reason: "permission" };

    activeUserId = userId;
    await ensureListeners();
    await PushNotifications.register();
    return { ok: true };
  } catch (error) {
    console.warn("Native push setup failed:", error);
    return { ok: false, reason: "registration" };
  }
};

export const clearNativePushUser = async (userId: string) => {
  if (!userId) return;
  activeUserId = null;
  const { error } = await (supabase.from("push_device_tokens") as any).delete().eq("user_id", userId);
  if (error) console.warn("Native push token cleanup failed:", error.message);
};
