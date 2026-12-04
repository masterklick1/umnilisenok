import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { accessRequest } from "@/lib/access-requests";
import type { AccessSection } from "@/lib/access-request-sections";

export function AskParentButton({
  childId,
  section,
}: {
  childId: string;
  section: AccessSection;
}) {
  const { t } = useLanguage();
  const request = useMutation({
    mutationFn: () =>
      accessRequest<{ status: "saved" | "already_requested" | "unlinked" }>({
        action: "request",
        childId,
        section,
      }),
    retry: false,
  });
  const sent =
    request.data?.status === "saved" ||
    request.data?.status === "already_requested";
  if (request.data?.status === "unlinked")
    return (
      <p role="status">
        {t(
          "Попроси родителя связать твой аккаунт со своим кабинетом. Тогда ты сможешь отправлять ему просьбы.",
          "Ask your parent to link your account to their dashboard. Then you can send them requests.",
        )}
      </p>
    );
  return (
    <div className="space-y-3">
      <Button
        className="min-h-12"
        disabled={request.isPending || sent}
        onClick={() => request.mutate()}
      >
        {request.isPending
          ? t("Отправляем…", "Sending…")
          : sent
            ? t(
                "Родитель увидит твою просьбу",
                "Your parent can see your request",
              )
            : t("Попросить родителя", "Ask a parent")}
      </Button>
      {sent && (
        <p className="text-sm text-muted-foreground" role="status">
          {request.data?.status === "already_requested"
            ? t(
                "Такая просьба уже сохранена. Напомнить можно через сутки. А пока попробуй азбуку!",
                "Your request is already saved. You can send a reminder after 24 hours. Try the alphabet while you wait!",
              )
            : t(
                "Готово! Просьба сохранена в кабинете родителя. А пока можно позаниматься азбукой.",
                "Done! Your request is saved in your parent’s dashboard. You can try the alphabet while you wait.",
              )}
        </p>
      )}
      {request.isError && (
        <p className="text-sm text-destructive" role="alert">
          {t(
            "Не удалось отправить. Проверь интернет и попробуй ещё раз.",
            "Couldn’t send your request. Check your connection and try again.",
          )}
        </p>
      )}
    </div>
  );
}
