import { useLanguage } from "@/contexts/LanguageContext";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Lock } from "lucide-react";
import { useHasFullAccess } from "@/lib/use-has-full-access";
import { useActivityTracker } from "@/hooks/useActivityTracker";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { Level1Exercises } from "@/components/math/Level1Exercises";
import { Level2Exercises } from "@/components/math/Level2Exercises";
import { Level3Exercises } from "@/components/math/Level3Exercises";
import { Level4Exercises } from "@/components/math/Level4Exercises";
import { MathCurriculumExplorer } from "@/components/math/MathCurriculumExplorer";
import type { MathExerciseType } from "@/hooks/useSecureMathSession";

const levels = [
  {
    level: 1,
    age: "3-4 года",
    title: "Первые шаги",
    description: "Счет до 5, формы и цвета",
    emoji: "🐣",
    gradient: "from-yellow-400/20 to-orange-400/20",
    border: "border-yellow-400/30"
  },
  {
    level: 2,
    age: "4-5 лет",
    title: "Юный строитель",
    description: "Счет до 10, простые действия",
    emoji: "🏗️",
    gradient: "from-blue-400/20 to-cyan-400/20",
    border: "border-blue-400/30"
  },
  {
    level: 3,
    age: "5-6 лет",
    title: "Умный математик",
    description: "Счет до 20, задачи и измерения",
    emoji: "🧮",
    gradient: "from-green-400/20 to-emerald-400/20",
    border: "border-green-400/30"
  },
  {
    level: 4,
    age: "6-7 лет",
    title: "Мастер чисел",
    description: "Счет до 100, умножение, головоломки",
    emoji: "🎓",
    gradient: "from-purple-400/20 to-pink-400/20",
    border: "border-purple-400/30"
  }
];

export default function MathPage() {
  const { t, label } = useLanguage();
  const hasFullAccess = useHasFullAccess();
  const navigate = useNavigate();
  const { logActivity } = useActivityTracker();
  const { toast } = useToast();
  const [selectedLevel, setSelectedLevel] = useState<number | null>(null);
  const [showCurriculum, setShowCurriculum] = useState(false);
  const [initialPracticeType, setInitialPracticeType] = useState<MathExerciseType | undefined>(undefined);

  const renderLevelContent = () => {
    switch (selectedLevel) {
      case 1:
        return <Level1Exercises initialExerciseType={initialPracticeType} onBack={() => { setInitialPracticeType(undefined); setSelectedLevel(null); }} />;
      case 2:
        return <Level2Exercises initialExerciseType={initialPracticeType} onBack={() => { setInitialPracticeType(undefined); setSelectedLevel(null); }} />;
      case 3:
        return <Level3Exercises initialExerciseType={initialPracticeType} onBack={() => { setInitialPracticeType(undefined); setSelectedLevel(null); }} />;
      case 4:
        return <Level4Exercises initialExerciseType={initialPracticeType} onBack={() => { setInitialPracticeType(undefined); setSelectedLevel(null); }} />;
      default:
        return null;
    }
  };

  if (selectedLevel) {
    return renderLevelContent();
  }

  if (showCurriculum) {
    return <MathCurriculumExplorer
      onBack={() => setShowCurriculum(false)}
      onStartPractice={(level, unitId) => {
        // Only map a curriculum unit when its secure exercise has the same learning objective.
        // Unmapped units intentionally open the level chooser instead of a misleading exercise.
        if (level > 1 && !hasFullAccess) { toast({ title: t("Этот урок доступен с полной подпиской", "This lesson is available with a full subscription") }); return; }
        const topicByUnit: Partial<Record<string, MathExerciseType>> = {
          "l1-quantity": "count",
          "l1-numberwords": "count",
          "l1-compare": "compare",
          "l1-shape": "shapes",
          "l1-size-position": "bigsmall",
          "l2-count10": "abacus",
          "l2-compose": "building",
          "l2-compare": "comparenum",
          "l2-pattern": "patterns",
          "l2-2d3d": "3dshapes",
          "l3-count20": "count20",
          "l3-placevalue": "count20",
          "l3-unknown": "missing",
          "l3-wordproblems": "problems",
          "l3-measure": "measurement",
          "l3-data": "charts",
          "l4-multiplication": "multiplication",
          "l4-division": "division",
          "l4-add100": "addbig"
        };
        setInitialPracticeType(topicByUnit[unitId]);
        setShowCurriculum(false);
        setSelectedLevel(level);
      }}
    />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-secondary/5 p-4">
      <div className="container mx-auto max-w-4xl">
        <Button
          variant="ghost"
          onClick={() => navigate("/")}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t("Назад", "Back")}
        </Button>

        <div className="text-center mb-8">
          <div className="text-6xl mb-4 animate-bounce-gentle">🔢</div>
          <h1 className="text-4xl font-extrabold text-gradient mb-2">
            {t("Математический мир", "Math world")}
          </h1>
          <p className="text-lg text-muted-foreground">
            {t("Выбери свой уровень и начни приключение!", "Choose a level to start your adventure!")}
          </p>
        </div>

        <div className="mb-6 flex justify-center">
          <Button variant="outline" size="lg" onClick={() => setShowCurriculum(true)} className="rounded-2xl">
            📚 {t("Полная программа обучения", "Full learning curriculum")}
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {levels.map((level, i) => (
            <Card
              key={level.level}
              className={`group relative overflow-hidden p-6 cursor-pointer rounded-3xl card-glow animate-pop-in hover:scale-[1.03] transition-all duration-300 bg-gradient-to-br ${level.gradient} border-2 ${level.border}`}
              style={{ animationDelay: `${i * 70}ms` }}
              onClick={() => {
                if (level.level > 1 && !hasFullAccess) { toast({ title: t("Этот урок доступен с полной подпиской", "This lesson is available with a full subscription") }); return; }
                logActivity("select_level", { section: "math", level: level.level });
                setSelectedLevel(level.level);
              }}
            >
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-black/5" />
              <div className="relative z-10 flex items-center justify-between text-6xl mb-3">
                <span>{level.emoji}</span>
                {level.level > 1 && !hasFullAccess && <Lock className="h-6 w-6" aria-label={t("Закрыто", "Locked")} />}
              </div>
              <h3 className="relative z-10 text-2xl font-extrabold mb-2">{label(level.title)}</h3>
              <p className="relative z-10 text-sm font-semibold text-muted-foreground mb-1">{label(level.age)}</p>
              <p className="relative z-10 text-muted-foreground">{label(level.description)}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
