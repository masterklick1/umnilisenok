import { useMemo, useState } from "react";
import { ArrowLeft, BookOpen, CheckCircle2, ChevronRight, GraduationCap, PlayCircle, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { speak } from "@/lib/sound";
import { useLanguage } from "@/contexts/LanguageContext";
import { MATH_CURRICULUM, type MathCurriculumLevel, type MathCurriculumUnit } from "@/data/mathCurriculum";

const levelColors: Record<number, string> = {
  1: "border-yellow-400/40 bg-yellow-400/5",
  2: "border-blue-400/40 bg-blue-400/5",
  3: "border-green-400/40 bg-green-400/5",
  4: "border-purple-400/40 bg-purple-400/5",
};

export function MathCurriculumExplorer({ onBack, onStartPractice }: { onBack: () => void; onStartPractice: (level: 1 | 2 | 3 | 4, unitId: string) => void }) {
  const { t, language, label } = useLanguage();
  const [levelNumber, setLevelNumber] = useState<1 | 2 | 3 | 4>(1);
  const [unitId, setUnitId] = useState<string | null>(null);
  const [lessonIndex, setLessonIndex] = useState(0);
  const [triedActivities, setTriedActivities] = useState<string[]>([]);
  const level = useMemo(() => MATH_CURRICULUM.find((item) => item.level === levelNumber) as MathCurriculumLevel, [levelNumber]);
  const unit = useMemo(() => level.units.find((item) => item.id === unitId) ?? null, [level, unitId]);
  const lesson = unit?.lessons[lessonIndex] ?? null;
  const stats = useMemo(() => ({
    units: MATH_CURRICULUM.reduce((sum, item) => sum + item.units.length, 0),
    lessons: MATH_CURRICULUM.reduce((sum, item) => sum + item.units.reduce((n, current) => n + current.lessons.length, 0), 0),
  }), []);

  const selectLevel = (value: 1 | 2 | 3 | 4) => {
    setLevelNumber(value);
    setUnitId(null);
    setLessonIndex(0);
    setTriedActivities([]);
  };
  const selectUnit = (value: MathCurriculumUnit) => {
    setUnitId(value.id);
    setLessonIndex(0);
    setTriedActivities([]);
  };
  const selectLesson = (index: number) => {
    setLessonIndex(index);
    setTriedActivities([]);
  };
  const toggleActivity = (title: string) => {
    setTriedActivities((current) => current.includes(title)
      ? current.filter((item) => item !== title)
      : [...current, title]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-secondary/5 p-4">
      <div className="mx-auto max-w-5xl">
        <Button variant="ghost" onClick={unit ? () => setUnitId(null) : onBack} className="mb-5">
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t("Назад", "Back")}
        </Button>

        <div className="mb-7 text-center">
          <div className="mb-3 flex justify-center"><div className="rounded-2xl bg-primary/10 p-4"><GraduationCap className="h-10 w-10 text-primary" /></div></div>
          <h1 className="text-3xl font-extrabold">{t("Путеводитель по математике", "Math learning path")}</h1>
          <p className="mt-2 text-muted-foreground">{t("Пошаговая программа от первых открытий до подготовки к школе.", "A step-by-step path from first discoveries to school readiness.")}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Badge variant="secondary">{MATH_CURRICULUM.length} {t("уровня", "levels")}</Badge>
            <Badge variant="secondary">{stats.units} {t("разделов", "units")}</Badge>
            <Badge variant="secondary">{stats.lessons} {t("уроков", "lessons")}</Badge>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {MATH_CURRICULUM.map((item) => (
            <button key={item.level} type="button" onClick={() => selectLevel(item.level)} className={`rounded-2xl border-2 p-4 text-left transition-all ${levelNumber === item.level ? "border-primary shadow-md ring-2 ring-primary/20" : "border-border bg-card hover:border-primary/50"}`}>
              <div className="text-3xl">{["🐣", "🏗️", "🧮", "🎓"][item.level - 1]}</div>
              <div className="mt-2 text-xs text-muted-foreground">{label(item.age)}</div>
              <div className="font-bold">{t(item.title, ["First Steps", "Young Builder", "Smart Mathematician", "Number Master"][item.level - 1])}</div>
            </button>
          ))}
        </div>

        {!unit ? (
          <>
            <Card className={`mb-5 border-2 p-5 ${levelColors[levelNumber]}`}>
              <h2 className="text-xl font-bold">{t(level.title, ["First Steps", "Young Builder", "Smart Mathematician", "Number Master"][levelNumber - 1])}</h2>
              <p className="mt-1 text-muted-foreground">{t(level.description, [
                "Early mathematical discoveries through play, language, movement and real objects.",
                "Confident counting to 10, number relationships, addition models and spatial exploration.",
                "Counting to 20, number composition, calculation strategies and practical problem solving.",
                "School readiness: numbers to 100, operations, geometry, data, fractions and reasoning."
              ][levelNumber - 1])}</p>
              <h3 className="mt-4 font-semibold">{t("Чему научится ребёнок", "Learning outcomes")}</h3>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {level.units.flatMap((item) => item.outcomes.slice(0, 1)).slice(0, 6).map((outcome, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{label(outcome)}</li>
                ))}
              </ul>
            </Card>
            <div className="grid gap-3 sm:grid-cols-2">
              {level.units.map((item) => (
                <Card key={item.id} role="button" tabIndex={0} aria-label={`${label(item.title)}, ${item.lessons.length} ${t("урока", "lessons")}`} onClick={() => selectUnit(item)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectUnit(item); } }} className="cursor-pointer p-4 transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  <div className="flex items-start gap-3">
                    <div className="text-3xl">{item.emoji}</div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold">{label(item.title)}</div>
                      <div className="mt-1 text-xs text-muted-foreground">{label(item.strand)} · {item.lessons.length} {t("урока", "lessons")}</div>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">{item.outcomes.slice(0, 2).map(label).join(" · ")}</p>
                </Card>
              ))}
            </div>
          </>
        ) : (
          <>
            <Card className="mb-5 p-5">
              <div className="flex items-center gap-3"><span className="text-4xl">{unit.emoji}</span><div><h2 className="text-xl font-bold">{label(unit.title)}</h2><p className="text-sm text-muted-foreground">{label(unit.strand)}</p></div></div>
              <h3 className="mt-4 font-semibold">{t("Результаты обучения", "Learning outcomes")}</h3>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">{unit.outcomes.map((outcome) => <li key={outcome} className="flex gap-2 text-sm"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{label(outcome)}</li>)}</ul>
            </Card>
            <div className="mb-5 grid gap-2 sm:grid-cols-3">
              {unit.lessons.map((item, index) => <button key={item.title} type="button" onClick={() => selectLesson(index)} aria-pressed={lessonIndex === index} className={`rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${lessonIndex === index ? "border-primary bg-primary/10" : "border-border bg-card"}`}><div className="text-xs text-muted-foreground">{t("Урок", "Lesson")} {index + 1}</div><div className="font-semibold">{label(item.title)}</div></button>)}
            </div>
            {lesson && <Card className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><Badge variant="outline">{t("Урок", "Lesson")} {lessonIndex + 1} / {unit.lessons.length}</Badge><h3 className="mt-2 text-2xl font-bold">{label(lesson.title)}</h3></div><Button size="sm" variant="outline" onClick={() => void speak([label(lesson.title), label(lesson.objective), label(lesson.explanation)].join(". "), language === "en" ? "en-US" : "ru-RU")}><Volume2 className="mr-2 h-4 w-4" />{t("Послушать", "Listen")}</Button></div>
              <div className="mt-4 rounded-xl bg-primary/5 p-4"><div className="text-sm font-semibold text-primary">{t("Цель урока", "Lesson objective")}</div><p className="mt-1">{label(lesson.objective)}</p></div>
              <p className="mt-4 leading-relaxed">{label(lesson.explanation)}</p>
              <div className="mt-4 rounded-xl border bg-muted/30 p-3" role="status" aria-live="polite">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold">{t("Практика урока", "Lesson practice")}</span>
                  <span className="tabular-nums text-muted-foreground">{triedActivities.length}/{lesson.activities.length}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(triedActivities.length / lesson.activities.length) * 100}%` }} />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{t("Отмечай задания после того, как попробуешь выполнить их. Это отметка о практике, а не проверка правильности ответа.", "Mark each activity after you try it. This tracks practice only; it does not grade or validate answers.")}</p>
              </div>
              <h4 className="mt-5 font-bold">{t("Попробуй выполнить", "Try these activities")}</h4>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {lesson.activities.map((activity, index) => <div key={activity.title} className="rounded-xl border bg-card p-4"><div className="text-xs font-semibold text-primary">{t("Практика", "Practice")} {index + 1}</div><div className="mt-1 flex items-start justify-between gap-2"><div className="font-bold">{label(activity.title)}</div><Button type="button" size="sm" variant="ghost" className="h-8 w-8 shrink-0 p-0" aria-label={t("Озвучить задание", "Read activity aloud")} onClick={() => void speak([label(activity.title), label(activity.prompt), label(activity.skill)].join(". "), language === "en" ? "en-US" : "ru-RU")}><Volume2 className="h-4 w-4" /></Button></div><p className="mt-2 text-sm text-muted-foreground">{label(activity.prompt)}</p><div className="mt-3 text-xs">{t("Развиваемый навык", "Skill")}: <span className="font-medium">{label(activity.skill)}</span></div><Button type="button" size="sm" variant={triedActivities.includes(activity.title) ? "secondary" : "outline"} className="mt-4 w-full" aria-pressed={triedActivities.includes(activity.title)} onClick={() => toggleActivity(activity.title)}>{triedActivities.includes(activity.title) ? t("Попробовал", "Tried") + " ✓" : t("Отметить выполненным", "Mark as tried")}</Button></div>)}
              </div>
              <div className="mt-5 flex flex-col gap-3">
                <Button type="button" onClick={() => onStartPractice(levelNumber, unit.id)} className="w-full">
                  <PlayCircle className="mr-2 h-4 w-4" />
                  {t("Перейти к интерактивным заданиям уровня", "Open interactive exercises for this level")}
                </Button>
                <p className="text-xs text-muted-foreground">{t("Откроются задания уровня с проверкой ответов на сервере. Выбери подходящую тему в следующем меню.", "This opens the level's exercises with server-side answer checking. Choose a matching topic on the next screen.")}</p>
                <div className="flex justify-between gap-2">
                  <Button variant="outline" disabled={lessonIndex === 0} onClick={() => selectLesson(lessonIndex - 1)}>{t("Предыдущий урок", "Previous")}</Button>
                  <Button disabled={lessonIndex === unit.lessons.length - 1} onClick={() => selectLesson(lessonIndex + 1)}>{t("Следующий урок", "Next lesson")}<ChevronRight className="ml-1 h-4 w-4" /></Button>
                </div>
              </div>
            </Card>}
          </>
        )}
        <div className="mt-8 flex justify-center"><Button variant="outline" onClick={onBack}><BookOpen className="mr-2 h-4 w-4" />{t("Вернуться к математике", "Back to math")}</Button></div>
      </div>
    </div>
  );
}
