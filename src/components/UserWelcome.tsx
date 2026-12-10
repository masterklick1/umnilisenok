import { useLanguage } from "@/contexts/LanguageContext";
interface UserWelcomeProps {
  name?: string;
}

export const UserWelcome = ({ name }: UserWelcomeProps) => {
  const { t } = useLanguage();
  return (
    <div className="relative flex items-center justify-center gap-3 overflow-hidden rounded-3xl border border-white/60 bg-white/25 p-4 text-white shadow-[0_12px_36px_rgba(38,55,120,0.16),inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-2xl [&_.text-gradient]:drop-shadow-[0_1px_4px_rgba(20,25,80,0.4)]">
      <span className="text-3xl hover-wiggle">👋</span>
      <div className="text-center">
        <div className="font-extrabold text-xl">
          {name ? (
            <>{t("Привет,", "Hi,")} <span className="text-gradient">{name}</span>{t("! Давай играть!", "! Let’s play!")}</>
          ) : (
            <>{t("Привет! Давай играть!", "Hi! Let’s play!")}</>
          )}
        </div>
      </div>
      <span className="text-3xl animate-bounce-gentle">🦊</span>
    </div>
  );
};
