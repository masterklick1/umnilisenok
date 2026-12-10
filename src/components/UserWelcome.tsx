import { useLanguage } from "@/contexts/LanguageContext";
import AnimatedFox from "@/components/AnimatedFox";
import { BookOpen, Play } from "lucide-react";

interface UserWelcomeProps {
  name?: string;
}

export const UserWelcome = ({ name }: UserWelcomeProps) => {
  const { t } = useLanguage();
  return (
    <section className="relative mb-6 overflow-hidden rounded-[2rem] border border-white/60 bg-gradient-to-r from-indigo-500/65 via-violet-500/55 to-rose-300/60 p-3 shadow-[0_18px_48px_rgba(25,30,100,0.28),inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-2xl sm:p-5">
      <div aria-hidden="true" className="absolute -right-10 -top-16 h-52 w-52 rounded-full bg-amber-200/30 blur-3xl" />
      <div aria-hidden="true" className="absolute bottom-0 left-1/3 h-24 w-40 rounded-full bg-white/20 blur-3xl" />
      <div className="relative z-10 grid grid-cols-[minmax(104px,34%)_1fr] items-center gap-2 sm:grid-cols-[minmax(180px,32%)_1fr] sm:gap-5">
        <div className="relative flex items-end justify-center self-stretch">
          <div aria-hidden="true" className="absolute bottom-1 h-4/5 w-4/5 rounded-full bg-amber-200/35 blur-2xl" />
          <AnimatedFox size={240} />
          <div aria-hidden="true" className="absolute left-2 top-4 text-2xl text-amber-100 drop-shadow">✦</div>
          <div aria-hidden="true" className="absolute right-1 top-8 text-lg text-white drop-shadow">✧</div>
        </div>
        <div className="min-w-0 py-2 text-left text-white">
          <p className="text-xs font-bold text-white/90 sm:text-base">{t("Привет, маленький друг!", "Hello, little friend!")} 👋</p>
          <h1 className="mt-1 text-lg font-black leading-tight drop-shadow-[0_2px_5px_rgba(30,20,90,0.4)] sm:text-2xl lg:text-3xl">
            {name ? t(`Продолжим, ${name}?`, `Ready to learn, ${name}?`) : t("Продолжить занятие", "Continue learning")}
          </h1>
          <p className="mt-1 text-xs font-semibold text-white/90 sm:text-base">{t("Учимся, играем и открываем новое", "Learn, play and discover new things")}</p>
          <div className="mt-3 flex items-center gap-2 sm:mt-4">
            <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-white/65 bg-white/25 p-[2px]">
              <div className="h-full w-3/5 rounded-full bg-gradient-to-r from-lime-300 to-emerald-400 shadow-[0_0_12px_rgba(134,239,172,0.8)]" />
            </div>
            <span className="text-[10px] font-extrabold text-white/90 sm:text-xs">{t("Вперёд!", "Let's go!")}</span>
          </div>
          <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/55 bg-white/20 px-3 py-1.5 text-xs font-bold text-white shadow-lg backdrop-blur-xl">
            <BookOpen className="h-4 w-4" /> {t("Моя учебная полка", "My learning shelf")}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="absolute right-3 top-3 rounded-full border border-white/55 bg-white/20 p-2 text-white shadow-lg backdrop-blur-xl">
        <Play className="h-4 w-4 fill-current" />
      </div>
    </section>
  );
};
