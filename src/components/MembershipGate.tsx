import { useQuery } from "@tanstack/react-query";
import { AskParentButton } from "@/components/child/AskParentButton";
import { accessSectionForPath } from "@/lib/access-request-sections";
import { useLocation, Link } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { useLanguage } from "@/contexts/LanguageContext";
import { membershipRequest } from "@/lib/membership";
import { BookOpen, House, Sparkles } from "lucide-react";

export function MembershipGate({ children }: { children: React.ReactNode }) {
  const { user, isDemo } = useAuth();
  const { role } = useUserRole();
  const { t } = useLanguage();
  const enabled = import.meta.env.VITE_PADDLE_MEMBERSHIP_ENABLED === "true";
  const { pathname } = useLocation();
  const freeSection = ["/", "/settings", "/alphabet"].includes(pathname);
  const access = useQuery({
    queryKey: ["membership-access", user?.id],
    enabled: enabled && Boolean(user && !isDemo),
    queryFn: () => membershipRequest<{ paid: boolean }>("access"),
    refetchInterval: 10000,
    retry: 1,
  });
  const localChildId = sessionStorage.getItem("activeChildId");
  const childContext =
    role === "child" || Boolean(role === "parent" && localChildId);
  const childId = role === "child" ? user?.id : localChildId;
  const section = accessSectionForPath(pathname);
  const denied =
    !isDemo &&
    !access.isPending &&
    !access.isError &&
    access.data?.paid === false;
  // The catalog, account settings and Russian alphabet remain free samples.
  if (!enabled || freeSection || access.data?.paid) return <>{children}</>;
  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-xl flex-col items-center justify-center gap-6 px-5 py-10 text-center sm:px-8">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Sparkles className="h-9 w-9" aria-hidden="true" />
      </div>
      <div className="space-y-3">
        <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
          {childContext
            ? t("Хочешь попробовать новое?", "Want to try something new?")
            : t("Полный доступ", "Full access")}
        </h1>
        <p className="mx-auto max-w-md text-lg leading-relaxed text-foreground/80">
          {!isDemo && access.isPending
            ? t("Проверяем доступ…", "Checking access…")
            : access.isError
              ? t(
                  "Не удалось проверить доступ. Попробуй ещё раз.",
                  "Could not check access. Please try again.",
                )
              : childContext
                ? t(
                    "Попроси родителя открыть полный доступ к занятиям. А пока можно читать азбуку!",
                    "Ask your parent to unlock all lessons. You can read the alphabet while you wait!",
                  )
                : t(
                    "Полный доступ открывает все занятия для вашей семьи.",
                    "Full access unlocks all learning activities for your family.",
                  )}
        </p>
      </div>
      {access.isError && (
        <Button className="min-h-14 w-full max-w-sm rounded-2xl text-lg font-bold" onClick={() => void access.refetch()}>
          {t("Повторить проверку", "Try again")}
        </Button>
      )}
      {denied && childContext && childId && section && (
        <div className="w-full max-w-sm">
          <AskParentButton
            key={`${childId}:${section}`}
            childId={childId}
            section={section}
          />
        </div>
      )}
      {isDemo && (
        <p className="max-w-md text-base text-muted-foreground">
          {t(
            "Попроси родителя войти в свой аккаунт, чтобы открыть больше занятий.",
            "Ask a parent to sign in to unlock more learning activities.",
          )}
        </p>
      )}
      {role === "parent" &&
        !childContext &&
        !Capacitor.isNativePlatform() &&
        !access.isPending &&
        !access.isError && (
          <Button asChild className="min-h-14 w-full max-w-sm rounded-2xl text-lg font-bold">
            <a href="/checkout">
              {t("Посмотреть полный доступ", "See full access")}
            </a>
          </Button>
        )}
      <nav aria-label={t("Навигация", "Navigation")} className="grid w-full max-w-sm grid-cols-1 gap-3">
        <Button asChild className="min-h-16 rounded-2xl text-lg font-bold shadow-md">
          <Link to="/alphabet" className="flex items-center justify-center gap-3">
            <BookOpen className="h-6 w-6 shrink-0" aria-hidden="true" />
            {t("Читать азбуку", "Read the alphabet")}
          </Link>
        </Button>
        <Button asChild variant="outline" className="min-h-14 rounded-2xl text-base font-semibold">
          <Link to="/" className="flex items-center justify-center gap-3">
            <House className="h-5 w-5 shrink-0" aria-hidden="true" />
            {t("На главную", "Home")}
          </Link>
        </Button>
      </nav>
    </main>
  );
}
