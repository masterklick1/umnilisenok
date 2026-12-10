import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { ChevronRight } from "lucide-react";
import { ReactNode } from "react";

interface SubjectCardProps {
  icon: ReactNode;
  title: string;
  subtitle: string;
  onClick: () => void;
  className?: string;
  bgColor?: string;
  decorativeElements?: ReactNode;
}

export const SubjectCard = ({
  icon,
  title,
  subtitle,
  onClick,
  className,
  bgColor = "bg-primary/10",
  decorativeElements,
}: SubjectCardProps) => {
  return (
    <Card
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
      className={cn(
        "group relative flex aspect-[4/5] min-h-[190px] cursor-pointer flex-col overflow-hidden rounded-[1.5rem] border border-white/75 p-3 shadow-[0_10px_28px_rgba(30,41,90,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-xl",
        "transition-all duration-300 hover:-translate-y-2 hover:scale-[1.025] hover:shadow-[0_18px_36px_rgba(35,45,110,0.28),inset_0_1px_0_rgba(255,255,255,1)] active:scale-[0.98]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2",
        bgColor,
        className
      )}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[1.5rem] bg-gradient-to-br from-white/55 via-white/10 to-indigo-500/10" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-0 h-px bg-white/90" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-white/30 blur-2xl" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-slate-900/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full border-[10px] border-white/25 shadow-[0_0_24px_rgba(255,255,255,0.35)]" />
      <div className="relative z-10 flex items-center justify-between">
        <span className="rounded-full border border-white/60 bg-white/55 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-800 shadow-sm backdrop-blur-md">
          {title.length > 17 ? title.slice(0, 16) + "…" : title}
        </span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/70 bg-white/50 text-foreground/80 shadow-sm backdrop-blur-md">
          <ChevronRight className="h-4 w-4" />
        </span>
      </div>
      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center py-2">
        <div className="flex h-[clamp(5.5rem,11vw,8rem)] w-[clamp(5.5rem,11vw,8rem)] items-center justify-center rounded-[1.7rem] border border-white/70 bg-white/35 text-5xl shadow-[inset_0_2px_10px_rgba(255,255,255,0.65),0_10px_24px_rgba(45,55,120,0.16)] backdrop-blur-md sm:text-6xl">
          {icon}
        </div>
        {decorativeElements && (
          <div aria-hidden="true" className="pointer-events-none absolute bottom-1 right-1 text-4xl font-black opacity-20 transition-transform duration-300 group-hover:scale-110">
            {decorativeElements}
          </div>
        )}
      </div>
      <div className="relative z-10 rounded-xl border border-white/65 bg-white/65 px-2.5 py-2 text-center shadow-[0_4px_14px_rgba(40,50,100,0.12)] backdrop-blur-lg">
        <h3 className="text-sm font-extrabold leading-tight tracking-tight text-slate-800 sm:text-base">{title}</h3>
        <p className="mt-1 line-clamp-2 text-[10px] font-medium leading-snug text-slate-700 sm:text-xs">{subtitle}</p>
      </div>
    </Card>
  );
};
