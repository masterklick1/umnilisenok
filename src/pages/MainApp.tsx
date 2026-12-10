import { useLanguage } from "@/contexts/LanguageContext";
import { UserWelcome } from "@/components/UserWelcome";
import { SubjectCard } from "@/components/SubjectCard";
import { BookCoverArt } from "@/components/BookCoverArt";
import { ScoreDisplay } from "@/components/ScoreDisplay";
import { UserAvatar } from "@/components/UserAvatar";
import { BottomNavigation } from "@/components/BottomNavigation";
import { Button } from "@/components/ui/button";
import { BookOpenText, ArrowLeft } from "lucide-react";
import { useUserRole } from "@/hooks/useUserRole";
import { ChildAccountBanner } from "@/components/child/ChildAccountBanner";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { useUserProgress } from "@/hooks/useUserProgress";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { ToastAction } from "@/components/ui/toast";
import { SOSButton } from "@/components/SOSButton";
import { useActivityTracker } from "@/hooks/useActivityTracker";
import { useIsWatch } from "@/hooks/useIsWatch";
import { WatchHome } from "@/components/child/WatchHome";
import { loadReadingSession } from "@/lib/reading-session";
import { getReadingLevelTitle } from "@/lib/reading-items";
import { getActivityChildId } from "@/lib/activity-log";
import { TOYS_LESSON_PATH } from "@/lib/toys-lesson";
import { SchoolModeGuard } from "@/components/child/SchoolModeGuard";

export const MainApp = () => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user, isDemo, signOut } = useAuth();
  const { progress, loading } = useUserProgress();
  const { isChild, isParent, loading: roleLoading } = useUserRole();
  const [childName, setChildName] = useState<string>("");
  const displayName = isDemo ? t("Демо", "Demo") : childName;
  const [parentPlayMode, setParentPlayMode] = useState(false);
  const isWatch = useIsWatch();
  const readingSession = loadReadingSession(isChild ? user?.id ?? null : getActivityChildId(user?.id));
  const hasUnfinishedReading = readingSession && readingSession.index < readingSession.items.length;

  useActivityTracker();

  useEffect(() => {
    if (!user?.id || roleLoading) return;

    const activeChildId = sessionStorage.getItem("activeChildId");
    const activeChildName = sessionStorage.getItem("activeChildName");

    if (isChild) {
      sessionStorage.setItem("activeChildId", user.id);
      if (activeChildName) setChildName(activeChildName);
      else {
        supabase
          .from("profiles")
          .select("first_name")
          .eq("id", user.id)
          .single()
          .then(({ data }) => {
            const name = data?.first_name || "";
            sessionStorage.setItem("activeChildName", name);
            setChildName(name);
          });
      }
      setParentPlayMode(false);
      return;
    }

    if (isParent && activeChildId) {
      if (activeChildName) setChildName(activeChildName);
      setParentPlayMode(true);
      return;
    }

    if (isParent) {
      navigate("/parent");
    }
  }, [navigate, user?.id, isChild, isParent, roleLoading]);

  // Listen for game invitations from parent
  useEffect(() => {
    if (!user?.id) return;

    const gameTypeName: Record<string, string> = {
      tic_tac_toe: t("Крестики-нолики", "Tic-tac-toe"),
      checkers: t("Шашки", "Checkers"),
      chess: t("Шахматы", "Chess"),
    };

    const channel = supabase
      .channel(`invites-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "game_sessions",
          filter: `child_id=eq.${user.id}`,
        },
        (payload) => {
          const game = payload.new as { id: string; game_type: string };
          toast({
            title: t("🎮 Папа/мама зовёт играть!", "🎮 Your parent wants to play!"),
            description: gameTypeName[game.game_type] || t("Игра", "Game"),
            duration: 15000,
            action: (
              <ToastAction altText={t("Играть", "Play")} onClick={() => navigate(`/games/${game.id}`)}>
                {t("Играть", "Play")}
              </ToastAction>
            ),
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, toast, navigate, t]);

  const handleBackToParent = () => {
    sessionStorage.removeItem("activeChildId");
    sessionStorage.removeItem("activeChildName");
    navigate("/parent");
  };

  const openDemoAuth = async (mode: "login" | "register") => {
    await signOut();
    navigate(`/auth?mode=${mode}`, { replace: true });
  };

  if (loading || roleLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-4xl">🦊</div>
      </div>
    );
  }

  // Детские Android-часы: крошечный экран — показываем только защиту (SOS + геолокация).
  // Геолокация и геозоны продолжают работать в фоне через ChildDeviceServices.
  if (isWatch && isChild && !isDemo) {
    return <WatchHome childName={childName} />;
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(ellipse_at_15%_5%,rgba(91,153,255,0.95),transparent_42%),radial-gradient(ellipse_at_90%_18%,rgba(255,174,196,0.7),transparent_38%),linear-gradient(145deg,#293f91_0%,#6d68b8_42%,#f2b8a0_100%)] pb-36 text-slate-900">
      {/* Decorative background blobs */}
      <div aria-hidden="true" className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-cyan-300/30 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-1/3 h-96 w-96 rounded-full bg-fuchsia-300/25 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute bottom-10 left-1/4 h-72 w-72 rounded-full bg-amber-200/25 blur-3xl" />

      <div className="relative z-10 container mx-auto max-w-6xl px-4 py-5 sm:px-6">
        {/* Header with Score, Level, Avatar and Parent Button */}
        <div className="mb-5 flex items-center justify-between gap-3 rounded-3xl border border-white/50 bg-white/20 px-3 py-3 shadow-[0_12px_32px_rgba(15,25,80,0.18),inset_0_1px_0_rgba(255,255,255,0.7)] backdrop-blur-2xl sm:px-4">
          <div className="flex min-w-0 items-center gap-2 text-white sm:gap-3"><span className="text-3xl drop-shadow sm:text-4xl">🦊</span><span className="text-sm font-black leading-tight drop-shadow sm:text-lg">{t("Умный Лисёнок", "Smart Little Fox")}</span></div>
          <div className="flex items-center gap-3">
            <ScoreDisplay score={progress?.stars || 0} />
            <div className="rounded-full border border-white/60 bg-white/25 px-4 py-2 shadow-lg backdrop-blur-xl">
              <span className="text-sm font-extrabold text-white drop-shadow">
                {t("Уровень", "Level")} {progress?.level || 1}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <UserAvatar fallback={displayName?.[0]?.toUpperCase() || "👤"} />
            {parentPlayMode && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleBackToParent}
                className="gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                {t("К родителям", "Back to parents")}
              </Button>
            )}
          </div>
        </div>

        {/* Welcome Message */}
        <UserWelcome name={displayName} />

        {isDemo && (
          <div className="mb-6 rounded-2xl border border-primary/20 bg-card/90 p-4 text-center shadow-md">
            <p className="font-bold text-primary">{t("Демо-режим", "Demo mode")}</p>
            <p className="text-sm text-muted-foreground">
              {t("Можно заниматься без регистрации. Для родительского кабинета войдите или создайте аккаунт.", "Try the lessons without an account. Sign in or sign up to open the parent dashboard.")}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Button size="sm" variant="outline" onClick={() => void openDemoAuth("login")}>{t("Войти", "Sign in")}</Button>
              <Button size="sm" variant="secondary" onClick={() => void openDemoAuth("register")}>{t("Зарегистрироваться", "Sign up")}</Button>
            </div>
          </div>
        )}

        {/* Visual learning library: only presentation changes; existing destinations stay intact. */}
        <SchoolModeGuard>
          <section className="mt-6 space-y-5" aria-label={t("Предметы обучения", "Learning subjects")}>
            <div className="pointer-events-none absolute left-0 right-0 -z-10 mx-auto h-full max-w-6xl rounded-[3rem] bg-white/5 blur-2xl" />
            <div className="flex items-center justify-center gap-2 text-center">
              <span className="text-2xl" aria-hidden="true">✨</span>
              <h2 className="text-xl font-black tracking-tight text-white drop-shadow-[0_2px_8px_rgba(20,25,80,0.35)] sm:text-2xl">{t("Наша учебная полка", "Our learning bookshelf")}</h2>
              <span className="text-2xl" aria-hidden="true">✨</span>
            </div>
            <div className="rounded-[2rem] border border-white/55 bg-white/20 p-4 shadow-[0_16px_42px_rgba(30,40,100,0.2),inset_0_1px_0_rgba(255,255,255,0.8)] backdrop-blur-2xl sm:p-5">
              <Button
                size="lg"
                className="h-auto min-h-24 w-full justify-start gap-4 rounded-2xl border border-white/60 bg-gradient-to-r from-indigo-500/85 via-violet-500/80 to-pink-400/80 p-4 text-left text-white shadow-[0_10px_28px_rgba(55,45,140,0.28),inset_0_1px_0_rgba(255,255,255,0.65)] backdrop-blur-xl hover:brightness-110"
                onClick={() => navigate(hasUnfinishedReading ? "/reading?continue" : "/reading")}
              >
                <BookOpenText className="h-8 w-8 shrink-0" aria-hidden="true" />
                <span className="min-w-0 whitespace-normal">
                  <span className="block text-lg font-extrabold">
                    {hasUnfinishedReading ? t("Продолжить занятие", "Continue reading") : t("Начать чтение", "Start reading")}
                  </span>
                  <span className="block text-sm font-medium text-white/90">
                    {hasUnfinishedReading ? getReadingLevelTitle(readingSession.level, language) : t("Буквы, слоги и первые слова", "Letters, syllables and first words")}
                  </span>
                </span>
              </Button>
              <p className="mt-3 px-1 text-xs font-semibold uppercase tracking-[0.12em] text-white/90 drop-shadow">
                {t("Выбери, чему будем учиться сегодня", "Choose what to learn today")}
              </p>
            </div>

            <div className="relative rounded-[2rem] border border-white/55 bg-gradient-to-b from-white/25 via-white/12 to-white/20 px-3 pb-7 pt-5 shadow-[0_18px_48px_rgba(20,30,90,0.22),inset_0_1px_0_rgba(255,255,255,0.8)] backdrop-blur-2xl sm:px-5">
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-3 bottom-2 h-3 rounded-full border border-white/60 bg-gradient-to-r from-white/70 via-white/30 to-white/70 shadow-[0_4px_18px_rgba(255,255,255,0.35)] backdrop-blur-xl" />
              <div className="grid grid-cols-2 items-end gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">🧸</span>}
                title={t("Русский через игру", "Russian through play")}
                subtitle={t("Бесплатный урок · Мои игрушки", "Free lesson · My toys")}
                onClick={() => navigate(TOYS_LESSON_PATH)}
                bgColor="bg-gradient-to-br from-teal-100 to-cyan-50"
                decorativeElements="🧸"
                artwork={<BookCoverArt kind="fox" title={t("Русский через игру", "Russian through play")} />}
              />
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">🔢</span>}
                title={t("Математика", "Math")}
                subtitle={t("Цифры и счёт 1–10", "Numbers and counting to 10")}
                onClick={() => navigate("/math")}
                bgColor="bg-gradient-to-br from-blue-100 to-cyan-100"
                decorativeElements="1+1"
                artwork={<BookCoverArt kind="math" title={t("Математика", "Math")} />}
              />
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">🔤</span>}
                title={t("Азбука", "Russian alphabet")}
                subtitle={t("Учим буквы", "Learn Russian letters")}
                onClick={() => navigate("/alphabet")}
                bgColor="bg-gradient-to-br from-rose-100 to-orange-100"
                decorativeElements="АБВ"
                artwork={<BookCoverArt kind="alphabet" title={t("Азбука", "Russian alphabet")} />}
              />
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">📖</span>}
                title={t("Сказки", "Stories")}
                subtitle={t("Слушаем и отвечаем", "Listen and answer")}
                onClick={() => navigate("/tales")}
                bgColor="bg-gradient-to-br from-amber-100 to-yellow-100"
                decorativeElements="📖"
                artwork={<BookCoverArt kind="stories" title={t("Сказки", "Stories")} />}
              />
              </div>
              <div aria-hidden="true" className="my-7 h-3 rounded-full border border-white/70 bg-gradient-to-r from-white/90 via-white/45 to-white/90 shadow-[0_5px_16px_rgba(255,255,255,0.42)]" />
              <div className="grid grid-cols-2 items-end gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">🌳</span>}
                title={t("Мир вокруг", "World around us")}
                subtitle={t("Природа и животные", "Nature and animals")}
                onClick={() => navigate("/world")}
                bgColor="bg-gradient-to-br from-green-100 to-emerald-100"
                decorativeElements="🌿"
                artwork={<BookCoverArt kind="world" title={t("Мир вокруг", "World around us")} />}
              />
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">🎨</span>}
                title={t("Раскраски и творчество", "Coloring and creativity")}
                subtitle={t("Раскрашивай, рисуй и печатай", "Color, draw and print")}
                onClick={() => navigate("/creativity?tab=coloring")}
                bgColor="bg-gradient-to-br from-purple-100 to-pink-100"
                decorativeElements="🎨"
                artwork={<BookCoverArt kind="art" title={t("Раскраски и творчество", "Coloring and creativity")} />}
              />
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">🧩</span>}
                title={t("Интеллект", "Brain games")}
                subtitle={t("Пазлы и логика", "Puzzles and logic")}
                onClick={() => navigate("/intellect")}
                bgColor="bg-gradient-to-br from-amber-100 to-yellow-100"
                decorativeElements="🧩"
                artwork={<BookCoverArt kind="brain" title={t("Интеллект", "Brain games")} />}
              />
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">🛡️</span>}
                title={t("Школа безопасности", "Safety school")}
                subtitle={t("ПДД, безопасный дом и помощь", "Road rules, home safety and getting help")}
                onClick={() => navigate("/safety")}
                bgColor="bg-gradient-to-br from-emerald-100 to-cyan-100"
                decorativeElements="🛡️"
                artwork={<BookCoverArt kind="safety" title={t("Школа безопасности", "Safety school")} />}
              />
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">🌍</span>}
                title={ "English"}
                subtitle={t("Первые слова и алфавит", "First words and the alphabet")}
                onClick={() => navigate("/english")}
                bgColor="bg-gradient-to-br from-indigo-100 to-sky-100"
                decorativeElements="ABC"
                artwork={<BookCoverArt kind="english" title={ "English"} />}
              />
              </div>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-2 bottom-2 h-3 rounded-full border border-white/75 bg-gradient-to-r from-white/85 via-white/45 to-white/85 shadow-[0_5px_16px_rgba(255,255,255,0.45)]" />
            </div>
          </section>
        </SchoolModeGuard>
      </div>

      {isChild && !isDemo && <ChildAccountBanner />}

      {/* SOS for emergencies */}
      <SOSButton />

      {/* Bottom Navigation */}
      <BottomNavigation />
    </div>
  );
};
