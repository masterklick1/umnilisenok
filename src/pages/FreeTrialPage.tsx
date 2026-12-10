import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/contexts/LanguageContext";
import { speak, speakEnglish } from "@/lib/sound";

const tasks = [
  {
    subjectRu: "Азбука",
    subjectEn: "Alphabet",
    promptRu: "Найди букву А",
    promptEn: "Find the letter А",
    options: ["О", "А", "У"],
    answer: "А",
    voice: "Буква А",
  },
  {
    subjectRu: "Чтение",
    subjectEn: "Reading",
    promptRu: "Какое слово подходит к картинке? 🐱",
    promptEn: "Which word matches the picture? 🐱",
    options: ["ДОМ", "КОТ", "МИР"],
    answer: "КОТ",
    voice: "Кот",
  },
  {
    subjectRu: "Английский",
    subjectEn: "English",
    promptRu: "Как по-английски «кот»?",
    promptEn: "How do you say «кот» in English?",
    options: ["DOG", "CAT", "SUN"],
    answer: "CAT",
    voice: "CAT",
  },
];

export default function FreeTrialPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [complete, setComplete] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const task = tasks[step];

  const choose = (option: string) => {
    if (selected) return;
    setSelected(option);
  };

  const next = () => {
    if (step === tasks.length - 1) {
      setComplete(true);
      return;
    }
    setStep((current) => current + 1);
    setSelected(null);
  };

  const say = () => {
    if (step === 2) void speakEnglish(task.voice);
    else void speak(task.voice, "ru-RU");
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-orange-50 via-background to-teal-50 px-4 py-6 text-foreground">
      <div className="mx-auto flex min-h-[85vh] max-w-xl flex-col justify-center">
        <Button variant="ghost" className="mb-4 w-fit gap-2" onClick={() => navigate("/auth")}>
          <ArrowLeft className="h-4 w-4" /> {t("На главную", "Back")}
        </Button>
        <Card className="rounded-3xl border-0 p-6 shadow-xl sm:p-8">
          <div className="mb-5 text-center">
            <div className="mb-2 text-5xl">🦊</div>
            <p className="text-sm font-bold uppercase tracking-wide text-primary">{t("Бесплатная проба", "Free preview")}</p>
            <h1 className="mt-2 text-2xl font-extrabold">{t("Попробуй занятия!", "Try a few lessons!")}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("Три коротких задания — без регистрации и оплаты.", "Three short activities — no sign-up or payment.")}
            </p>
          </div>

          {!complete ? (
            <>
              <div className="mb-5 flex items-center justify-between text-sm font-semibold">
                <span>{t(task.subjectRu, task.subjectEn)}</span>
                <span className="text-muted-foreground">{step + 1} / {tasks.length}</span>
              </div>
              <div className="mb-6 h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((step + 1) / tasks.length) * 100}%` }} />
              </div>
              <h2 className="mb-5 text-center text-xl font-bold">{t(task.promptRu, task.promptEn)}</h2>
              <Button variant="outline" className="mx-auto mb-5 flex gap-2" onClick={say}>
                <Volume2 className="h-4 w-4" /> {t("Послушать", "Listen")}
              </Button>
              <div className="grid grid-cols-3 gap-3">
                {task.options.map((option) => {
                  const isChosen = selected === option;
                  const isCorrect = selected !== null && option === task.answer;
                  return (
                    <Button
                      key={option}
                      variant={isChosen ? (isCorrect ? "default" : "destructive") : "outline"}
                      className="h-20 text-xl font-extrabold"
                      onClick={() => choose(option)}
                      disabled={selected !== null}
                    >
                      {option}
                    </Button>
                  );
                })}
              </div>
              {selected && (
                <div className="mt-5 space-y-3 text-center">
                  <p className="font-semibold">
                    {selected === task.answer
                      ? t("Правильно! Молодец! 🌟", "Correct! Well done! 🌟")
                      : t(`Правильный ответ: ${task.answer}`, `Correct answer: ${task.answer}`)}
                  </p>
                  <Button className="w-full gap-2" onClick={next}>
                    {step === tasks.length - 1 ? t("Завершить пробу", "Finish preview") : t("Дальше", "Next")}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="py-5 text-center">
              <CheckCircle2 className="mx-auto mb-4 h-16 w-16 text-emerald-500" />
              <h2 className="text-2xl font-extrabold">{t("Отличная работа!", "Great job!")}</h2>
              <p className="my-3 text-muted-foreground">
                {t("Ты попробовал азбуку, чтение и английский. Чтобы сохранить прогресс и открыть кабинет родителя, войдите или создайте аккаунт.", "You tried the alphabet, reading and English. Sign in or create a parent account to save progress and open the parent area.")}
              </p>
              <Button className="mt-3 w-full" onClick={() => navigate("/auth?mode=register")}>
                {t("Продолжить с аккаунтом родителя", "Continue with a parent account")}
              </Button>
              <Button variant="ghost" className="mt-2 w-full" onClick={() => { setStep(0); setSelected(null); setComplete(false); }}>
                {t("Пройти ещё раз", "Try again")}
              </Button>
            </div>
          )}
        </Card>
      </div>
    </main>
  );
}
