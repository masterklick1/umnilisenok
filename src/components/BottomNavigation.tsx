import { useLanguage } from "@/contexts/LanguageContext";
import { Home, Mic, Settings, House, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate, useLocation } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";

export const BottomNavigation = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { isDemo } = useAuth();
  const { isParent } = useUserRole();

  const handleVirtualHome = () => {
    if (isDemo) {
      toast({
        title: t("Комната после аккаунта 🏠", "Sign up to unlock the room 🏠"),
        description: t("Демо — только уроки. Комната сохраняется в аккаунте ребёнка.", "You can try lessons in the demo. The room is saved to a child’s account."),
      });
      return;
    }
    navigate("/home");
  };

  const isActive = (path: string) => location.pathname === path;
  const itemClass = "flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl border border-white/35 bg-white/10 px-1 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl transition-all hover:bg-white/25 sm:h-[68px] sm:rounded-3xl";
  const activeClass = "border-white/75 bg-white/30 shadow-[0_0_22px_rgba(255,255,255,0.28),inset_0_1px_0_rgba(255,255,255,0.8)]";

  return (
    <nav aria-label={t("Нижняя навигация", "Bottom navigation")} className="fixed bottom-2 left-1/2 z-50 flex w-[calc(100%-1rem)] max-w-2xl -translate-x-1/2 items-center gap-1 rounded-[1.8rem] border border-white/65 bg-white/20 p-2 shadow-[0_14px_38px_rgba(25,30,90,0.28),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-2xl sm:bottom-4 sm:gap-2 sm:p-2.5">
      <Button variant="ghost" aria-label={t("Главная", "Home")} onClick={() => navigate("/")} className={`${itemClass} ${isActive("/") ? activeClass : ""}`}>
        <Home className="h-5 w-5 sm:h-6 sm:w-6" />
        <span className="max-w-full truncate text-[9px] font-bold sm:text-xs">{t("Главная", "Home")}</span>
      </Button>
      <Button variant="ghost" aria-label={t("Комната", "My room")} onClick={handleVirtualHome} className={`${itemClass} ${isActive("/home") ? activeClass : ""}`}>
        <House className="h-5 w-5 sm:h-6 sm:w-6" />
        <span className="max-w-full truncate text-[9px] font-bold sm:text-xs">{t("Комната", "My room")}</span>
      </Button>
      <Button aria-label={t("Голосовой урок с Лисёнком", "Voice lesson with Little Fox")} onClick={() => navigate("/voice-lesson")} className="flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl border border-white/75 bg-gradient-to-br from-violet-400 via-fuchsia-500 to-indigo-500 px-1 text-white shadow-[0_0_24px_rgba(190,130,255,0.58),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all hover:scale-[1.03] sm:h-[68px] sm:rounded-3xl">
        <Mic className="h-5 w-5 sm:h-6 sm:w-6" />
        <span className="max-w-full truncate text-[9px] font-bold sm:text-xs">{t("Учитель", "Teacher")}</span>
      </Button>
      {isParent && (
        <Button variant="ghost" aria-label={t("Родительский кабинет", "Parent dashboard")} onClick={() => navigate("/parent")} className={`${itemClass} ${isActive("/parent") ? activeClass : ""}`}>
          <Users className="h-5 w-5 sm:h-6 sm:w-6" />
          <span className="max-w-full truncate text-[9px] font-bold sm:text-xs">{t("Родители", "Parents")}</span>
        </Button>
      )}
      <Button variant="ghost" aria-label={t("Настройки", "Settings")} onClick={() => navigate("/settings")} className={`${itemClass} ${isActive("/settings") ? activeClass : ""}`}>
        <Settings className="h-5 w-5 sm:h-6 sm:w-6" />
        <span className="max-w-full truncate text-[9px] font-bold sm:text-xs">{t("Настройки", "Settings")}</span>
      </Button>
    </nav>
  );
};
