import { useQuery } from "@tanstack/react-query";
import { AskParentButton } from "@/components/child/AskParentButton";
import { accessSectionForPath } from "@/lib/access-request-sections";
import { isFreeRoute } from "@/lib/free-access";
import { useLocation, Link } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { useLanguage } from "@/contexts/LanguageContext";
import { membershipRequest } from "@/lib/membership";
import { House, LockKeyhole } from "lucide-react";

export function MembershipGate({ children }: { children: React.ReactNode }) {
  const { user, isDemo } = useAuth();
  const { role } = useUserRole();
  const { t } = useLanguage();
  const enabled = import.meta.env.VITE_PADDLE_MEMBERSHIP_ENABLED === "true";
  const { pathname } = useLocation();
  const freeSection = isFreeRoute(pathname);
  const access = useQuery({
    queryKey: ["membership-access", user?.id],
    enabled: enabled && !freeSection && Boolean(user && !isDemo),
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
  if (!enabled || freeSection || access.data?.paid) return <>{children}</>;
  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-xl flex-col items-center justify-center gap-6 px-5 py-10 text-center sm:px-8">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <LockKeyhole className="h-9 w-9" aria-hidden="true" />
      </div>
      <div className="space-y-3">
        <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
          {childContext
            ? t("Это занятие пока закрыто", "This lesson is locked")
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
                    "Попроси родителя открыть полный доступ, чтобы продолжить занятие.",
                    "Ask your parent to unlock full access so you can continue this lesson.",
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
            <Link to="/membership">
              {t("Открыть полный доступ", "Unlock full access")}
            </Link>
          </Button>
        )}
      <nav aria-label={t("Навигация", "Navigation")} className="w-full max-w-sm">
        <Button asChild variant="outline" className="min-h-14 w-full rounded-2xl text-base font-semibold">
          <Link to="/" className="flex items-center justify-center gap-3">
            <House className="h-5 w-5 shrink-0" aria-hidden="true" />
            {t("На главную", "Home")}
          </Link>
        </Button>
      </nav>
    </main>
  );
}
