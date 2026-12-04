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
    <main className="mx-auto max-w-lg space-y-4 px-6 py-12 text-center">
      <h1 className="text-2xl font-bold">
        {childContext
          ? t("Хочешь попробовать новое?", "Want to try something new?")
          : t("Полный доступ", "Full access")}
      </h1>
      <p>
        {!isDemo && access.isPending
          ? t("Проверяем доступ…", "Checking access…")
          : access.isError
            ? t(
                "Не удалось проверить доступ. Попробуйте ещё раз.",
                "Could not check access. Please try again.",
              )
            : childContext
              ? t(
                  "Попроси родителя открыть полный доступ к занятиям.",
                  "Ask your parent to unlock full access to learning.",
                )
              : t(
                  "Полный доступ открывает все занятия для вашей семьи.",
                  "Full access unlocks all learning activities for your family.",
                )}
      </p>
      {access.isError && (
        <Button onClick={() => void access.refetch()}>
          {t("Повторить", "Retry")}
        </Button>
      )}
      {denied && childContext && childId && section && (
        <AskParentButton
          key={`${childId}:${section}`}
          childId={childId}
          section={section}
        />
      )}
      {isDemo && (
        <p>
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
          <Button asChild>
            <a href="/checkout">
              {t("Посмотреть полный доступ", "See full access")}
            </a>
          </Button>
        )}
      <div className="flex flex-wrap justify-center gap-4">
        <Link className="underline" to="/alphabet">
          {t("Открыть азбуку", "Try the alphabet")}
        </Link>
        <Link className="underline" to="/">
          {t("На главную", "Home")}
        </Link>
      </div>
    </main>
  );
}
