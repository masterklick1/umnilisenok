import { useLanguage } from "@/contexts/LanguageContext";
import { useState, useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useUserProgress } from "@/hooks/useUserProgress";
import { useActivityTracker } from "@/hooks/useActivityTracker";
import { speak } from "@/lib/sound";

type ExerciseType = "count100" | "multiplication" | "puzzles" | "spatial" | "division" | "addbig";

interface Level4ExercisesProps {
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
  <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-background p-4">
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

export const Level4Exercises = ({ onBack }: Level4ExercisesProps) => {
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
    speak(t("Подумай ещё раз!", "Think again!"), language === "en" ? "en-US" : "ru-RU");
    toast({ title: t("Подумай ещё 💪", "Try again 💪"), description: t(`Правильно: ${correct}`, `Correct answer: ${correct}`), variant: "destructive" });
  };

  const handle = (ok: boolean, correct: string, ex: string) => {
    if (answerLocked.current) return;
    answerLocked.current = true;
    setTotal((t) => t + 1);
    if (ok) {
      reward(t("Отлично", "Excellent"));
      logCorrectAnswer({ section: "math", level: 4, exercise: ex });
    } else {
      wrong(correct);
      logWrongAnswer({ section: "math", level: 4, exercise: ex, correct });
    }
    setTimeout(() => { answerLocked.current = false; setRound((r) => r + 1); }, 1300);
  };

  const exercises = [
    { type: "count100" as ExerciseType, title: t("Счёт до 100", "Count to one hundred"), description: t("Чётные и нечётные", "Even and odd numbers"), emoji: "💯" },
    { type: "multiplication" as ExerciseType, title: t("Умножение", "Multiplication"), description: t("Группы одинаковых", "Equal groups"), emoji: "✖️" },
    { type: "puzzles" as ExerciseType, title: t("Головоломки", "Puzzles"), description: t("Что дальше?", "What comes next?"), emoji: "🧩" },
    { type: "spatial" as ExerciseType, title: t("Пространство", "Spatial puzzles"), description: t("Зеркальные фигуры", "Mirror images"), emoji: "🎲" },
    { type: "division" as ExerciseType, title: t("Деление", "Division"), description: t("Раздели поровну", "Share equally"), emoji: "➗" },
    { type: "addbig" as ExerciseType, title: t("Сложение до 100", "Addition to one hundred"), description: t("Складываем большие числа", "Add larger numbers"), emoji: "➕" },
  ];

  const count100Data = useMemo(() => {
    if (currentExercise !== "count100") return null;
    const n = Math.floor(Math.random() * 99) + 1;
    return { n, even: n % 2 === 0 };
  }, [currentExercise, round]);

  const multiplicationData = useMemo(() => {
    if (currentExercise !== "multiplication") return null;
    const a = Math.floor(Math.random() * 4) + 2;
    const b = Math.floor(Math.random() * 4) + 2;
    const emoji = ["🍓", "⭐", "🍎", "🌸"][Math.floor(Math.random() * 4)];
    const ans = a * b;
    const opts = new Set<number>([ans]);
    while (opts.size < 4) opts.add(Math.max(1, ans + Math.floor(Math.random() * 7) - 3));
    return { a, b, ans, emoji, opts: [...opts].sort(() => Math.random() - 0.5) };
  }, [currentExercise, round]);

  const puzzlesData = useMemo(() => {
    if (currentExercise !== "puzzles") return null;
    const start = Math.floor(Math.random() * 5) + 1;
    const step = [1, 2, 2, 3, 5][Math.floor(Math.random() * 5)];
    const seq = [start, start + step, start + 2 * step, start + 3 * step];
    const next = start + 4 * step;
    const opts = new Set<number>([next]);
    while (opts.size < 4) opts.add(Math.max(0, next + Math.floor(Math.random() * 7) - 3));
    return { seq, next, opts: [...opts].sort(() => Math.random() - 0.5) };
  }, [currentExercise, round]);

  const spatialData = useMemo(() => {
    if (currentExercise !== "spatial") return null;
    const figures = ["🐶", "🚗", "🌳", "⭐", "🎈"];
    const target = figures[Math.floor(Math.random() * figures.length)];
    const opts = [...figures].sort(() => Math.random() - 0.5).slice(0, 4);
    if (!opts.includes(target)) opts[0] = target;
    return { target, opts: opts.sort(() => Math.random() - 0.5) };
  }, [currentExercise, round]);

  const divisionData = useMemo(() => {
    if (currentExercise !== "division") return null;
    const a = Math.floor(Math.random() * 4) + 2;
    const b = Math.floor(Math.random() * 4) + 2;
    const c = a * b;
    const ans = b;
    const opts = new Set<number>([ans]);
    while (opts.size < 4) opts.add(Math.max(1, Math.min(12, ans + Math.floor(Math.random() * 5) - 2)));
    return { a, c, ans, opts: [...opts].sort(() => Math.random() - 0.5) };
  }, [currentExercise, round]);

  const addbigData = useMemo(() => {
    if (currentExercise !== "addbig") return null;
    const a = (Math.floor(Math.random() * 8) + 1) * 10 + Math.floor(Math.random() * 10);
    const b = Math.floor(Math.random() * (99 - a)) + 1;
    const ans = a + b;
    const opts = new Set<number>([ans]);
    while (opts.size < 4) opts.add(Math.max(1, Math.min(100, ans + Math.floor(Math.random() * 11) - 5)));
    return { a, b, ans, opts: [...opts].sort(() => Math.random() - 0.5) };
  }, [currentExercise, round]);

  if (!currentExercise) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-background p-4">
        <div className="container mx-auto max-w-4xl">
          <Button variant="ghost" onClick={onBack} className="mb-6">
            <ArrowLeft className="mr-2 h-4 w-4" /> {t("Выбрать уровень", "Choose a level")}
          </Button>
          <div className="text-center mb-8">
            <div className="text-6xl mb-4 animate-bounce-gentle">🎓</div>
            <h1 className="text-4xl font-bold mb-2">{t("Мастер чисел", "Number master")}</h1>
            <p className="text-lg text-muted-foreground">{t("6-7 лет", "Ages 6–7")}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exercises.map((ex) => (
              <Card
                key={ex.type}
                className="p-6 cursor-pointer hover:shadow-lg transition-all border-2 border-purple-400/30 bg-gradient-to-br from-purple-100/50 to-pink-100/50"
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

  // ===== Чётные/нечётные =====
  if (currentExercise === "count100" && count100Data) {
    const r = count100Data;
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-xl font-semibold mb-3">{t("Это число чётное или нечётное?", "Is this number even or odd?")}</h2>
        <div className="text-8xl font-bold text-primary mb-8">{r.n}</div>
        <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
          <Button
            size="lg"
            className="h-20 text-2xl"
            onClick={() => handle(r.even, r.even ? t("чётное", "even") : t("нечётное", "odd"), "count100")}
          >
            {t("Чётное", "Even")}
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="h-20 text-2xl"
            onClick={() => handle(!r.even, r.even ? t("чётное", "even") : t("нечётное", "odd"), "count100")}
          >
            {t("Нечётное", "Odd")}
          </Button>
        </div>
      </Wrapper>
    );
  }

  // ===== Умножение через группы =====
  if (currentExercise === "multiplication" && multiplicationData) {
    const r = multiplicationData;
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-xl font-semibold mb-4">
          {r.a} {t("групп(ы) по", "groups of")} {r.b} = ?
        </h2>
        <div className="flex flex-col items-center gap-2 mb-6">
          {[...Array(r.a)].map((_, i) => (
            <div key={i} className="flex gap-1 text-3xl">
              {[...Array(r.b)].map((_, j) => (
                <span key={j}>{r.emoji}</span>
              ))}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
          {r.opts.map((o) => (
            <Button
              key={o}
              size="lg"
              className="text-2xl h-16"
              onClick={() => handle(o === r.ans, String(r.ans), "multiplication")}
            >
              {o}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  // ===== Головоломки (числовая последовательность) =====
  if (currentExercise === "puzzles" && puzzlesData) {
    const r = puzzlesData;
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-xl font-semibold mb-6">{t("Какое число продолжит ряд?", "Which number comes next?")}</h2>
        <div className="flex justify-center gap-3 mb-8 text-4xl font-bold">
          {r.seq.map((n, i) => (
            <span key={i} className="px-3 py-2 bg-primary/10 rounded-lg">
              {n}
            </span>
          ))}
          <span className="text-muted-foreground px-3 py-2">?</span>
        </div>
        <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
          {r.opts.map((o) => (
            <Button
              key={o}
              size="lg"
              className="text-2xl h-16"
              onClick={() => handle(o === r.next, String(r.next), "puzzles")}
            >
              {o}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  // ===== Пространство (зеркало) =====
  if (currentExercise === "spatial" && spatialData) {
    const r = spatialData;
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-xl font-semibold mb-4">{t("Найди такую же фигуру в зеркале", "Find the matching reflection")}</h2>
        <div className="flex justify-center items-center gap-4 mb-6">
          <span className="text-7xl">{r.target}</span>
          <span className="text-3xl text-muted-foreground">🪞</span>
          <span className="text-7xl scale-x-[-1] inline-block">{r.target}</span>
        </div>
        <p className="text-muted-foreground mb-4">{t("Найди фигуру, которую видишь в зеркале", "Find the shape you see in the mirror")}</p>
        <div className="grid grid-cols-4 gap-4 max-w-xl mx-auto">
          {r.opts.map((o, i) => (
            <Button
              key={i}
              variant="outline"
              className="h-24 text-6xl"
              onClick={() => handle(o === r.target, r.target, "spatial")}
            >
              {o}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  // ===== Деление =====
  if (currentExercise === "division" && divisionData) {
    const r = divisionData;
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-xl font-semibold mb-4">{t("Раздели поровну", "Share equally")}</h2>
        <div className="text-6xl font-bold text-primary mb-8">
          {r.c} ÷ {r.a} = ?
        </div>
        <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
          {r.opts.map((o) => (
            <Button
              key={o}
              size="lg"
              className="text-2xl h-16"
              onClick={() => handle(o === r.ans, String(r.ans), "division")}
            >
              {o}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  // ===== Сложение больших чисел =====
  if (currentExercise === "addbig" && addbigData) {
    const r = addbigData;
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-xl font-semibold mb-4">{t("Посчитай сумму", "Work out the sum")}</h2>
        <div className="text-6xl font-bold text-primary mb-8">
          {r.a} + {r.b} = ?
        </div>
        <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
          {r.opts.map((o) => (
            <Button
              key={o}
              size="lg"
              className="text-2xl h-16"
              onClick={() => handle(o === r.ans, String(r.ans), "addbig")}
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
