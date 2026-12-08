import { useLanguage } from "@/contexts/LanguageContext";
import { useState, useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useUserProgress } from "@/hooks/useUserProgress";
import { useActivityTracker } from "@/hooks/useActivityTracker";
import { speak } from "@/lib/sound";

type ExerciseType = "abacus" | "building" | "3dshapes" | "patterns" | "neighbors" | "comparenum";

interface Level2ExercisesProps {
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
  <div className="min-h-screen bg-gradient-to-br from-blue-50 via-cyan-50 to-background p-4">
    <div className="container mx-auto max-w-4xl">
      <div className="flex justify-between items-center mb-6">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t("Назад", "Back")}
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

export const Level2Exercises = ({ onBack }: Level2ExercisesProps) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const { addStars } = useUserProgress();
  const { logCorrectAnswer, logWrongAnswer } = useActivityTracker();
  const [currentExercise, setCurrentExercise] = useState<ExerciseType | null>(null);
  const [score, setScore] = useState(0);
  const [total, setTotal] = useState(0);
  const answerLocked = useRef(false);
  const backToMenu = () => { answerLocked.current = false; setCurrentExercise(null); };

  const [abacusNumber, setAbacusNumber] = useState(Math.floor(Math.random() * 10) + 1);
  const [buildingProblem, setBuildingProblem] = useState(generateBuildingProblem());
  const [shape3dRound, setShape3dRound] = useState(0);
  const [patternRound, setPatternRound] = useState(0);
  const [neighborRound, setNeighborRound] = useState(0);
  const [compareNumRound, setCompareNumRound] = useState(0);

  function generateBuildingProblem() {
    const n1 = Math.floor(Math.random() * 5) + 1;
    const n2 = Math.floor(Math.random() * 5) + 1;
    const add = Math.random() > 0.5;
    if (add) return { question: `${n1} + ${n2}`, answer: n1 + n2 };
    const lg = Math.max(n1, n2),
      sm = Math.min(n1, n2);
    return { question: `${lg} - ${sm}`, answer: lg - sm };
  }

  const reward = (msg: string) => {
    addStars(1, "math");
    setScore((s) => s + 1);
    speak(t("Правильно!", "That’s right!"), language === "en" ? "en-US" : "ru-RU");
    toast({ title: msg + " 🎉", description: "+1 ⭐" });
  };

  const wrong = (correct: string) => {
    speak(t("Попробуй ещё раз!", "Try again!"), language === "en" ? "en-US" : "ru-RU");
    toast({ title: t("Попробуй ещё! 💪", "Try again! 💪"), description: t(`Правильно: ${correct}`, `Correct answer: ${correct}`), variant: "destructive" });
  };

  const checkAnswer = (selected: number, correct: number) => {
    if (answerLocked.current) return;
    answerLocked.current = true;
    setTotal((t) => t + 1);
    if (selected === correct) {
      reward(t("Молодец", "Well done"));
      logCorrectAnswer({ section: "math", level: 2, answer: selected });
    } else {
      wrong(String(correct));
      logWrongAnswer({ section: "math", level: 2, answer: selected, correct });
    }
  };

  const exercises = [
    { type: "abacus" as ExerciseType, title: t("Счёты-абак", "Abacus"), description: t("Считаем до 10 вместе", "Count to ten together"), emoji: "🧮" },
    { type: "building" as ExerciseType, title: t("Строим домики", "Build houses"), description: t("Сложение и вычитание", "Addition and subtraction"), emoji: "🏗️" },
    { type: "3dshapes" as ExerciseType, title: t("Объёмные фигуры", "3D shapes"), description: t("Куб, шар, пирамида", "Cube, sphere and pyramid"), emoji: "🎲" },
    { type: "patterns" as ExerciseType, title: t("Узоры", "Patterns"), description: t("Найди закономерность", "Find the pattern"), emoji: "🔢" },
    { type: "neighbors" as ExerciseType, title: t("Соседи числа", "Number neighbors"), description: t("Что идёт после?", "What comes next?"), emoji: "🔢" },
    { type: "comparenum" as ExerciseType, title: t("Сравни числа", "Compare numbers"), description: t("Где число больше?", "Which number is bigger?"), emoji: "⚖️" },
  ];

  const shapes3d = useMemo(() => {
    const all = [
      { name: t("куб", "cube"), emoji: "🎲" },
      { name: t("шар", "sphere"), emoji: "⚽" },
      { name: t("пирамида", "pyramid"), emoji: "🔺" },
      { name: t("цилиндр", "cylinder"), emoji: "🥫" },
    ];
    const target = all[Math.floor(Math.random() * all.length)];
    const opts = [...all].sort(() => Math.random() - 0.5);
    return { target, opts };
  }, [shape3dRound]);

  const pattern = useMemo(() => {
    const palette = ["🔴", "🔵", "🟡", "🟢"];
    const [a, b] = [palette[Math.floor(Math.random() * 4)], palette[Math.floor(Math.random() * 4)]];
    const seq = [a, b, a, b, a];
    const next = b;
    const opts = [...new Set([next, ...palette])].slice(0, 4).sort(() => Math.random() - 0.5);
    return { seq, next, opts };
  }, [patternRound]);

  const neighborData = useMemo(() => {
    const n = Math.floor(Math.random() * 9) + 1;
    return { n, ans: n + 1 };
  }, [neighborRound]);

  const compareNumData = useMemo(() => {
    const a = Math.floor(Math.random() * 10) + 1;
    let b = Math.floor(Math.random() * 10) + 1;
    while (b === a) b = Math.floor(Math.random() * 10) + 1;
    return { a, b, bigger: a > b ? ("a" as const) : ("b" as const) };
  }, [compareNumRound]);

  if (!currentExercise) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-cyan-50 to-background p-4">
        <div className="container mx-auto max-w-4xl">
          <Button variant="ghost" onClick={onBack} className="mb-6">
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t("Выбрать уровень", "Choose a level")}
          </Button>
          <div className="text-center mb-8">
            <div className="text-6xl mb-4 animate-bounce-gentle">🎯</div>
            <h1 className="text-4xl font-bold mb-2">{t("Юный математик", "Young mathematician")}</h1>
            <p className="text-lg text-muted-foreground">{t("4-5 лет", "Ages 4–5")}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exercises.map((ex) => (
              <Card
                key={ex.type}
                className="p-6 cursor-pointer hover:shadow-lg transition-all border-2 border-blue-400/30 bg-gradient-to-br from-blue-100/50 to-cyan-100/50"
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

  if (currentExercise === "abacus") {
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-6">{t("Посчитай шарики на абаке!", "Count the beads on the abacus!")}</h2>
        <div className="flex justify-center gap-1 mb-8 text-4xl flex-wrap max-w-md mx-auto">
          {[...Array(abacusNumber)].map((_, i) => (
            <span key={i}>🟠</span>
          ))}
        </div>
        <div className="grid grid-cols-5 gap-3 max-w-md mx-auto">
          {[...Array(10)].map((_, i) => (
            <Button
              key={i}
              size="lg"
              className="text-2xl h-16"
              onClick={() => {
                if (answerLocked.current) return;
                checkAnswer(i + 1, abacusNumber);
                setTimeout(() => { answerLocked.current = false; setAbacusNumber(Math.floor(Math.random() * 10) + 1); }, 1200);
              }}
            >
              {i + 1}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  if (currentExercise === "building") {
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-6">{t("Строим домики!", "Let’s build houses!")}</h2>
        <div className="text-6xl mb-8">{buildingProblem.question} = ?</div>
        <div className="grid grid-cols-5 gap-3 max-w-md mx-auto">
          {[...Array(10)].map((_, i) => (
            <Button
              key={i}
              size="lg"
              className="text-2xl h-16"
              onClick={() => {
                if (answerLocked.current) return;
                checkAnswer(i + 1, buildingProblem.answer);
                setTimeout(() => { answerLocked.current = false; setBuildingProblem(generateBuildingProblem()); }, 1500);
              }}
            >
              {i + 1}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  if (currentExercise === "3dshapes") {
    const shapes3dData = shapes3d;

    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-6">
          {t("Найди фигуру:", "Find the shape:")} <span className="text-primary">{shapes3dData.target.name}</span>
        </h2>
        <Button size="sm" variant="outline" onClick={() => speak(t(`Найди ${shapes3dData.target.name}`, `Find the ${shapes3dData.target.name}`), language === "en" ? "en-US" : "ru-RU")} className="mb-6">
          {t("🔊 Повторить", "🔊 Listen again")}
        </Button>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {shapes3dData.opts.map((s, i) => (
            <Button
              key={i}
              className="h-32 text-7xl"
              variant="outline"
              onClick={() => {
                if (answerLocked.current) return;
                answerLocked.current = true;
                setTotal((t) => t + 1);
                if (s.name === shapes3dData.target.name) {
                  reward(t("Точно", "Exactly"));
                  logCorrectAnswer({ section: "math", level: 2, exercise: "3dshapes", shape: s.name });
                } else {
                  wrong(shapes3dData.target.name);
                  logWrongAnswer({
                    section: "math",
                    level: 2,
                    exercise: "3dshapes",
                    shape: s.name,
                    correct: shapes3dData.target.name,
                  });
                }
                setTimeout(() => { answerLocked.current = false; setShape3dRound((r) => r + 1); }, 1200);
              }}
            >
              {s.emoji}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  if (currentExercise === "patterns") {
    const patternData = pattern;

    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-6">{t("Что дальше в узоре?", "What comes next in the pattern?")}</h2>
        <div className="flex justify-center gap-2 mb-8 text-5xl">
          {patternData.seq.map((c, i) => (
            <span key={i}>{c}</span>
          ))}
          <span className="text-muted-foreground">?</span>
        </div>
        <div className="grid grid-cols-4 gap-4 max-w-md mx-auto">
          {patternData.opts.map((c, i) => (
            <Button
              key={i}
              className="h-20 text-4xl"
              variant="outline"
              onClick={() => {
                if (answerLocked.current) return;
                answerLocked.current = true;
                setTotal((t) => t + 1);
                if (c === patternData.next) {
                  reward(t("Точно", "Exactly"));
                  logCorrectAnswer({ section: "math", level: 2, exercise: "patterns" });
                } else {
                  wrong(patternData.next);
                  logWrongAnswer({ section: "math", level: 2, exercise: "patterns", correct: patternData.next });
                }
                setTimeout(() => { answerLocked.current = false; setPatternRound((r) => r + 1); }, 1200);
              }}
            >
              {c}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  if (currentExercise === "neighbors") {
    const r = neighborData;
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-6">{t("Какое число идёт после", "What number comes after")} {r.n}?</h2>
        <div className="text-6xl mb-8">{r.n} → ?</div>
        <div className="grid grid-cols-5 gap-3 max-w-md mx-auto">
          {[...Array(10)].map((_, i) => (
            <Button
              key={i}
              size="lg"
              className="text-2xl h-16"
              onClick={() => {
                if (answerLocked.current) return;
                checkAnswer(i + 1, r.ans);
                setTimeout(() => { answerLocked.current = false; setNeighborRound((x) => x + 1); }, 1200);
              }}
            >
              {i + 1}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  if (currentExercise === "comparenum") {
    const r = compareNumData;
    const pick = (side: "a" | "b") => {
      if (answerLocked.current) return;
      answerLocked.current = true;
      setTotal((t) => t + 1);
      if (side === r.bigger) {
        reward(t("Верно", "Correct"));
        logCorrectAnswer({ section: "math", level: 2, exercise: "comparenum" });
      } else {
        wrong(String(r[r.bigger]));
        logWrongAnswer({ section: "math", level: 2, exercise: "comparenum" });
      }
      setTimeout(() => { answerLocked.current = false; setCompareNumRound((x) => x + 1); }, 1200);
    };
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-8">{t("Где число больше?", "Which number is bigger?")}</h2>
        <div className="grid grid-cols-2 gap-6 max-w-md mx-auto">
          {(["a", "b"] as const).map((side) => (
            <button
              key={side}
              onClick={() => pick(side)}
              className="text-6xl font-bold p-8 rounded-2xl bg-blue-100 hover:bg-blue-200 transition-all"
            >
              {r[side]}
            </button>
          ))}
        </div>
      </Wrapper>
    );
  }

  return null;
};
