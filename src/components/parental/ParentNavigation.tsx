import { useRef } from "react";
import { Users, BookOpen, Shield, Settings, type LucideIcon } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

type Section = { id: string; ru: string; en: string };
const groups: { id: string; ru: string; en: string; icon: LucideIcon; sections: Section[] }[] = [
  { id: "family", ru: "Семья", en: "Family", icon: Users, sections: [
    { id: "overview", ru: "Обзор", en: "Overview" },
    { id: "children", ru: "Мои дети", en: "My children" },
    { id: "invite", ru: "Подключить телефон", en: "Link phone" },
    { id: "room", ru: "Домик и подарки", en: "Room & gifts" },
    { id: "garden", ru: "Садик", en: "Preschool" },
  ] },
  { id: "learning", ru: "Занятия", en: "Learning", icon: BookOpen, sections: [
    { id: "mirror", ru: "Прогресс", en: "Progress" },
    { id: "activity", ru: "Активность", en: "Activity" },
    { id: "analysis", ru: "Советы ИИ", en: "AI advice" },
    { id: "games", ru: "Игры", en: "Games" },
  ] },
  { id: "safety", ru: "Безопасность", en: "Safety", icon: Shield, sections: [
    { id: "safety", ru: "Карта и защита", en: "Map & safety" },
  ] },
  { id: "settings", ru: "Настройки", en: "Settings", icon: Settings, sections: [
    { id: "settings", ru: "Доступ и уведомления", en: "Access & notifications" },
  ] },
];

export function ParentNavigation({ activeTab, onTabChange }: {
  activeTab: string;
  onTabChange: (tab: string) => void;
}) {
  const { t } = useLanguage();
  // Remember the last page within each group when switching between tasks.
  const previous = useRef<Record<string, string>>({});
  const group = groups.find((item) => item.sections.some((section) => section.id === activeTab)) || groups[0];
  previous.current[group.id] = activeTab;

  return (
    <div className="space-y-4">
      <nav aria-label={t("Разделы родительского кабинета", "Parent dashboard sections")} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {groups.map((item) => {
          const Icon = item.icon;
          const selected = item.id === group.id;
          return (
            <button key={item.id} type="button" aria-current={selected ? "page" : undefined}
              onClick={() => onTabChange(previous.current[item.id] || item.sections[0].id)}
              className={cn("flex min-h-14 items-center justify-center gap-2 rounded-xl border px-2 py-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", selected ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-card text-foreground hover:bg-muted")}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />{t(item.ru, item.en)}
            </button>
          );
        })}
      </nav>
      <TabsList aria-label={t(group.ru, group.en)} className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-xl bg-muted/70 p-1.5">
        {group.sections.map((section) => (
          <TabsTrigger key={section.id} value={section.id} className="min-h-11 flex-auto whitespace-normal rounded-lg px-3 py-2 text-sm">
            {t(section.ru, section.en)}
          </TabsTrigger>
        ))}
      </TabsList>
    </div>
  );
}
