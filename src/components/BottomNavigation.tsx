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

  return (
    <div className="fixed bottom-3 left-0 right-0 z-50 flex items-center justify-center gap-2 px-3 sm:bottom-5 sm:gap-4 sm:px-4">
      <Button
        size="icon"
        variant="outline"
        aria-label={t("Главная", "Home")}
        onClick={() => navigate("/")}
        className={`h-12 w-12 rounded-2xl border border-white/60 bg-white/25 shadow-[0_8px_24px_rgba(24,35,100,0.2),inset_0_1px_0_rgba(255,255,255,0.8)] backdrop-blur-2xl transition-all sm:h-14 sm:w-14 ${
          isActive("/") 
            ? "border-primary bg-primary/10" 
            : "border-primary/20 hover:border-primary/40"
        }`}
      >
        <Home className="w-5 h-5 text-primary" />
      </Button>

      <Button
        size="icon"
        variant="outline"
        aria-label={t("Комната", "My room")}
        onClick={handleVirtualHome}
        className={`h-12 w-12 rounded-2xl border border-white/60 bg-white/25 shadow-[0_8px_24px_rgba(24,35,100,0.2),inset_0_1px_0_rgba(255,255,255,0.8)] backdrop-blur-2xl transition-all sm:h-14 sm:w-14 ${
          isActive("/home") 
            ? "border-secondary bg-secondary/10" 
            : "border-secondary/20 hover:border-secondary/40"
        }`}
      >
        <House className="w-5 h-5 text-secondary" />
      </Button>
      
      <Button
        size="icon"
        aria-label={t("Голосовой урок с Лисёнком", "Voice lesson with Little Fox")}
        onClick={() => navigate("/voice-lesson")}
        className="h-14 w-14 rounded-full border border-white/70 bg-gradient-to-br from-violet-400 via-fuchsia-500 to-indigo-500 shadow-[0_0_28px_rgba(190,130,255,0.65),inset_0_1px_0_rgba(255,255,255,0.85)] transition-all duration-300 hover:scale-105 hover:shadow-[0_0_36px_rgba(190,130,255,0.85)] sm:h-16 sm:w-16"
      >
        <Mic className="w-7 h-7 text-primary-foreground" />
      </Button>
      
      {isParent && (
        <Button
          size="icon"
          variant="outline"
          aria-label={t("Родительский кабинет", "Parent dashboard")}
          onClick={() => navigate("/parent")}
          className={`h-12 w-12 rounded-2xl border border-white/60 bg-white/25 shadow-[0_8px_24px_rgba(24,35,100,0.2),inset_0_1px_0_rgba(255,255,255,0.8)] backdrop-blur-2xl transition-all sm:h-14 sm:w-14 ${
            isActive("/parent") 
              ? "border-accent bg-accent/10" 
              : "border-accent/20 hover:border-accent/40"
          }`}
        >
          <Users className="w-5 h-5 text-accent" />
        </Button>
      )}

      <Button
        size="icon"
        variant="outline"
        aria-label={t("Настройки", "Settings")}
        onClick={() => navigate("/settings")}
        className={`h-12 w-12 rounded-2xl border border-white/60 bg-white/25 shadow-[0_8px_24px_rgba(24,35,100,0.2),inset_0_1px_0_rgba(255,255,255,0.8)] backdrop-blur-2xl transition-all sm:h-14 sm:w-14 ${
          isActive("/settings")
            ? "border-muted-foreground bg-muted"
            : "border-muted-foreground/20 hover:border-muted-foreground/40"
        }`}
      >
        <Settings className="w-5 h-5 text-muted-foreground" />
      </Button>
    </div>
  );
};
