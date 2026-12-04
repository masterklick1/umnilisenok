import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Lightbulb,
  MapPin,
  RefreshCw,
  BellOff,
  Gift,
  Play,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ru, enUS } from "date-fns/locale";
import { useLanguage } from "@/contexts/LanguageContext";
import { useParentOverview } from "@/hooks/useParentOverview";
import { summarizeWeek } from "@/lib/parent-overview";
import {
  formatActivityDescription,
  getActivityLocationLabel,
  getActivityTypeLabel,
} from "@/lib/activity-labels";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface Props {
  child: {
    child_id: string;
    first_name: string | null;
    connected_via_invite?: boolean;
    last_activity_at?: string | null;
  };
  onOpen: (tab: string) => void;
  onPlay: () => void;
  notificationsOff: boolean;
}

export function ParentOverview({
  child,
  onOpen,
  onPlay,
  notificationsOff,
}: Props) {
  const { t, language } = useLanguage();
  const query = useParentOverview(child.child_id);
  const data = query.data;
  const week = data ? summarizeWeek(data.activities, data.checkedAt) : null;
  const locale = language === "en" ? enUS : ru;
  const name = child.first_name || t("Ребёнок", "Child");
  const letter = week?.lastWrong?.details?.letter;
  const repeatLetter =
    typeof letter === "string" && letter.length <= 12 ? letter : null;
  const latestItem = data?.learned[0];
  const advice = repeatLetter
    ? t(
        `В одном из последних заданий была ошибка с буквой «${repeatLetter}». Попробуйте вместе найти её в книге или назвать слово с этой буквой. Без спешки и оценок.`,
        `A recent answer about the letter “${repeatLetter}” was incorrect. Try finding it in a book together or naming a word with it. Take your time, without grades.`,
      )
    : latestItem
      ? t(
          `Недавно в приложении отмечено: «${latestItem.item}». Предложите ребёнку показать или объяснить это вам — так можно спокойно повторить материал вместе.`,
          `Recently recorded in the app: “${latestItem.item}”. Invite your child to show or explain it to you as a gentle way to review together.`,
        )
      : t(
          "Выберите вместе любимое занятие и начните с короткой игры на 5 минут. Хвалите за попытку, а если ребёнок устал — сделайте перерыв.",
          "Choose a favourite activity together and start with a short five-minute game. Praise the effort and take a break if your child is tired.",
        );

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-accent/10 p-5 sm:p-6">
        <p className="text-sm font-medium text-primary">
          {t("Обзор для родителя", "Parent overview")}
        </p>
        <h2 className="mt-1 text-2xl font-bold break-words">
          {t(`${name}: занятия и успехи`, `${name}: learning & progress`)}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {child.last_activity_at &&
          Number.isFinite(Date.parse(child.last_activity_at))
            ? t("Последняя активность: ", "Last activity: ") +
              formatDistanceToNow(new Date(child.last_activity_at), {
                addSuffix: true,
                locale,
              })
            : t(
                "Сохранённой активности пока нет. Первое занятие появится здесь после синхронизации.",
                "No saved activity yet. The first activity will appear here after syncing.",
              )}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Button
            className="min-h-12 h-auto whitespace-normal gap-2"
            onClick={onPlay}
          >
            <Play className="h-4 w-4 shrink-0" />
            {child.connected_via_invite
              ? t("Играть вместе", "Play together")
              : t("Начать занятие", "Start learning")}
          </Button>
          <Button
            variant="outline"
            className="min-h-12 h-auto whitespace-normal gap-2"
            onClick={() => onOpen("mirror")}
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            {t("Прогресс", "Progress")}
          </Button>
          <Button
            variant="outline"
            className="min-h-12 h-auto whitespace-normal gap-2"
            onClick={() => onOpen("safety")}
          >
            <MapPin className="h-4 w-4 shrink-0" />
            {t("Где ребёнок?", "Find child")}
          </Button>
          <Button
            variant="outline"
            className="min-h-12 h-auto whitespace-normal gap-2"
            onClick={() => onOpen("room")}
          >
            <Gift className="h-4 w-4 shrink-0" />
            {t("Отправить подарок", "Send a gift")}
          </Button>
        </div>
      </section>

      {notificationsOff && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
          <div className="flex items-start gap-2">
            <BellOff className="h-5 w-5 shrink-0" />
            <div>
              <p className="font-medium text-sm">
                {t("Проверьте уведомления", "Check notifications")}
              </p>
              <p className="text-sm">
                {t(
                  "На этом устройстве не подтверждено получение push-уведомлений о безопасности.",
                  "Safety push notifications are not confirmed on this device.",
                )}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpen("settings")}
          >
            {t("Настроить", "Set up")}
          </Button>
        </div>
      )}

      <section aria-labelledby="parent-week-title" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 id="parent-week-title" className="text-lg font-semibold">
              {t("Последние 7 дней", "Last 7 days")}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t(
                "Включая сегодня · по времени вашего устройства",
                "Including today · in your device timezone",
              )}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
            className="gap-2"
          >
            <RefreshCw
              className={`h-4 w-4 ${query.isFetching ? "animate-spin" : ""}`}
            />
            {t("Обновить", "Refresh")}
          </Button>
        </div>
        {query.isPending ? (
          <Card>
            <CardContent
              className="p-6 text-sm text-muted-foreground"
              role="status"
            >
              {t("Собираем сохранённые результаты…", "Loading saved results…")}
            </CardContent>
          </Card>
        ) : query.isError || !data || !week ? (
          <Card>
            <CardContent className="p-5 space-y-2" role="alert">
              <p className="font-medium">
                {t("Не удалось загрузить обзор", "Couldn’t load the overview")}
              </p>
              <p className="text-sm text-muted-foreground">
                {t(
                  "Проверьте интернет и нажмите «Обновить». Это не означает, что ребёнок не занимался.",
                  "Check your connection and select Refresh. This does not mean your child has not been learning.",
                )}
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {data.partial && (
              <p className="text-sm text-muted-foreground">
                {t(
                  "Событий много: показаны последние 5000 за неделю. Число дней и ответов может быть больше.",
                  "There are many events: showing the latest 5,000 this week. Day and answer totals may be higher.",
                )}
              </p>
            )}
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {[
                {
                  Icon: CalendarDays,
                  value: `${week.activeDays}${data.partial ? "+" : ""}/7`,
                  label: t("Дней с занятиями", "Learning days"),
                },
                {
                  Icon: CheckCircle2,
                  value: `${week.correct}${data.partial ? "+" : ""}`,
                  label: t("Верных ответов", "Correct answers"),
                },
                {
                  Icon: BookOpen,
                  value: data.learnedCount,
                  label: t("Новых элементов", "New items"),
                },
              ].map(({ Icon, value, label }) => (
                <Card key={label}>
                  <CardContent className="p-3 sm:p-4">
                    <Icon className="h-5 w-5 text-primary mb-2" />
                    <p className="text-2xl font-bold">{value}</p>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                      {label}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <Card>
              <CardContent className="p-4 sm:p-5">
                <ul
                  className="grid grid-cols-7 gap-1"
                  aria-label={t(
                    "Дни с сохранёнными занятиями",
                    "Days with saved learning activity",
                  )}
                >
                  {week.days.map((day, index) => (
                    <li key={day.toISOString()} className="text-center">
                      <span
                        className={`mx-auto flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full text-sm font-semibold ${week.dayCounts[index] ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                        aria-label={`${day.toLocaleDateString(language === "en" ? "en-US" : "ru-RU")}: ${week.dayCounts[index] ? t("есть занятия", "learning recorded") : t("нет сохранённых занятий", "no saved learning")}`}
                      >
                        {week.dayCounts[index] ? "✓" : day.getDate()}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {day.toLocaleDateString(
                          language === "en" ? "en-US" : "ru-RU",
                          { weekday: "short" },
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-xs text-muted-foreground">
                  {t(
                    "Считаем сохранённые ответы и события занятий, а не открытия страниц. Новые элементы — записи об изученных буквах, словах и других материалах. Это не оценка способностей ребёнка.",
                    "Based on saved answers and learning events, not page views. New items are recorded letters, words and other learning materials. This is not an assessment of your child’s ability.",
                  )}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {t("Обновлено: ", "Updated: ")}
                  {data.checkedAt.toLocaleTimeString(
                    language === "en" ? "en-US" : "ru-RU",
                    { hour: "2-digit", minute: "2-digit" },
                  )}
                </p>
              </CardContent>
            </Card>
            {data.learned.length > 0 && (
              <Card>
                <CardContent className="p-5">
                  <h3 className="font-semibold">
                    {t("Недавно изучали", "Recently explored")}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t(
                      "Последние новые элементы из сохранённого прогресса за эти семь дней.",
                      "Latest new items from saved progress in this seven-day period.",
                    )}
                  </p>
                  <ul className="mt-3 space-y-2">
                    {data.learned.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start gap-2 text-sm"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span className="break-words">
                          {item.item}
                          <span className="block text-xs text-muted-foreground">
                            {item.subject === "alphabet"
                              ? t("Азбука", "Alphabet")
                              : item.subject === "english"
                                ? t("Английский", "English")
                                : item.subject === "reading"
                                  ? t("Чтение", "Reading")
                                  : item.subject === "tales"
                                    ? t(
                                        "Сказки и загадки",
                                        "Stories and riddles",
                                      )
                                    : t("Занятия", "Learning")}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    variant="link"
                    className="px-0 mt-2"
                    onClick={() => onOpen("mirror")}
                  >
                    {t("Весь прогресс", "All progress")}
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            )}
            <Card className="border-primary/20">
              <CardContent className="p-5">
                <h3 className="font-semibold flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-primary" />
                  {t("Что можно сделать вместе", "Something to try together")}
                </h3>
                <p className="mt-3 text-sm leading-relaxed">{advice}</p>
                <Button
                  variant="link"
                  className="px-0 mt-2"
                  onClick={() => onOpen(week.lastWrong ? "mirror" : "analysis")}
                >
                  {t("Посмотреть подробнее", "See more")}
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  {t("Последние занятия", "Recent learning")}
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onOpen("mirror")}
                >
                  {t("Вся лента", "Full feed")}
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
              {week.recent.length === 0 ? (
                <Card>
                  <CardContent className="p-5 text-sm text-muted-foreground">
                    {t(
                      "За эти дни пока нет сохранённых событий занятий. Можно начать короткую игру вместе; результаты появятся после синхронизации.",
                      "No saved learning events in this period. Try a short game together; results will appear after syncing.",
                    )}
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="p-4 divide-y">
                    {week.recent.map((activity) => (
                      <div
                        key={activity.id}
                        className="py-3 first:pt-0 last:pb-0"
                      >
                        <p className="text-sm font-medium">
                          {getActivityTypeLabel(
                            activity.activity_type,
                            language,
                          )}
                          {getActivityLocationLabel(activity, language)
                            ? ` · ${getActivityLocationLabel(activity, language)}`
                            : ""}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground break-words">
                          {formatActivityDescription(activity, language)}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(activity.created_at), {
                            addSuffix: true,
                            locale,
                          })}
                        </p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </section>
          </>
        )}
      </section>
    </div>
  );
}
