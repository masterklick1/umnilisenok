import { Capacitor } from "@capacitor/core";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/contexts/LanguageContext";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useParentalControl } from "@/hooks/useParentalControl";
import { useAuth } from "@/contexts/AuthContext";
import { CreateChildForm } from "@/components/parental/CreateChildForm";
import { ChildCard } from "@/components/parental/ChildCard";
import { ActivityMirror } from "@/components/parental/ActivityMirror";
import { AIRecommendations } from "@/components/parental/AIRecommendations";
import { GamesList } from "@/components/parental/GamesList";
import { SafetyPanel } from "@/components/parental/SafetyPanel";
import { InvitePanel } from "@/components/parental/InvitePanel";
import { SelectedChildBar } from "@/components/parental/SelectedChildBar";
import { FeedbackDialog } from "@/components/parental/FeedbackDialog";
import { PaymentAccessStatus } from "@/components/parental/PaymentAccessStatus";
import { MembershipAccessStatus } from '@/components/parental/MembershipAccessStatus';
import {
  ArrowLeft,
  Users,
  Eye,
  Brain,
  Gamepad2,
  LogOut,
  Shield,
  Link2,
  Bell,
  BellOff,
  RefreshCw,
  CheckCircle2,
  XCircle,
  House,
  Lock,
} from "lucide-react";
import { ChildRoomViewer } from "@/components/parental/ChildRoomViewer";
import { MonitoringPanel } from "@/components/parental/MonitoringPanel";
import { ToysLessonReport } from "@/components/parental/ToysLessonReport";
import { ReadingProgressCard } from "@/components/parental/ReadingProgressCard";
import { LearningProgressCard } from "@/components/parental/LearningProgressCard";
import { AttendancePanel } from "@/components/parental/AttendancePanel";
import { CalendarDays, Sprout } from "lucide-react";
import { GardenPanel } from "@/components/parental/GardenPanel";
import { GiftSender } from "@/components/parental/GiftSender";
import {
  MonitoringNotificationSettings,
  loadMonitoringPrefs,
  shouldNotify,
  type MonitoringNotifPrefs,
} from "@/components/parental/MonitoringNotificationSettings";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import {
  isPushSupported,
  getPushPermission,
  subscribeToPush,
  subscribeToPushDetailed,
  ensureServiceWorker,
  getPushStatus,
  unsubscribeFromPush,
  type PushStatus,
} from "@/lib/push";
import {
  hasParentPin,
  isParentPinUnlocked,
  purgeLegacyPin,
  unlockParentPin,
  verifyParentPin,
} from "@/lib/parent-pin";
import { Input } from "@/components/ui/input";

export default function ParentDashboard() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { signOut, user } = useAuth();
  const {
    children,
    loading,
    selectedChild,
    setSelectedChild,
    createChildAccount,
    deleteChildAccount,
    childActivities,
    childAnalysis,
    analyzeChild,
    analyzingChild,
    gameSessions,
    createGameSession,
  } = useParentalControl();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [activeTab, setActiveTab] = useState("children");
  const { toast } = useToast();
  const [pushPerm, setPushPerm] = useState<NotificationPermission | "unsupported">(
    isPushSupported() ? getPushPermission() : "unsupported",
  );
  const [pushStatus, setPushStatus] = useState<PushStatus | null>(null);
  const [notifPrefs, setNotifPrefs] = useState<MonitoringNotifPrefs>(loadMonitoringPrefs());
  const [pinUnlocked, setPinUnlocked] = useState(() => isParentPinUnlocked());
  const [pinRequired, setPinRequired] = useState<boolean | null>(null);
  const [pinChecking, setPinChecking] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);

  useEffect(() => {
    purgeLegacyPin();
    let active = true;
    hasParentPin().then((has) => {
      if (active) setPinRequired(has);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handler = (e: Event) => setNotifPrefs((e as CustomEvent).detail);
    window.addEventListener("monitoring-prefs-changed", handler);
    return () => window.removeEventListener("monitoring-prefs-changed", handler);
  }, []);

  const refreshPushStatus = async () => {
    if (!user?.id) return;
    const s = await getPushStatus(user.id);
    setPushStatus(s);
    setPushPerm(s.permission);
  };

  useEffect(() => {
    if (!user?.id || !isPushSupported()) return;
    (async () => {
      await ensureServiceWorker();
      if (Notification.permission === "granted") {
        await subscribeToPush(user.id).catch(() => {});
      }
      await refreshPushStatus();
    })();
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id || !isPushSupported()) return;

    const tick = async () => {
      if (Notification.permission === "granted") {
        await subscribeToPush(user.id).catch(() => {});
      }
      await refreshPushStatus();
    };

    const interval = window.setInterval(tick, 5 * 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [user?.id]);

  const enablePush = async () => {
    if (!user?.id) return;
    const result = await subscribeToPushDetailed(user.id);
    await refreshPushStatus();
    const failureMessages = {
      unsupported: t("Этот браузер не поддерживает push-уведомления. Откройте сайт в Chrome или Safari.", "This browser doesn’t support push notifications. Open the site in Chrome or Safari."),
      blocked: t("Уведомления заблокированы. Разрешите их в настройках браузера для этого сайта.", "Notifications are blocked. Allow notifications for this site in your browser settings."),
      "service-worker": t("Не удалось запустить службу уведомлений. Обновите страницу и попробуйте снова.", "We couldn’t start the notification service. Refresh the page and try again."),
      subscription: t("Разрешение получено, но браузер не создал подписку. Обновите страницу и попробуйте снова.", "The browser allowed notifications but couldn’t subscribe. Refresh the page and try again."),
      save: t("Разрешение получено, но подписка не сохранилась. Проверьте интернет и попробуйте снова.", "The subscription couldn’t be saved. Check your internet connection and try again."),
    } as const;
    let description = t("Вы будете получать оповещения о геозоне даже вне приложения.", "You’ll receive safe zone alerts even when the app is closed.");
    if (result.ok === false) description = failureMessages[result.reason];
    toast({
      title: result.ok ? t("Уведомления включены", "Notifications enabled") : t("Не удалось включить уведомления", "Couldn’t enable notifications"),
      description,
      variant: result.ok ? "default" : "destructive",
    });
  };

  const disablePush = async () => {
    await unsubscribeFromPush();
    await refreshPushStatus();
    toast({ title: t("Уведомления отключены на этом устройстве", "Notifications are off on this device") });
  };

  const resyncPush = async () => {
    if (!user?.id) return;
    const ok = await subscribeToPush(user.id);
    await refreshPushStatus();
    toast({
      title: ok ? t("Подписка обновлена", "Subscription updated") : t("Не удалось обновить подписку", "Couldn’t update the subscription"),
      variant: ok ? "default" : "destructive",
    });
  };

  // Realtime подписки
  useEffect(() => {
    const childIds = children.map((c) => c.child_id);
    if (childIds.length === 0) return;

    const channel = supabase
      .channel("parent-sos")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "sos_alerts" },
        (payload) => {
          const a = payload.new as { child_id: string };
          if (!childIds.includes(a.child_id)) return;
          const child = children.find((c) => c.child_id === a.child_id);
          toast({
            title: "🚨 SOS!",
            description: t(`${child?.first_name || "Ребёнок"} нажал кнопку помощи`, `${child?.first_name || "Your child"} pressed the help button`),
            variant: "destructive",
            duration: 60000,
            action: (
              <ToastAction altText={t("Открыть", "Open")} onClick={() => setSelectedChild(a.child_id)}>
                {t("Открыть", "Open")}
              </ToastAction>
            ),
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "geofence_events" },
        (payload) => {
          const ev = payload.new as {
            child_id: string;
            event_type: string;
            distance_m: number | null;
            place_name?: string | null;
            status_hint?: string | null;
          };
          if (!childIds.includes(ev.child_id)) return;
          const child = children.find((c) => c.child_id === ev.child_id);
          const name = child?.first_name || t("Ребёнок", "Child");
          const isExit = ev.event_type === "exit";
          const isGoingHome = ev.status_hint === "going_home";
          let title: string;
          if (!isExit) {
            title = ev.place_name ? t(`✅ ${name} в ${ev.place_name}`, `✅ ${name} is at ${ev.place_name}`) : t(`✅ ${name} в зоне`, `✅ ${name} is in the safe zone`);
          } else if (isGoingHome) {
            title = t(`🏠 ${name} идёт домой`, `🏠 ${name} is heading home`);
          } else {
            title = ev.place_name ? t(`⚠️ ${name} вышел из «${ev.place_name}»`, `⚠️ ${name} left ${ev.place_name}`) : t(`⚠️ ${name} вышел из зоны`, `⚠️ ${name} left the safe zone`);
          }
          toast({
            title,
            description: ev.distance_m ? t(`${Math.round(ev.distance_m)} м от центра`, `${Math.round(ev.distance_m)} m from the center`) : undefined,
            variant: isExit ? "destructive" : "default",
            duration: 30000,
            action: (
              <ToastAction altText={t("Открыть", "Open")} onClick={() => setSelectedChild(ev.child_id)}>
                {t("Открыть", "Open")}
              </ToastAction>
            ),
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "monitoring_requests" },
        (payload) => {
          const r = payload.new as {
            child_id: string;
            parent_id: string;
            request_type: string;
            status: string;
          };
          if (!childIds.includes(r.child_id)) return;
          if (r.status !== "fulfilled" && r.status !== "failed") return;

          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("monitoring-request-updated", { detail: r }));
          }

          if (!shouldNotify(notifPrefs, r.request_type, r.status)) return;
          const child = children.find((c) => c.child_id === r.child_id);
          const typeLabel =
            r.request_type === "photo" ? t("фото", "photo") : r.request_type === "audio" ? t("звук", "audio") : t("локацию", "location");
          const ok = r.status === "fulfilled";
          toast({
            title: ok ? t(`✅ Получен ответ: ${typeLabel}`, `✅ Received: ${typeLabel}`) : t(`❌ Ошибка запроса: ${typeLabel}`, `❌ Request failed: ${typeLabel}`),
            description: t(`${child?.first_name || "Ребёнок"}${ok ? " прислал данные" : " не смог выполнить запрос"}`, `${child?.first_name || "Your child"}${ok ? " sent a response" : " couldn’t complete the request"}`),
            variant: ok ? "default" : "destructive",
            duration: 20000,
            action: (
              <ToastAction altText={t("Открыть", "Open")} onClick={() => setSelectedChild(r.child_id)}>
                {t("Открыть", "Open")}
              </ToastAction>
            ),
          });
        },
      )
      .subscribe();

    return () => {
      void channel.unsubscribe();
    };
  }, [children, setSelectedChild, toast, notifPrefs, t]);

  // Таймаут ответов
  useEffect(() => {
    const childIds = children.map((c) => c.child_id);
    if (childIds.length === 0) return;
    if (!notifPrefs.timeoutMinutes || notifPrefs.timeoutMinutes <= 0) return;

    const notified = new Set<string>();

    const check = async () => {
      const thresholdMs = notifPrefs.timeoutMinutes * 60 * 1000;
      const cutoff = new Date(Date.now() - thresholdMs).toISOString();
      const { data } = await supabase
        .from("monitoring_requests")
        .select("id, child_id, request_type, status, created_at")
        .in("child_id", childIds)
        .eq("status", "pending")
        .lt("created_at", cutoff);

      (data || []).forEach((r: any) => {
        if (notified.has(r.id)) return;
        if (!shouldNotify(notifPrefs, r.request_type, "failed")) return;
        notified.add(r.id);
        const child = children.find((c) => c.child_id === r.child_id);
        const typeLabel =
          r.request_type === "photo" ? t("фото", "photo") : r.request_type === "audio" ? t("звук", "audio") : t("локацию", "location");
        toast({
          title: t(`⏱ Нет ответа: ${typeLabel}`, `⏱ No response: ${typeLabel}`),
          description: t(`${child?.first_name || "Ребёнок"} не ответил за ${notifPrefs.timeoutMinutes} мин`, `${child?.first_name || "Your child"} didn’t respond within ${notifPrefs.timeoutMinutes} min`),
          variant: "destructive",
          duration: 30000,
          action: (
            <ToastAction altText={t("Открыть", "Open")} onClick={() => setSelectedChild(r.child_id)}>
              {t("Открыть", "Open")}
            </ToastAction>
          ),
        });
      });
    };

    check();
    const interval = window.setInterval(check, 30 * 1000);
    return () => window.clearInterval(interval);
  }, [children, notifPrefs, setSelectedChild, toast, t]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  const handleStartChildSession = (childId: string, childName: string) => {
    sessionStorage.setItem("activeChildId", childId);
    sessionStorage.setItem("activeChildName", childName);
    navigate("/");
  };

  const openChildTab = (childId: string, tab: "safety" | "mirror") => {
    setSelectedChild(childId);
    setActiveTab(tab);
  };

  useEffect(() => {
    if (selectedChild || children.length === 0) return;
    const playingNow = children.find(
      (c) =>
        c.connected_via_invite &&
        c.last_activity_at &&
        Date.now() - new Date(c.last_activity_at).getTime() < 5 * 60 * 1000,
    );
    if (playingNow) {
      setSelectedChild(playingNow.child_id);
    }
  }, [children, selectedChild, setSelectedChild]);

  const submitParentPin = async () => {
    if (!user) return;
    setPinChecking(true);
    const ok = await verifyParentPin(user.id, pinInput);
    setPinChecking(false);
    if (ok) {
      unlockParentPin();
      setPinUnlocked(true);
      setPinError(false);
      setPinInput("");
      return;
    }
    setPinError(true);
  };

  if (loading || pinRequired === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-primary/5 to-accent/5">
        <div className="text-4xl animate-bounce">👨‍👩‍👧‍👦</div>
      </div>
    );
  }

  if (pinRequired && !pinUnlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-primary/5 to-accent/5 p-4">
        <Card className="w-full max-w-sm">
          <CardContent className="pt-6 space-y-4">
            <div className="text-center">
              <Lock className="w-10 h-10 mx-auto mb-2 text-primary" />
              <h2 className="text-xl font-bold">{t("Родительский PIN", "Parent PIN")}</h2>
              <p className="text-sm text-muted-foreground">{t("Введи 4-значный PIN для доступа", "Enter your 4-digit PIN")}</p>
            </div>
            <Input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="••••"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value.replace(/\D/g, "").slice(0, 4));
                setPinError(false);
              }}
              onKeyDown={(e) => e.key === "Enter" && pinInput.length === 4 && submitParentPin()}
              className="text-center text-2xl tracking-widest"
            />
            {pinError && <p className="text-sm text-destructive text-center">{t("Неверный PIN", "Incorrect PIN")}</p>}
            <Button
              className="w-full"
              disabled={pinInput.length !== 4 || pinChecking}
              onClick={submitParentPin}
            >
              {pinChecking ? t("Проверяем…", "Checking…") : t("Войти", "Sign in")}
            </Button>
            <Button variant="ghost" className="w-full" onClick={() => navigate("/")}>
              {t("Назад", "Back")}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const selectedChildData = children.find((c) => c.child_id === selectedChild);
  const ownPhoneChildren = children.filter((c) => c.connected_via_invite);
  const thisDeviceChildren = children.filter((c) => !c.connected_via_invite);

  const renderChildCards = (list: typeof children) =>
    list.map((child) => (
      <ChildCard
        key={child.child_id}
        child={child}
        isSelected={selectedChild === child.child_id}
        onSelect={() => setSelectedChild(child.child_id)}
        onStartSession={() => handleStartChildSession(child.child_id, child.first_name || "Ребёнок")}
        onOpenSafety={() => openChildTab(child.child_id, "safety")}
        onOpenMirror={() => openChildTab(child.child_id, "mirror")}
        onDeleteChild={() => deleteChildAccount(child.child_id)}
      />
    ));

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/5 p-4">
      <div className="container mx-auto max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => navigate("/auth")}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-2xl font-bold text-foreground">{t("Родительский кабинет", "Parent dashboard")}</h1>
          </div>
          <div className="flex items-center gap-1">
            {(pushPerm === "default" ||
              (pushPerm === "granted" &&
                (!pushStatus?.subscribed || !pushStatus.matchesCurrentUser))) && (
              <Button variant="outline" size="sm" onClick={enablePush} className="gap-1">
                <Bell className="w-4 h-4" />
                <span className="hidden sm:inline">
                  {pushPerm === "granted" ? t("Подключить уведомления", "Set up notifications") : t("Включить уведомления", "Enable notifications")}
                </span>
              </Button>
            )}
            {pushPerm === "granted" &&
              pushStatus?.subscribed &&
              pushStatus.matchesCurrentUser && (
              <Button variant="ghost" size="sm" disabled className="gap-1 text-muted-foreground">
                <Bell className="w-4 h-4 text-primary" />
                <span className="hidden sm:inline">{t("Уведомления вкл.", "Notifications on")}</span>
              </Button>
            )}
            {pushPerm === "denied" && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <BellOff className="w-4 h-4" />
                <span className="hidden sm:inline">{t("Заблокировано в браузере", "Blocked by browser")}</span>
              </span>
            )}
            <FeedbackDialog />
            <Button variant="ghost" onClick={handleSignOut}>
              <LogOut className="w-5 h-5 mr-2" />
              {t("Выйти", "Sign out")}
            </Button>
          </div>
        </div>

        <div className="mb-6 flex justify-start"><LanguageSwitcher /></div>

        <PaymentAccessStatus />
        <MembershipAccessStatus />

        {/* Push subscription status card */}
        {pushPerm !== "unsupported" && (
          <Card className="mb-6">
            <CardContent className="py-3 px-4 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3 min-w-0">
                {pushStatus?.subscribed && pushStatus?.matchesCurrentUser ? (
                  <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 text-muted-foreground shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-sm font-medium">
                    {pushStatus?.subscribed && pushStatus?.matchesCurrentUser
                      ? t("Подписка активна на этом устройстве", "Notifications are active on this device")
                      : pushStatus?.subscribed
                      ? t("Подписка есть, но привязана к другому аккаунту", "This device is subscribed under a different account")
                      : pushPerm === "denied"
                      ? t("Уведомления заблокированы в браузере", "Notifications are blocked in this browser")
                      : t("Не подписаны", "Not subscribed")}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {pushStatus?.lastSyncedAt
                      ? t(`Синхронизировано: ${new Date(pushStatus.lastSyncedAt).toLocaleString("ru-RU")}`, `Synced: ${new Date(pushStatus.lastSyncedAt).toLocaleString("en-US")}`)
                      : t("Нет данных о синхронизации", "No sync information")}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" onClick={refreshPushStatus} className="gap-1">
                  <RefreshCw className="w-4 h-4" />
                  <span className="hidden sm:inline">{t("Обновить", "Refresh")}</span>
                </Button>
                {pushStatus?.subscribed ? (
                  <>
                    <Button size="sm" variant="outline" onClick={resyncPush}>
                      {t("Пересинхронизировать", "Sync again")}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={disablePush} className="text-destructive">
                      {t("Отписаться", "Unsubscribe")}
                    </Button>
                  </>
                ) : (
                  pushPerm !== "denied" && (
                    <Button size="sm" onClick={enablePush} className="gap-1">
                      <Bell className="w-4 h-4" /> {t("Подписаться", "Subscribe")}
                    </Button>
                  )
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {selectedChildData && (
          <SelectedChildBar
            childName={selectedChildData.first_name || t("Ребёнок", "Child")}
            connectedViaInvite={selectedChildData.connected_via_invite}
            lastActivityAt={selectedChildData.last_activity_at}
            onOpenSafety={() => setActiveTab("safety")}
            onOpenMirror={() => setActiveTab("mirror")}
            onClear={() => setSelectedChild(null)}
          />
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="flex w-full h-auto overflow-x-auto p-1 gap-1 justify-start no-scrollbar">
            <TabsTrigger value="children" className="flex-shrink-0 flex-col gap-0.5 py-2 px-2.5 min-w-[3.5rem]">
              <Users className="w-4 h-4" />
              <span className="text-[10px] leading-tight">{t("Дети", "Children")}</span>
            </TabsTrigger>
            <TabsTrigger value="invite" className="flex-shrink-0 flex-col gap-0.5 py-2 px-2.5 min-w-[3.5rem]">
              <Link2 className="w-4 h-4" />
              <span className="text-[10px] leading-tight">{t("Код", "Linking code")}</span>
            </TabsTrigger>
            <TabsTrigger value="safety" className="flex-shrink-0 flex-col gap-0.5 py-2 px-2.5 min-w-[3.5rem]" disabled={!selectedChild}>
              <Shield className="w-4 h-4" />
              <span className="text-[10px] leading-tight">{t("Защита", "Safety")}</span>
            </TabsTrigger>
            <TabsTrigger value="mirror" className="flex-shrink-0 flex-col gap-0.5 py-2 px-2.5 min-w-[3.5rem]" disabled={!selectedChild}>
              <Eye className="w-4 h-4" />
              <span className="text-[10px] leading-tight">{t("Зеркало", "Monitor")}</span>
            </TabsTrigger>
            <TabsTrigger value="room" className="flex-shrink-0 flex-col gap-0.5 py-2 px-2.5 min-w-[3.5rem]" disabled={!selectedChild}>
              <House className="w-4 h-4" />
              <span className="text-[10px] leading-tight">{t("Домик", "Room")}</span>
            </TabsTrigger>
            <TabsTrigger value="garden" className="flex-shrink-0 flex-col gap-0.5 py-2 px-2.5 min-w-[3.5rem]" disabled={!selectedChild}>
              <Sprout className="w-4 h-4" />
              <span className="text-[10px] leading-tight">{t("Садик", "Garden")}</span>
            </TabsTrigger>
            <TabsTrigger value="activity" className="flex-shrink-0 flex-col gap-0.5 py-2 px-2.5 min-w-[3.5rem]" disabled={!selectedChild}>
              <CalendarDays className="w-4 h-4" />
              <span className="text-[10px] leading-tight">{t("Активность", "Activity")}</span>
            </TabsTrigger>
            <TabsTrigger value="analysis" className="flex-shrink-0 flex-col gap-0.5 py-2 px-2.5 min-w-[3.5rem]" disabled={!selectedChild}>
              <Brain className="w-4 h-4" />
              <span className="text-[10px] leading-tight">{t("ИИ", "AI")}</span>
            </TabsTrigger>
            <TabsTrigger value="games" className="flex-shrink-0 flex-col gap-0.5 py-2 px-2.5 min-w-[3.5rem]">
              <Gamepad2 className="w-4 h-4" />
              <span className="text-[10px] leading-tight">{t("Игры", "Games")}</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="invite">
            <InvitePanel />
          </TabsContent>

          {/* Children Tab */}
          <TabsContent value="children" className="space-y-6">
            {children.length === 0 ? (
              <>
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold">{t("Аккаунты детей", "Child accounts")}</h2>
                  <Button onClick={() => setShowCreateForm(!showCreateForm)}>
                    {showCreateForm ? t("Отмена", "Cancel") : t("Добавить ребёнка", "Add a child")}
                  </Button>
                </div>
                {showCreateForm && (
                  <CreateChildForm
                    onSubmit={async (name, avatar) => {
                      await createChildAccount(name, avatar);
                      setShowCreateForm(false);
                    }}
                  />
                )}
                <Card>
                  <CardContent className="py-8 text-center">
                    <div className="text-5xl mb-4">👶</div>
                    <p className="text-muted-foreground">
                      {t("Добавьте аккаунт ребёнка или привяжите телефон через вкладку «Код»", "Add a child account or link a phone from the Linking code tab")}
                    </p>
                  </CardContent>
                </Card>
              </>
            ) : (
              <>
                {ownPhoneChildren.length > 0 && (
                  <section className="space-y-4">
                    <Card className="border-green-200 bg-green-50/50">
                      <CardContent className="py-4 px-4">
                        <p className="text-sm font-medium">{t("📱 На своём телефоне", "📱 On their own phone")}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {t("Ребёнок играет на своём устройстве. Следите через «Зеркало» и «Защита» — карта и активность обновляются с его телефона.", "Your child plays on their own device. See their location and activity in Monitor and Safety.")}
                        </p>
                      </CardContent>
                    </Card>
                    <h2 className="text-lg font-semibold">{t("Дети на своём телефоне", "Children on their own phones")}</h2>
                    <div className="grid gap-4 md:grid-cols-2">{renderChildCards(ownPhoneChildren)}</div>
                  </section>
                )}

                <section className="space-y-4">
                  <Card className="border-primary/20 bg-primary/5">
                    <CardContent className="py-4 px-4">
                      <p className="text-sm font-medium">{t("💻 На этом устройстве", "💻 On this device")}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {t("Вы остаётесь залогинены как родитель. «Играть здесь» — ребёнок занимается на вашем телефоне, вы возвращаетесь в кабинет одной кнопкой.", "You stay signed in as a parent. Select “Play here” to let your child use this device and return to the dashboard when they finish.")}
                      </p>
                    </CardContent>
                  </Card>

                  <div className="flex justify-between items-center">
                    <h2 className="text-lg font-semibold">{t("Дети на этом телефоне", "Children on this phone")}</h2>
                    <Button onClick={() => setShowCreateForm(!showCreateForm)}>
                      {showCreateForm ? t("Отмена", "Cancel") : t("Добавить ребёнка", "Add a child")}
                    </Button>
                  </div>

                  {showCreateForm && (
                    <CreateChildForm
                      onSubmit={async (name, avatar) => {
                        await createChildAccount(name, avatar);
                        setShowCreateForm(false);
                      }}
                    />
                  )}

                  {thisDeviceChildren.length === 0 ? (
                    <Card>
                      <CardContent className="py-6 text-center text-sm text-muted-foreground">
                        {t("Нет локальных аккаунтов — нажмите «Добавить ребёнка» или привяжите телефон ребёнка через вкладку «Код».", "Select “Add a child” or link your child’s phone from the Linking code tab.")}
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2">{renderChildCards(thisDeviceChildren)}</div>
                  )}
                </section>
              </>
            )}
          </TabsContent>

          {/* Safety Tab */}
          <TabsContent value="safety" className="space-y-4">
            {selectedChildData ? (
              <>
                {selectedChildData.connected_via_invite && (
                  <Card className="border-green-200 bg-green-50/50">
                    <CardContent className="py-3 px-4 text-sm">
                      <p className="font-medium">📱 {selectedChildData.first_name} {t("на своём телефоне", "on their own phone")}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {t("Карта обновляется автоматически. Поставьте зону «Садик», «Школа» или своё место — получите уведомление, если ребёнок выйдет. Кнопка «Где сейчас?» — мгновенная проверка.", "The map updates automatically. Set a safe zone for preschool, school or another place to get an alert when your child leaves. Use the location button to check now.")}
                      </p>
                    </CardContent>
                  </Card>
                )}
                <SafetyPanel
                  childId={selectedChildData.child_id}
                  childName={selectedChildData.first_name || t("Ребёнок", "Child")}
                />
                <MonitoringPanel
                  childId={selectedChildData.child_id}
                  childName={selectedChildData.first_name || t("Ребёнок", "Child")}
                />
                <MonitoringNotificationSettings />
              </>
            ) : (
              <Card>
                <CardContent className="py-8 text-center">
                  <p className="text-muted-foreground">{t("Выберите ребёнка", "Select a child")}</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Mirror Tab */}
          <TabsContent value="mirror">
            {selectedChildData ? (
              <div className="space-y-4">
                <ToysLessonReport childId={selectedChildData.child_id} activities={childActivities} />
                <ReadingProgressCard childId={selectedChildData.child_id} activities={childActivities} />
                <LearningProgressCard childId={selectedChildData.child_id} />
                <ActivityMirror
                  childName={selectedChildData.first_name || t("Ребёнок", "Child")}
                  activities={childActivities}
                  connectedViaInvite={selectedChildData.connected_via_invite}
                />
              </div>
            ) : (
              <Card>
                <CardContent className="py-8 text-center space-y-2">
                  <p className="text-muted-foreground">
                    {t("Выберите ребёнка на вкладке «Дети»", "Select a child in the Children tab")}
                  </p>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                    {t("Если ребёнок на своём телефоне — выберите карточку с меткой «📱 Свой телефон» и зелёной отметкой «Сейчас играет».", "For a child on their own phone, select their card with the phone icon and green activity indicator.")}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Child Room Tab */}
          <TabsContent value="room">
            {selectedChildData ? (
              <div className="space-y-4">
                <GiftSender childId={selectedChildData.child_id} childName={selectedChildData.first_name || t("Ребёнок", "Child")} />
                <ChildRoomViewer
                  childId={selectedChildData.child_id}
                  childName={selectedChildData.first_name || t("Ребёнок", "Child")}
                />
              </div>
            ) : (
              <Card>
                <CardContent className="py-8 text-center">
                  <p className="text-muted-foreground">{t("Выберите ребёнка на вкладке \"Дети\"", "Select a child in the Children tab")}</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="garden">
            {selectedChildData ? (
              <GardenPanel childId={selectedChildData.child_id} childName={selectedChildData.first_name || t("Ребёнок", "Child")} />
            ) : (
              <p className="text-center text-muted-foreground py-8">{t("Выберите ребёнка на вкладке «Дети»", "Select a child in the Children tab")}</p>
            )}
          </TabsContent>

          {/* AI Analysis Tab */}
          <TabsContent value="activity">
            {selectedChildData ? (
              <AttendancePanel childId={selectedChildData.child_id} childName={selectedChildData.first_name || t("Ребёнок", "Child")} />
            ) : (
              <p className="text-center text-muted-foreground py-8">{t("Выберите ребёнка на вкладке «Дети»", "Select a child in the Children tab")}</p>
            )}
          </TabsContent>

          <TabsContent value="analysis">
            {selectedChildData ? (
              <AIRecommendations
                childName={selectedChildData.first_name || t("Ребёнок", "Child")}
                analysis={childAnalysis}
                onAnalyze={() => analyzeChild(selectedChild!)}
                isAnalyzing={analyzingChild}
              />
            ) : (
              <Card>
                <CardContent className="py-8 text-center">
                  <p className="text-muted-foreground">
                    {t("Выберите ребёнка на вкладке \"Дети\"", "Select a child in the Children tab")}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Games Tab */}
          <TabsContent value="games">
            <GamesList
              children={children}
              sessions={gameSessions}
              onCreateGame={createGameSession}
              selectedChild={selectedChild}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
