import { useLanguage } from "@/contexts/LanguageContext";
import AnimatedFox from "@/components/AnimatedFox";
import { UserWelcome } from "@/components/UserWelcome";
import { SubjectCard } from "@/components/SubjectCard";
import { ScoreDisplay } from "@/components/ScoreDisplay";
import { UserAvatar } from "@/components/UserAvatar";
import { BottomNavigation } from "@/components/BottomNavigation";
import { Button } from "@/components/ui/button";
import { Calculator, BookOpen, BookOpenText, Leaf, Palette, Brain, ArrowLeft, Globe, ShieldCheck } from "lucide-react";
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
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-background via-primary/5 to-accent/5 pb-32">
      {/* Decorative background blobs */}
      <div className="blob bg-primary/40 w-72 h-72 -top-16 -left-16" />
      <div className="blob bg-secondary/40 w-80 h-80 top-1/3 -right-24" />
      <div className="blob bg-accent/40 w-64 h-64 bottom-10 left-1/4" />

      <div className="relative z-10 container mx-auto px-4 py-6 max-w-5xl">
        {/* Header with Score, Level, Avatar and Parent Button */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <ScoreDisplay score={progress?.stars || 0} />
            <div className="bg-card rounded-full px-4 py-2 shadow-md">
              <span className="text-sm font-bold text-primary">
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

        <div className="relative mx-auto my-4 w-full max-w-60">
          <div aria-hidden="true" className="absolute inset-x-4 bottom-5 top-6 rounded-[45%] bg-[radial-gradient(ellipse_at_center,#ffe9c7,transparent_73%)]" />
          <div className="relative">
            <AnimatedFox size={240} />
          </div>
        </div>

        {/* Visual learning library: only presentation changes; existing destinations stay intact. */}
        <SchoolModeGuard>
          <section className="mt-6 space-y-5" aria-label={t("Предметы обучения", "Learning subjects")}>
            <div className="flex items-center justify-center gap-2 text-center">
              <span className="text-2xl" aria-hidden="true">✨</span>
              <h2 className="text-xl font-black tracking-tight text-foreground">{t("Наша учебная полка", "Our learning bookshelf")}</h2>
              <span className="text-2xl" aria-hidden="true">✨</span>
            </div>
            <div className="rounded-[1.75rem] border border-white/70 bg-gradient-to-r from-orange-100 via-amber-50 to-yellow-100 p-4 shadow-md sm:p-5">
              <Button
                size="lg"
                className="h-auto min-h-20 w-full justify-start gap-4 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 p-4 text-left text-white shadow-md hover:from-orange-600 hover:to-amber-600"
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
              <p className="mt-3 px-1 text-xs font-semibold uppercase tracking-[0.12em] text-orange-900/60">
                {t("Выбери, чему будем учиться сегодня", "Choose what to learn today")}
              </p>
            </div>

            <div className="relative grid grid-cols-2 gap-x-4 gap-y-8 rounded-[1.75rem] border-4 border-[#d39a63] bg-gradient-to-b from-[#f8e5c8] via-[#f1d5ad] to-[#e5bc8b] px-3 pb-6 pt-5 shadow-[inset_0_3px_10px_rgba(120,74,38,0.12),0_8px_0_#b77a49] sm:grid-cols-3 sm:gap-x-5 sm:px-5 lg:grid-cols-4">
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-2 h-3 rounded-full bg-gradient-to-b from-[#d9a36d] to-[#b87943] shadow-[0_3px_5px_rgba(90,55,30,0.25)]" />
              <SubjectCard
                icon={<span className="text-3xl" aria-hidden="true">🧸</span>}
                title={t("Русский через игру", "Russian through play")}
                subtitle={t("Бесплатный урок · Мои игрушки", "Free lesson · My toys")}
                onClick={() => navigate(TOYS_LESSON_PATH)}
                bgColor="bg-gradient-to-br from-teal-100 to-cyan-50"
                decorativeElements="🧸"
              />
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">🔢</span>}
                title={t("Математика", "Math")}
                subtitle={t("Цифры и счёт 1–10", "Numbers and counting to 10")}
                onClick={() => navigate("/math")}
                bgColor="bg-gradient-to-br from-blue-100 to-cyan-100"
                decorativeElements="1+1"
              />
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">🔤</span>}
                title={t("Азбука", "Russian alphabet")}
                subtitle={t("Учим буквы", "Learn Russian letters")}
                onClick={() => navigate("/alphabet")}
                bgColor="bg-gradient-to-br from-rose-100 to-orange-100"
                decorativeElements="АБВ"
              />
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">📖</span>}
                title={t("Сказки", "Stories")}
                subtitle={t("Слушаем и отвечаем", "Listen and answer")}
                onClick={() => navigate("/tales")}
                bgColor="bg-gradient-to-br from-amber-100 to-yellow-100"
                decorativeElements="📖"
              />
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">🌳</span>}
                title={t("Мир вокруг", "World around us")}
                subtitle={t("Природа и животные", "Nature and animals")}
                onClick={() => navigate("/world")}
                bgColor="bg-gradient-to-br from-green-100 to-emerald-100"
                decorativeElements="🌿"
              />
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">🎨</span>}
                title={t("Раскраски и творчество", "Coloring and creativity")}
                subtitle={t("Раскрашивай, рисуй и печатай", "Color, draw and print")}
                onClick={() => navigate("/creativity?tab=coloring")}
                bgColor="bg-gradient-to-br from-purple-100 to-pink-100"
                decorativeElements="🎨"
              />
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">🧩</span>}
                title={t("Интеллект", "Brain games")}
                subtitle={t("Пазлы и логика", "Puzzles and logic")}
                onClick={() => navigate("/intellect")}
                bgColor="bg-gradient-to-br from-amber-100 to-yellow-100"
                decorativeElements="🧩"
              />
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">🛡️</span>}
                title={t("Школа безопасности", "Safety school")}
                subtitle={t("ПДД, безопасный дом и помощь", "Road rules, home safety and getting help")}
                onClick={() => navigate("/safety")}
                bgColor="bg-gradient-to-br from-emerald-100 to-cyan-100"
                decorativeElements="🛡️"
              />
              <SubjectCard
                icon={<span className="text-5xl" aria-hidden="true">🌍</span>}
                title="English"
                subtitle={t("Первые слова и алфавит", "First words and the alphabet")}
                onClick={() => navigate("/english")}
                bgColor="bg-gradient-to-br from-indigo-100 to-sky-100"
                decorativeElements="ABC"
              />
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
