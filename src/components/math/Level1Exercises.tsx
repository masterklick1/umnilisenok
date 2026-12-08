import { useLanguage } from "@/contexts/LanguageContext";
import { useState, useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Check, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useUserProgress } from "@/hooks/useUserProgress";
import { useActivityTracker } from "@/hooks/useActivityTracker";
import { speak } from "@/lib/sound";

type ExerciseType = "count" | "shapes" | "sort" | "compare" | "colors" | "bigsmall";

interface Level1ExercisesProps {
  onBack: () => void;
}

const SHAPES_LIST = ["circle", "square", "triangle", "star"];
const EMOJI_MAP: Record<string, string> = { 
  circle: "🔵", 
  square: "🟦", 
  triangle: "🔺", 
  star: "⭐" 
};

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
  <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-orange-50 to-background p-4">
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

export const Level1Exercises = ({ onBack }: Level1ExercisesProps) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const { addStars } = useUserProgress();
  const { logCorrectAnswer, logWrongAnswer } = useActivityTracker();
  
  const [currentExercise, setCurrentExercise] = useState<ExerciseType | null>(null);
  const [score, setScore] = useState(0);
  const [total, setTotal] = useState(0);
  const answerLocked = useRef(false);
  const backToMenu = () => { answerLocked.current = false; setCurrentExercise(null); };

  // Кормление
  const [feedingAnimals, setFeedingAnimals] = useState<number>(() => Math.floor(Math.random() * 5) + 1);
  const [selectedCount, setSelectedCount] = useState<number | null>(null);

  // Фигуры
  const [currentShape, setCurrentShape] = useState(() => SHAPES_LIST[Math.floor(Math.random() * SHAPES_LIST.length)]);
  const [shapesRound, setShapesRound] = useState(0);

  // Сортировка
  const [sortRound, setSortRound] = useState(0);
  const [sortClicked, setSortClicked] = useState<number[]>([]);

  // Сравнение
  const [compareRound, setCompareRound] = useState(0);

  // Цвета и размер
  const [colorRound, setColorRound] = useState(0);
  const [bigRound, setBigRound] = useState(0);

  // Начисление звезды и билета за правильный ответ
  const reward = (msg: string) => {
    addStars(1, "math", true); // Передаем true для получения билета 🎟️
    setScore((s) => s + 1);
    speak(t("Правильно! Молодец!", "That’s right! Well done!"), language === "en" ? "en-US" : "ru-RU");
    toast({ title: msg + " 🎉", description: t("+1 ⭐ и +1 🎟️ билет", "+1 ⭐ and +1 🎟️ ticket") });
  };

  const wrong = (correct: string) => {
    speak(t("Попробуй ещё раз!", "Try again!"), language === "en" ? "en-US" : "ru-RU");
    toast({ title: t("Попробуй ещё! 💪", "Try again! 💪"), description: t(`Правильно: ${correct}`, `Correct answer: ${correct}`), variant: "destructive" });
  };

  const exercises = [
    { type: "count" as ExerciseType, title: t("Кормление животных", "Feed the animals"), description: t("Посчитай и покорми всех!", "Count and feed them all!"), emoji: "🍎" },
    { type: "shapes" as ExerciseType, title: t("Найди пару", "Find a match"), description: t("Найди одинаковые фигуры", "Find matching shapes"), emoji: "🔷" },
    { type: "sort" as ExerciseType, title: t("Сортировка", "Sort by size"), description: t("От маленького к большому", "From smallest to biggest"), emoji: "📦" },
    { type: "compare" as ExerciseType, title: t("Больше-меньше", "More or fewer"), description: t("Где больше фруктов?", "Which group has more fruit?"), emoji: "🍊" },
    { type: "colors" as ExerciseType, title: t("Цвета", "Colors"), description: t("Найди такой же цвет", "Find the matching color"), emoji: "🎨" },
    { type: "bigsmall" as ExerciseType, title: t("Большой-маленький", "Big or small"), description: t("Найди по размеру", "Find the right size"), emoji: "🔍" },
  ];

  // Генерация вариантов выбора
  const allShapesOptions = useMemo(() => {
    return [...SHAPES_LIST, ...SHAPES_LIST].sort(() => Math.random() - 0.5);
  }, [shapesRound]);

  const sortSizes = useMemo(() => {
    const arr = [
      { size: 1, label: "🟢", scale: "text-3xl" },
      { size: 2, label: "🟢", scale: "text-5xl" },
      { size: 3, label: "🟢", scale: "text-7xl" },
    ];
    return [...arr].sort(() => Math.random() - 0.5);
  }, [sortRound]);

  const compareRoundData = useMemo(() => {
    const a = Math.floor(Math.random() * 5) + 1;
    let b = Math.floor(Math.random() * 5) + 1;
    while (b === a) b = Math.floor(Math.random() * 5) + 1;
    const fruit = ["🍎", "🍐", "🍊", "🍇", "🍓"][Math.floor(Math.random() * 5)];
    return { a, b, fruit, bigger: a > b ? ("a" as const) : ("b" as const) };
  }, [compareRound]);

  const colorData = useMemo(() => {
    const palette = [
      { name: t("красный", "red"), emoji: "🔴" },
      { name: t("синий", "blue"), emoji: "🔵" },
      { name: t("жёлтый", "yellow"), emoji: "🟡" },
      { name: t("зелёный", "green"), emoji: "🟢" },
      { name: t("оранжевый", "orange"), emoji: "🟠" },
      { name: t("фиолетовый", "purple"), emoji: "🟣" },
    ];
    const target = palette[Math.floor(Math.random() * palette.length)];
    const opts = [...palette].sort(() => Math.random() - 0.5).slice(0, 4);
    if (!opts.find((o) => o.name === target.name)) opts[0] = target;
    return { target, opts: [...opts].sort(() => Math.random() - 0.5) };
  }, [colorRound]);

  const bigData = useMemo(() => {
    const emoji = ["🐘", "🍎", "⭐", "🎈", "🐻", "🚗"][Math.floor(Math.random() * 6)];
    const askBig = Math.random() > 0.5;
    const bigLeft = Math.random() > 0.5;
    return { emoji, askBig, bigLeft };
  }, [bigRound]);

  // ===== Главное меню выборов задач =====
  if (!currentExercise) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-orange-50 to-background p-4">
        <div className="container mx-auto max-w-4xl">
          <Button variant="ghost" onClick={onBack} className="mb-6">
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t("Выбрать уровень", "Choose a level")}
          </Button>
          <div className="text-center mb-8">
            <div className="text-6xl mb-4 animate-bounce-gentle">🐣</div>
            <h1 className="text-4xl font-bold mb-2">{t("Малыш-математик", "Little mathematician")}</h1>
            <p className="text-lg text-muted-foreground">{t("3-4 года", "Ages 3–4")}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exercises.map((ex) => (
              <Card
                key={ex.type}
                className="p-6 cursor-pointer hover:shadow-lg transition-all border-2 border-yellow-400/30 bg-gradient-to-br from-yellow-100/50 to-orange-100/50"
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

  // ===== Кормление =====
  if (currentExercise === "count") {
    const animal = ["🐰", "🐶", "🐱", "🐼", "🐨"][feedingAnimals % 5];
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-4">{t("Посчитай животных и покорми их! 🍎", "Count the animals and feed them! 🍎")}</h2>
        <div className="flex justify-center gap-3 mb-8 text-6xl flex-wrap">
          {Array(feedingAnimals)
            .fill(animal)
            .map((a, i) => (
              <span key={i} className="animate-bounce-gentle" style={{ animationDelay: `${i * 100}ms` }}>
                {a}
              </span>
            ))}
        </div>
        <p className="text-xl mb-6">{t("Сколько яблок нужно?", "How many apples do they need?")}</p>
        <div className="grid grid-cols-5 gap-3 max-w-md mx-auto">
          {[1, 2, 3, 4, 5].map((n) => (
            <Button
              key={n}
              size="lg"
              disabled={selectedCount !== null}
              onClick={() => {
                if (answerLocked.current) return;
                answerLocked.current = true;
                setSelectedCount(n);
                setTotal((t) => t + 1);
                if (n === feedingAnimals) {
                  reward(t("Отлично", "Excellent"));
                  logCorrectAnswer({ section: "math", level: 1, exercise: "counting", answer: n });
                } else {
                  wrong(String(feedingAnimals));
                  logWrongAnswer({ section: "math", level: 1, exercise: "counting", answer: n, correct: feedingAnimals });
                }
                setTimeout(() => {
                  answerLocked.current = false;
                  setSelectedCount(null);
                  setFeedingAnimals(Math.floor(Math.random() * 5) + 1);
                }, 1500);
              }}
              className={`text-2xl h-16 ${selectedCount === n && n === feedingAnimals ? "bg-green-500" : selectedCount === n ? "bg-red-500" : ""}`}
            >
              {n}
              {selectedCount === n && n === feedingAnimals && <Check className="ml-1" />}
              {selectedCount === n && n !== feedingAnimals && <X className="ml-1" />}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  // ===== Фигуры =====
  if (currentExercise === "shapes") {
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-6">{t("Найди такую же фигуру", "Find the matching shape")}</h2>
        <div className="text-8xl mb-8">{EMOJI_MAP[currentShape]}</div>
        <div className="grid grid-cols-4 gap-4 max-w-2xl mx-auto">
          {allShapesOptions.map((s, i) => (
            <Button
              key={i}
              size="lg"
              className="text-6xl h-24"
              onClick={() => {
                if (answerLocked.current) return;
                answerLocked.current = true;
                setTotal((t) => t + 1);
                if (s === currentShape) {
                  reward(t("Правильно", "Correct"));
                  logCorrectAnswer({ section: "math", level: 1, exercise: "shapes", shape: s });
                } else {
                  wrong(EMOJI_MAP[currentShape]);
                  logWrongAnswer({ section: "math", level: 1, exercise: "shapes", shape: s, correct: currentShape });
                }
                setTimeout(() => {
                  answerLocked.current = false;
                  setCurrentShape(SHAPES_LIST[Math.floor(Math.random() * SHAPES_LIST.length)]);
                  setShapesRound((r) => r + 1);
                }, 1000);
              }}
            >
              {EMOJI_MAP[s]}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  // ===== Сортировка =====
  if (currentExercise === "sort") {
    const nextNeeded = sortClicked.length + 1;

    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-2">{t("Разложи от маленького к большому", "Sort from smallest to biggest")}</h2>
        <p className="text-muted-foreground mb-6">{t("Нажми сначала на самый маленький", "Tap the smallest one first")}</p>
        <div className="flex justify-center gap-6 items-end mb-6 min-h-[160px]">
          {sortSizes.map((s, idx) => {
            const clickedIdx = sortClicked.indexOf(s.size);
            return (
              <button
                key={idx}
                disabled={clickedIdx >= 0}
                onClick={() => {
                  if (answerLocked.current) return;
                  if (s.size === nextNeeded) {
                    const next = [...sortClicked, s.size];
                    setSortClicked(next);
                    if (next.length === 3) {
                      if (answerLocked.current) return;
                      answerLocked.current = true;
                      reward(t("Молодец", "Well done"));
                      setTotal((t) => t + 1);
                      logCorrectAnswer({ section: "math", level: 1, exercise: "sort" });
                      setTimeout(() => {
                        answerLocked.current = false;
                        setSortClicked([]);
                        setSortRound((r) => r + 1);
                      }, 1500);
                    }
                  } else {
                    if (answerLocked.current) return;
                    answerLocked.current = true;
                    setTotal((t) => t + 1);
                    wrong(t("сначала меньший", "start with the smaller one"));
                    logWrongAnswer({ section: "math", level: 1, exercise: "sort" });
                    setTimeout(() => { answerLocked.current = false; }, 900);
                    setSortClicked([]);
                  }
                }}
                className={`${s.scale} transition-all ${clickedIdx >= 0 ? "opacity-30" : "hover:scale-110"}`}
              >
                {s.label}
                {clickedIdx >= 0 && <div className="text-base font-bold text-primary">{clickedIdx + 1}</div>}
              </button>
            );
          })}
        </div>
      </Wrapper>
    );
  }

  // ===== Сравнение =====
  if (currentExercise === "compare") {
    const round = compareRoundData;

    const pick = (side: "a" | "b") => {
      if (answerLocked.current) return;
      answerLocked.current = true;
      setTotal((t) => t + 1);
      if (side === round.bigger) {
        reward(t("Точно", "Exactly"));
        logCorrectAnswer({ section: "math", level: 1, exercise: "compare" });
      } else {
        wrong(t(`Группа ${round.bigger === "a" ? "слева" : "справа"}`, `The group on the ${round.bigger === "a" ? "left" : "right"}`));
        logWrongAnswer({ section: "math", level: 1, exercise: "compare" });
      }
      setTimeout(() => { answerLocked.current = false; setCompareRound((r) => r + 1); }, 1200);
    };

    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-6">{t("Где фруктов больше?", "Which group has more fruit?")}</h2>
        <div className="grid grid-cols-2 gap-4">
          {(["a", "b"] as const).map((side) => (
            <button
              key={side}
              onClick={() => pick(side)}
              className="p-6 rounded-2xl border-4 border-yellow-400/40 bg-yellow-50 hover:bg-yellow-100 transition-all"
            >
              <div className="text-4xl flex flex-wrap gap-1 justify-center">
                {Array(round[side])
                  .fill(round.fruit)
                  .map((f, i) => (
                    <span key={i}>{f}</span>
                  ))}
              </div>
              <div className="text-sm text-muted-foreground mt-3">{t("Нажми, если здесь больше", "Tap here if this group has more")}</div>
            </button>
          ))}
        </div>
      </Wrapper>
    );
  }

  // ===== Цвета =====
  if (currentExercise === "colors") {
    const r = colorData;
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-4">
          {t("Найди цвет:", "Find the color:")} <span className="text-primary">{r.target.name}</span>
        </h2>
        <div className="text-8xl mb-8">{r.target.emoji}</div>
        <div className="grid grid-cols-4 gap-4 max-w-md mx-auto">
          {r.opts.map((o, i) => (
            <Button
              key={i}
              size="lg"
              variant="outline"
              className="text-6xl h-20"
              onClick={() => {
                if (answerLocked.current) return;
                answerLocked.current = true;
                setTotal((t) => t + 1);
                if (o.name === r.target.name) {
                  reward(t("Верно", "Correct"));
                  logCorrectAnswer({ section: "math", level: 1, exercise: "colors", color: o.name });
                } else {
                  wrong(r.target.name);
                  logWrongAnswer({ section: "math", level: 1, exercise: "colors", color: o.name, correct: r.target.name });
                }
                setTimeout(() => { answerLocked.current = false; setColorRound((x) => x + 1); }, 1200);
              }}
            >
              {o.emoji}
            </Button>
          ))}
        </div>
      </Wrapper>
    );
  }

  // ===== Большой-маленький =====
  if (currentExercise === "bigsmall") {
    const r = bigData;
    const sizes = r.bigLeft ? ["text-8xl", "text-3xl"] : ["text-3xl", "text-8xl"];
    const bigSide = r.bigLeft ? "left" : "right";
    const pick = (side: "left" | "right") => {
      if (answerLocked.current) return;
      answerLocked.current = true;
      setTotal((t) => t + 1);
      const pickedBig = side === bigSide;
      const ok = pickedBig === r.askBig;
      if (ok) {
        reward(t("Правильно", "Correct"));
        logCorrectAnswer({ section: "math", level: 1, exercise: "bigsmall" });
      } else {
        wrong(r.askBig ? t("большой", "big") : t("маленький", "small"));
        logWrongAnswer({ section: "math", level: 1, exercise: "bigsmall" });
      }
      setTimeout(() => { answerLocked.current = false; setBigRound((x) => x + 1); }, 1200);
    };
    return (
      <Wrapper score={score} total={total} onBack={backToMenu}>
        <h2 className="text-2xl font-bold mb-8">{t("Нажми", "Tap")} {r.askBig ? t("БОЛЬШОЙ", "BIG") : t("МАЛЕНЬКИЙ", "SMALL")}</h2>
        <div className="grid grid-cols-2 gap-6 items-center max-w-md mx-auto">
          {(["left", "right"] as const).map((side, i) => (
            <button
              key={side}
              onClick={() => pick(side)}
              className={`${sizes[i]} p-6 rounded-2xl bg-muted hover:bg-primary/10 transition-all flex items-center justify-center min-h-[160px]`}
            >
              {r.emoji}
            </button>
          ))}
        </div>
      </Wrapper>
    );
  }

  return null;
};
