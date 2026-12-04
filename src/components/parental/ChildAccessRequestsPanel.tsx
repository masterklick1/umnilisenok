import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Check, RefreshCw } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { accessRequest, type ChildAccessRequest } from "@/lib/access-requests";
import { accessSections } from "@/lib/access-request-sections";

export function ChildAccessRequestsPanel({
  onReview,
}: {
  onReview: (childId: string) => void;
}) {
  const { user, isDemo } = useAuth();
  const { t, language } = useLanguage();
  const cache = useQueryClient();
  const enabled =
    Boolean(user && !isDemo) &&
    import.meta.env.VITE_PADDLE_MEMBERSHIP_ENABLED === "true";
  const queryKey = ["child-access-requests", user?.id];
  const query = useQuery({
    queryKey,
    enabled,
    queryFn: () =>
      accessRequest<{ requests: ChildAccessRequest[] }>({ action: "list" }),
    refetchInterval: 20_000,
    retry: 1,
  });
  // Parent preference, never the requesting child's language, selects push copy.
  useQuery({
    queryKey: ["access-request-language", user?.id, language],
    enabled,
    queryFn: () => accessRequest({ action: "language", language }),
    staleTime: 0,
    retry: 2,
  });
  const dismiss = useMutation({
    mutationFn: (id: string) => accessRequest({ action: "dismiss", id }),
    onSuccess: () => cache.invalidateQueries({ queryKey }),
  });
  if (!enabled) return null;
  if (query.isError)
    return (
      <div
        className="mb-5 rounded-xl border p-3 text-sm flex flex-wrap items-center justify-between gap-2"
        role="alert"
      >
        <span>
          {t(
            "Не удалось проверить просьбы детей.",
            "Couldn’t check your children’s requests.",
          )}
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          {t("Повторить", "Retry")}
        </Button>
      </div>
    );
  if (!query.data?.requests.length) return null;
  return (
    <section
      className="mb-5 rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:p-5"
      aria-label={t("Просьбы детей", "Children’s requests")}
    >
      <h2 className="font-semibold flex items-center gap-2">
        <Bell className="h-5 w-5 text-primary" />
        {t(
          "Ребёнок хочет попробовать новое",
          "Your child wants to try something new",
        )}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {t(
          "Полный доступ открывает все предметы. Решение об оформлении принимаете только вы.",
          "Full access unlocks all subjects. Only you decide whether to subscribe.",
        )}
      </p>
      <ul className="mt-3 space-y-3">
        {query.data.requests.map((request) => (
          <li key={request.id} className="rounded-xl border bg-card p-3">
            <p className="text-sm font-medium break-words">
              {request.child_name || t("Ребёнок", "Your child")}
              {t(" хочет попробовать: ", " wants to try: ")}
              {accessSections[request.section]?.[language] ||
                t("новые занятия", "new activities")}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {new Date(request.last_requested_at).toLocaleString(
                language === "en" ? "en-US" : "ru-RU",
              )}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => onReview(request.child_id)}>
                {t("Посмотреть полный доступ", "Review full access")}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={dismiss.isPending}
                onClick={() => dismiss.mutate(request.id)}
              >
                <Check className="mr-1 h-4 w-4" />
                {t("Понятно, скрыть", "Got it, dismiss")}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {dismiss.isError && (
        <p className="mt-2 text-sm text-destructive" role="alert">
          {t(
            "Не удалось скрыть просьбу. Попробуйте ещё раз.",
            "Couldn’t dismiss the request. Please try again.",
          )}
        </p>
      )}
    </section>
  );
}
