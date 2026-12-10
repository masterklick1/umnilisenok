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
  artwork?: ReactNode;
}

export const SubjectCard = ({ icon, title, subtitle, onClick, className, bgColor = "bg-primary/10", decorativeElements, artwork }: SubjectCardProps) => (
  <Card
    onClick={onClick}
    role="button"
    tabIndex={0}
    aria-label={`${title}. ${subtitle}`}
    onKeyDown={(event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onClick();
      }
    }}
    className={cn(
      "group relative flex min-w-0 cursor-pointer flex-col items-center justify-center overflow-visible border-0 bg-transparent p-0 shadow-none transition-all duration-300 hover:-translate-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 active:scale-[0.98]",
      className
    )}
  >
    {artwork ? (
      <div className="w-full">{artwork}</div>
    ) : (
      <div className={cn("relative flex aspect-[4/5] w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/70 p-3 shadow-xl backdrop-blur-xl", bgColor)}>
        <span className="text-5xl">{icon}</span>
        {decorativeElements}
        <strong className="mt-3 text-center text-sm text-slate-900">{title}</strong>
        <span className="mt-1 text-center text-xs text-slate-700">{subtitle}</span>
      </div>
    )}
    <span className="sr-only">{title}: {subtitle}</span>
    <span aria-hidden="true" className="absolute -right-1 top-1 z-20 flex h-7 w-7 items-center justify-center rounded-full border border-white/70 bg-white/55 text-slate-800 opacity-0 shadow-lg backdrop-blur-lg transition-opacity group-hover:opacity-100">
      <ChevronRight className="h-4 w-4" />
    </span>
  </Card>
);
