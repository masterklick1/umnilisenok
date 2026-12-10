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
        "group relative flex aspect-[4/5] min-h-[190px] cursor-pointer flex-col overflow-hidden rounded-[1.15rem] border-2 border-white/80 p-3 shadow-[0_7px_0_rgba(112,72,48,0.18),0_12px_22px_rgba(75,48,32,0.14)]",
        "transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_9px_0_rgba(112,72,48,0.18),0_16px_26px_rgba(75,48,32,0.18)] active:translate-y-0 active:scale-[0.98]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
        bgColor,
        className
      )}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-black/10" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/45 via-transparent to-black/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full border-[10px] border-white/15" />
      <div className="relative z-10 flex items-center justify-between">
        <span className="rounded-full bg-white/75 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-700 shadow-sm">
          {title.length > 17 ? title.slice(0, 16) + "…" : title}
        </span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/75 text-foreground/70 shadow-sm">
          <ChevronRight className="h-4 w-4" />
        </span>
      </div>
      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center py-2">
        <div className="flex h-[clamp(4.5rem,10vw,7rem)] w-[clamp(4.5rem,10vw,7rem)] items-center justify-center rounded-[1.4rem] border border-white/60 bg-white/35 text-5xl shadow-inner sm:text-6xl">
          {icon}
        </div>
        {decorativeElements && (
          <div aria-hidden="true" className="pointer-events-none absolute bottom-1 right-1 text-4xl font-black opacity-20 transition-transform duration-300 group-hover:scale-110">
            {decorativeElements}
          </div>
        )}
      </div>
      <div className="relative z-10 rounded-xl border border-white/45 bg-white/75 px-2.5 py-2 text-center shadow-sm backdrop-blur-[2px]">
        <h3 className="text-sm font-extrabold leading-tight tracking-tight text-slate-800 sm:text-base">{title}</h3>
        <p className="mt-1 line-clamp-2 text-[10px] font-medium leading-snug text-slate-700 sm:text-xs">{subtitle}</p>
      </div>
    </Card>
  );
};
