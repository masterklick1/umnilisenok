import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { accessRequest } from "@/lib/access-requests";
import type { AccessSection } from "@/lib/access-request-sections";
import { HandHeart } from "lucide-react";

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
      <p role="status" className="rounded-2xl bg-amber-50 p-4 text-base font-medium leading-relaxed text-amber-950">
        {t(
          "Попроси родителя связать твой аккаунт со своим кабинетом. Тогда ты сможешь отправлять ему просьбы.",
          "Ask your parent to link your account to their dashboard. Then you can send them requests.",
        )}
      </p>
    );
  return (
    <div className="w-full space-y-3">
      <Button
        className="min-h-16 w-full rounded-2xl text-lg font-extrabold shadow-md"
        disabled={request.isPending || sent}
        onClick={() => request.mutate()}
      >
        <HandHeart className="mr-2 h-6 w-6 shrink-0" aria-hidden="true" />
        {request.isPending
          ? t("Отправляем просьбу…", "Sending request…")
          : sent
            ? t(
                "Просьба отправлена!",
                "Request sent!",
              )
            : t("Попросить родителя", "Ask a parent")}
      </Button>
      {sent && (
        <p className="rounded-xl bg-emerald-50 p-3 text-base font-semibold leading-relaxed text-emerald-900" role="status">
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
        <p className="rounded-xl bg-destructive/10 p-3 text-base font-medium leading-relaxed text-destructive" role="alert">
          {t(
            "Не удалось отправить. Проверь интернет и попробуй ещё раз.",
            "Couldn’t send your request. Check your connection and try again.",
          )}
        </p>
      )}
    </div>
  );
}
