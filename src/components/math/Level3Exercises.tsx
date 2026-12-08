import { useLanguage } from "@/contexts/LanguageContext";
import { useState, useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useUserProgress } from "@/hooks/useUserProgress";
import { useActivityTracker } from "@/hooks/useActivityTracker";
import { speak } from "@/lib/sound";

type ExerciseType = "count20" | "problems" | "measurement" | "charts" | "doubles" | "missing";

interface Level3ExercisesProps {
  onBack: () => void;
}

const Wrapper = ({
  children,
  score,
  total,
  onBack,
}: {
  children: React.ReactNode;
  score: number;
  total: number;
  onBack: () => void;
}) => {
  const { t } = useLanguage();
  return (
  <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-background p-4">
    <div className="container mx-auto max-w-4xl">
      <div className="flex justify-between items-center mb-6">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" /> {t("Назад", "Back")}
        </Button>
        <div className="text-lg font-semibold">
          {t("Счёт:", "Score:")} {score} / {total}
        </div>
      </div>
      <Card className="p-8 text-center">{children}</Card>
    </div>
  </div>
);
};

export const Level3Exercises = ({ onBack }: Level3ExercisesProps) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const { addStars } = useUserProgress();
  const { logCorrectAnswer, logWrongAnswer } = useActivityTracker();
  const [currentExercise, setCurrentExercise] = useState<ExerciseType | null>(null);
  const [score, setScore] = useState(0);
  const [total, setTotal] = useState(0);
  const [round, setRound] = useState(0);
  const answerLocked = useRef(false);
  const backToMenu = () => { answerLocked.current = false; setCurrentExercise(null); };

  const reward = (msg: string) => {
    addStars(1, "math", true);
    setScore((s) => s + 1);
    speak(t("Правильно!", "That’s right!"), language === "en" ? "en-US" : "ru-RU");
    toast({ title: msg + " 🎉", description: t("+1 ⭐ и 🎟️ билет!", "+1 ⭐ and a 🎟️ ticket!") });
  };

  const wrong = (correct: string) => {
    speak(t("Попробуй ещё раз!", "Try again!"), language === "en" ? "en-US" : "ru-RU");
    toast({ title: t("Подумай ещё 💪", "Try again 💪"), description: t(`Правильно: ${correct}`, `Correct answer: ${correct}`), variant: "destructive" });
  };

  const handle = (ok: boolean, correct: string, ex: string) => {
    if (answerLocked.current) return;
    answerLocked.current = true;
    setTotal((t) => t + 1);
    if (ok) {
      reward(t("Молодец", "Well done"));
      logCorrectAnswer({ section: "math", level: 3, exercise: ex });
    } else {
      wrong(correct);
      logWrongAnswer({ section: "math", level: 3, exercise: ex, correct });
    }
    setTimeout(() => { answerLocked.current = false; setRound((r) => r + 1); }, 1300);
  };

  const exercises = [
    { type: "count20" as ExerciseType, title: t("Счёт до 20", "Count to twenty"), description: t("Десятки и единицы", "Tens and ones"), emoji: "🔢" },
    { type: "problems" as ExerciseType, title: t("Решаем задачи", "Solve word problems"), description: t("Сложение и вычитание", "Addition and subtraction"), emoji: "📝" },
    { type: "measurement" as ExerciseType, title: t("Измеряем", "Measuring"), description: t("Длина и размер", "Length and size"), emoji: "📏" },
    { type: "charts" as ExerciseType, title: t("Графики", "Graphs"), description: t("Простые диаграммы", "Simple charts"), emoji: "📊" },
    { type: "doubles" as ExerciseType, title: t("Удвоение", "Doubling"), description: t("Сколько станет вдвое?", "What’s twice the number?"), emoji: "✖️" },
    { type: "missing" as ExerciseType, title: t("Найди пропуск", "Find the missing number"), description: t("Какого числа не хватает?", "What number is missing?"), emoji: "❓" },
  ];

  const count20Data = useMemo(() => {
    if (currentExercise !== "count20") return null;
    const n = Math.floor(Math.random() * 20) + 1;
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    const opts = new Set<number>([n]);
    while (opts.size < 4) opts.add(Math.max(1, Math.min(20, n + Math.floor(Math.random() * 7) - 3)));
    return { n, tens, ones, opts: [...opts].sort(() => Math.random() - 0.5) };
  }, [currentExercise, round]);

  const problemsData = useMemo(() => {
    if (currentExercise !== "problems") return null;
    const a = Math.floor(Math.random() * 6) + 2;
    const b = Math.floor(Math.random() * 5) + 1;
    const add = Math.random() > 0.5;
    const subjects = [
      { name: t("морковок у зайки", "carrots for the bunny"), emoji: "🥕" },
      { name: t("яблок в корзинке", "apples in the basket"), emoji: "🍎" },
      { name: t("цветов в саду", "flowers in the garden"), emoji: "🌸" },
    ];
    const s = subjects[Math.floor(Math.random() * subjects.length)];
    const story = add
      ? t(`Было ${a} ${s.name}, добавили ещё ${b}. Сколько стало?`, `There were ${a} ${s.name}. We added ${b} more. How many are there now?`)
      : t(`Было ${a + b} ${s.name}, ${b} забрали. Сколько осталось?`, `There were ${a + b} ${s.name}. We took ${b} away. How many are left?`);
    const ans = add ? a + b : a;
    const opts = new Set<number>([ans]);
    while (opts.size < 4) opts.add(Math.max(1, ans + Math.floor(Math.random() * 5) - 2));
    return { story, ans, opts: [...opts].sort(() => Math.random() - 0.5), s };
  }, [currentExercise, round]);

  const measurementData = useMemo(() => {
    if (currentExercise !== "measurement") return null;
    const modes = [
      { q: t("Что длиннее?", "Which is longer?"), items: [{ e: "🚂", v: 5 }, { e: "🚗", v: 2 }, { e: "✏️", v: 1 }] },
      { q: t("Что тяжелее?", "Which is heavier?"), items: [{ e: "🐘", v: 5 }, { e: "🐈", v: 2 }, { e: "🐭", v: 1 }] },
      { q: t("Что выше?", "Which is taller?"), items: [{ e: "🌳", v: 5 }, { e: "🌷", v: 2 }, { e: "🍄", v: 1 }] },
    ];
    const m = modes[Math.floor(Math.random() * modes.length)];
    const shuffled = [...m.items].sort(() => Math.random() - 0.5);
    const max = Math.max(...shuffled.map((x) => x.v));
    return { q: m.q, items: shuffled, correctEmoji: shuffled.find((x) => x.v === max)!.e };
  }, [currentExercise, round]);

  const chartsData = useMemo(() => {
    if (currentExercise !== "charts") return null;
    const labels = ["🍎", "🍌", "🍇"];
    const values = labels.map(() => Math.floor(Math.random() * 5) + 1);
    const maxIdx = values.indexOf(Math.max(...values));
    return { labels, values, correct: labels[maxIdx] };
  }, [currentExercise, round]);

  const doublesData = useMemo(() => {
    if (currentExercise !== "doubles") return null;
    const n = Math.floor(Math.random() * 9) + 1;
    const ans = n * 2;
    const opts = new Set<number>([ans]);
    while (opts.size < 4) opts.add(Math.max(1, Math.min(20, ans + Math.floor(Math.random() * 7) - 3)));
    return { n, ans, opts: [...opts].sort(() => Math.random() - 0.5) };
  }, [currentExercise, round]);

  const missingData = useMemo(() => {
    if (currentExercise !== "missing") return null;
    const a = Math.floor(Math.random() * 8) + 1;
    const b = Math.floor(Math.random() * 8) + 1;
    const c = a + b;
    const opts = new Set<number>([b]);
    while (opts.size < 4) opts.add(Math.max(1, Math.min(16, b + Math.floor(Math.random() * 7) - 3)));
    return { a, b, c, opts: [...opts].sort(() => Math.random() - 0.5) };
  }, [currentExercise, round]);

  if (!currentExercise) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-background p-4">
        <div className="container mx-auto max-w-4xl">
          <Button variant="ghost" onClick={onBack} className="mb-6">
            <ArrowLeft className="mr-2 h-4 w-4" /> {t("Выбрать уровень", "Choose a level")}
          </Button>
          <div className="text-center mb-8">
            <div className="text-6xl mb-4 animate-bounce-gentle">🧮</div>
            <h1 className="text-4xl font-bold mb-2">{t("Умный математик", "Budding mathematician")}</h1>
            <p className="text-lg text-muted-foreground">{t("5-6 лет", "Ages 5–6")}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exercises.map((ex) => (
              <Card
                key={ex.type}
                className="p-6 cursor-pointer hover:shadow-lg transition-all border-2 border-green-400/30 bg-gradient-to-br from-green-100/50 to-emerald-100/50"
                onClick={() => { answerLocked.current = false; setCurrentExercise(ex.type); }}
              >
                <div className="text-5xl mb-3">{ex.emoji}</div>
                <h3 className="text-xl font-bold mb-1">{ex.title}</h3>
                <p className="text-sm text-muted-foreground">{ex.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ===== Счёт до 20 =====
  if (currentExercise === "count20" && count20Data) {
    const r = count20Data;
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-6">{t("Сколько здесь?", "How many are there?")}</h2>
        <div className="flex flex-col items-center gap-3 mb-6">
          {r.tens > 0 && (
            <div className="flex gap-1 flex-wrap justify-center">
              {[...Array(r.tens)].map((_, i) => (
                <div key={i} className="grid grid-cols-5 gap-0.5 p-2 bg-primary/10 rounded">
                  {[...Array(10)].map((_, j) => (
                    <span key={j} className="text-xl">
                      🟦
                    </span>
                  ))}
                </div>
              ))}
            </div>
          )}
          {r.ones > 0 && (
            <div className="flex gap-1 flex-wrap justify-center text-xl">
              {[...Array(r.ones)].map((_, i) => (
                <span key={i}>🟧</span>
              ))}
            </div>
          )}
        </div>
        <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
          {r.opts.map((o) => (
            <Button
              key={o}
              size="lg"
              className="text-2xl h-16"
              onClick={() => handle(o === r.n, String(r.n), "count20")}
            >
              {o}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  // ===== Задачи =====
  if (currentExercise === "problems" && problemsData) {
    const r = problemsData;
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <div className="text-6xl mb-4">{r.s.emoji}</div>
        <h2 className="text-xl font-semibold mb-2">{r.story}</h2>
        <Button size="sm" variant="outline" onClick={() => speak(r.story)} className="mb-6">
          {t("🔊 Повторить", "🔊 Listen again")}
        </Button>
        <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
          {r.opts.map((o) => (
            <Button
              key={o}
              size="lg"
              className="text-2xl h-16"
              onClick={() => handle(o === r.ans, String(r.ans), "problems")}
            >
              {o}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  // ===== Измерения =====
  if (currentExercise === "measurement" && measurementData) {
    const r = measurementData;
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-6">{r.q}</h2>
        <div className="grid grid-cols-3 gap-4">
          {r.items.map((it, i) => (
            <Button
              key={i}
              variant="outline"
              className="h-32 text-7xl"
              onClick={() => handle(it.e === r.correctEmoji, r.correctEmoji, "measurement")}
            >
              {it.e}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  // ===== Графики =====
  if (currentExercise === "charts" && chartsData) {
    const r = chartsData;
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-6">{t("Чего больше всего?", "Which has the most?")}</h2>
        <div className="flex justify-center gap-6 items-end mb-6 h-48">
          {r.labels.map((l, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <div className="bg-primary rounded-t-lg w-12" style={{ height: `${r.values[i] * 28}px` }} />
              <div className="text-3xl">{l}</div>
              <div className="text-sm text-muted-foreground">{r.values[i]}</div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
          {r.labels.map((l) => (
            <Button
              key={l}
              variant="outline"
              className="h-16 text-4xl"
              onClick={() => handle(l === r.correct, r.correct, "charts")}
            >
              {l}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  // ===== Удвоение =====
  if (currentExercise === "doubles" && doublesData) {
    const r = doublesData;
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-6">{t("Удвой число!", "Double the number!")}</h2>
        <div className="text-6xl font-bold text-primary mb-8">
          {r.n} + {r.n} = ?
        </div>
        <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
          {r.opts.map((o) => (
            <Button
              key={o}
              size="lg"
              className="text-2xl h-16"
              onClick={() => handle(o === r.ans, String(r.ans), "doubles")}
            >
              {o}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  // ===== Найди пропуск =====
  if (currentExercise === "missing" && missingData) {
    const r = missingData;
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-6">{t("Какого числа не хватает?", "What number is missing?")}</h2>
        <div className="text-5xl font-bold text-primary mb-8">
          {r.a} + ❓ = {r.c}
        </div>
        <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
          {r.opts.map((o) => (
            <Button
              key={o}
              size="lg"
              className="text-2xl h-16"
              onClick={() => handle(o === r.b, String(r.b), "missing")}
            >
              {o}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }
  return null;
};
