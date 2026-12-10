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
        "group relative flex min-h-[164px] cursor-pointer flex-col justify-between overflow-hidden rounded-[1.6rem] border border-white/70 p-4 shadow-md",
        "transition-all duration-200 hover:-translate-y-1 hover:shadow-xl active:scale-[0.98]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
        bgColor,
        className
      )}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/55 via-transparent to-black/5" />
      {decorativeElements && (
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-3 -right-2 text-7xl font-black opacity-[0.12] transition-transform duration-300 group-hover:scale-110">
          {decorativeElements}
        </div>
      )}
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/85 shadow-sm ring-1 ring-white/80">
          {icon}
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/70 text-foreground/65 shadow-sm transition-transform group-hover:translate-x-0.5">
          <ChevronRight className="h-4 w-4" />
        </span>
      </div>
      <div className="relative z-10 mt-4 min-w-0">
        <h3 className="text-base font-extrabold leading-tight tracking-tight sm:text-lg">{title}</h3>
        <p className="mt-1 text-xs font-medium leading-snug opacity-75 sm:text-sm">{subtitle}</p>
      </div>
    </Card>
  );
};
