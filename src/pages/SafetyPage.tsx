import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Volume2, ShieldCheck, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useLanguage } from "@/contexts/LanguageContext";
import { useHasFullAccess } from "@/lib/use-has-full-access";
import { Lock } from "lucide-react";
import { useActivityTracker } from "@/hooks/useActivityTracker";
import { useToast } from "@/hooks/use-toast";
import { speak, stopSpeech } from "@/lib/sound";
import { safetyLessons, type SafetyLesson } from "@/lib/safetyCurriculum";
import { supabase } from "@/integrations/supabase/client";
import { SafetyOptionArt, SafetyScene } from "@/components/safety/SafetyScene";

const safetyEnglish: Record<string, { prompt: string; options: [string, string]; explanation: string }> = {
  "traffic-light": { prompt: "The light is red. What should the fox do?", options: ["Stop and wait", "Run across quickly"], explanation: "Always stop at a red light. Cross only with a trusted adult." },
  zebra: { prompt: "Where should you cross the road?", options: ["Between parked cars", "At a pedestrian crossing with an adult"], explanation: "Find the crossing and its sign. Stop and hold an adult's hand before crossing." },
  ball: { prompt: "A ball rolls under a parked car. What should you do?", options: ["Reach under the car", "Stay back and call an adult"], explanation: "Never run after a ball near a car. Stay in a safe place and call an adult." },
  reflector: { prompt: "It is dark outside. What helps drivers see pedestrians?", options: ["A reflector on clothes or a backpack", "Dark clothes"], explanation: "A reflector shines in car headlights. Always walk with an adult." },
  socket: { prompt: "You see an electrical socket. Can you touch it?", options: ["No. Stay away and tell an adult", "Try carefully"], explanation: "Never put fingers or objects into sockets or touch damaged wires. Tell an adult." },
  "hot-kettle": { prompt: "A kettle is boiling and steam is rising. What should you do?", options: ["Keep away and do not touch it", "Touch it to see if it is hot"], explanation: "Steam, stoves, irons and hot dishes can burn you. Keep away and call an adult." },
  sharp: { prompt: "There is a toy and a kitchen knife on the table. What can you take?", options: ["The safe toy", "The knife to look at it"], explanation: "Never touch knives or sharp tools. Tell an adult if you find one near your play area." },
  chemicals: { prompt: "Pills and cleaning products look like sweets. Can you taste them?", options: ["Just one", "No. Do not touch them; tell an adult"], explanation: "Medicine and household chemicals are dangerous. Never taste them." },
  stranger: { prompt: "A stranger offers you sweets and asks you to go with them. What should you do?", options: ["Go with them", "Say no loudly and go to your trusted adult or a safe staff member"], explanation: "Never go with a stranger or accept gifts. Go to your trusted adult or a safe staff member." },
  lost: { prompt: "You get lost in a shop. What should you do?", options: ["Go outside to look for your parents", "Stay inside and ask shop staff or security for help"], explanation: "Stay somewhere safe. Ask a uniformed employee or cashier for help. Do not leave with a stranger." },
  fire: { prompt: "You notice smoke or fire at home. What should you do?", options: ["Hide and stay quiet", "Move to a safe place and call an adult"], explanation: "Do not try to put out a fire yourself. Move to safety and tell an adult immediately." },
  numbers: { prompt: "Someone needs urgent help. What should you do?", options: ["Tell an adult so they can call the right service", "Play with the phone and call for fun"], explanation: "Emergency numbers are only for real emergencies. Ask an adult to call. Never call as a game." },
};

export default function SafetyPage() {
  const { t, language } = useLanguage();
  const hasFullAccess = useHasFullAccess();
  const navigate = useNavigate();
  const { logActivity } = useActivityTracker();
  const { toast } = useToast();
  const [schoolCompleted, setSchoolCompleted] = useState(false);
  const [lessonId, setLessonId] = useState<SafetyLesson["id"] | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [verifiedQuestion, setVerifiedQuestion] = useState<{ prompt: string; options: string[]; explanation: string } | null>(null);
  const [pendingAnswerRequestId, setPendingAnswerRequestId] = useState<string | null>(null);
  const [pendingAnswerOption, setPendingAnswerOption] = useState<number | null>(null);
  const [answerError, setAnswerError] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const lesson = useMemo(() => safetyLessons.find((item) => item.id === lessonId) ?? null, [lessonId]);
  const question = lesson?.questions[questionIndex];
  const englishQuestion = question ? safetyEnglish[question.id] : undefined;
  const promptText = language === "en" && englishQuestion ? englishQuestion.prompt : verifiedQuestion?.prompt ?? question?.prompt ?? "";
  const completedCount = lesson ? questionIndex + (finished ? 1 : 0) : 0;

  useEffect(() => () => { void stopSpeech(); }, []);
  useEffect(() => {
    if (!question || finished) return;
    void speak(promptText, language === "en" ? "en-US" : "ru-RU");
    return () => { void stopSpeech(); };
  }, [question?.id, finished, language]);

  const startLesson = (id: SafetyLesson["id"]) => {
    if (id !== safetyLessons[0]?.id && !hasFullAccess) { toast({ title: t("Этот урок доступен с полной подпиской", "This lesson is available with a full subscription") }); return; }
    setLessonId(id);
    setQuestionIndex(0);
    setSelected(null);
    setIsCorrect(null);
    setAttempts(0);
    setSessionId(null);
    setVerifiedQuestion(null);
    setScore(0);
    setFinished(false);
    void openQuestionSession(id, 0);
  };

  const openQuestionSession = async (blockId: SafetyLesson["id"], index: number) => {
    const item = safetyLessons.find((entry) => entry.id === blockId);
    const target = item?.questions[index];
    if (!target) return;
    setSessionLoading(true);
    setSessionId(null);
    setVerifiedQuestion(null);
    setPendingAnswerRequestId(null);
    setPendingAnswerOption(null);
    setAnswerError(false);
    try {
      const { data, error } = await (supabase as any).rpc("start_safety_question", {
        p_block_id: blockId, p_question_id: target.id,
      });
      if (error) throw error;
      if (!data?.session_id || !data?.prompt || !Array.isArray(data?.options) || data.options.length !== 2 || !data?.explanation) {
        throw new Error("Invalid verified question payload");
      }
      setVerifiedQuestion({ prompt: data.prompt, options: data.options, explanation: data.explanation });
      setSessionId(data.session_id);
      setAttempts(Number(data.attempts ?? 0));
    } catch (error) {
      console.error("Could not start verified safety session:", error);
      setSessionId(null);
    } finally { setSessionLoading(false); }
  };

  const answer = async (index: number) => {
    if (!lesson || !question || selected !== null || !sessionId || sessionLoading) return;
    if (pendingAnswerOption !== null && pendingAnswerOption !== index) return;
    setSessionLoading(true);
    setAnswerError(false);
    const requestId = pendingAnswerRequestId ?? crypto.randomUUID();
    setPendingAnswerRequestId(requestId);
    setPendingAnswerOption(index);
    try {
      const { data, error } = await (supabase as any).rpc("submit_safety_answer", {
        p_session_id: sessionId, p_option_index: index, p_request_id: requestId,
      });
      if (error) throw error;
      setPendingAnswerRequestId(null);
      setPendingAnswerOption(null);
      setSelected(index);
      setIsCorrect(Boolean(data.correct));
      setAttempts(Number(data.attempts ?? attempts + 1));
      if (data.correct) setScore((value) => value + 1);
    } catch (error) {
      console.error("Could not verify safety answer:", error);
      setAnswerError(true);
    } finally { setSessionLoading(false); }
  };

  const next = async () => {
    if (!lesson || selected === null) return;
    if (questionIndex < lesson.questions.length - 1) {
      const nextIndex = questionIndex + 1;
      setQuestionIndex(nextIndex);
      setSelected(null);
      setIsCorrect(null);
      setAttempts(0);
      await openQuestionSession(lesson.id, nextIndex);
      return;
    }
    setFinished(true);
    const { data: progress, error: progressError } = await (supabase as any).rpc("get_safety_progress");
    if (progressError) {
      console.error("Could not load verified safety progress:", progressError);
      return;
    }
    if (Number(progress?.credited_count ?? 0) === 12) {
      const { data: claim, error: claimError } = await (supabase as any).rpc("claim_young_inspector");
      if (claimError) console.error("Could not claim Young Inspector achievement:", claimError);
      else if (claim?.unlocked) setSchoolCompleted(true);
    }
    await logActivity("lesson_completed", {
      section: "safety", topic: lesson.id,
      correct_count: score + (isCorrect ? 1 : 0), total_count: lesson.questions.length,
    });
  };

  const backToLessons = () => {
    void stopSpeech();
    setLessonId(null);
    setFinished(false);
    setSessionId(null);
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-sky-50 via-background to-emerald-50 px-4 py-5">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" onClick={() => lessonId ? backToLessons() : navigate("/")} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> {t("Назад", "Back")}
          </Button>
          <div className="flex items-center gap-2 rounded-full bg-white/80 px-3 py-2 text-sm font-semibold shadow-sm">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            {t("Школа безопасности", "Safety school")}
          </div>
        </div>

        {!lesson ? (
          <>
            <section className="rounded-3xl bg-gradient-to-r from-sky-100 to-emerald-100 p-6 text-center shadow-sm">
              <div className="text-6xl">🦊🛡️</div>
              <h1 className="mt-3 text-2xl font-black text-slate-800">{t("Школа безопасности", "Safety school")}</h1>
              <p className="mx-auto mt-2 max-w-xl text-sm text-slate-700">{t("Учимся замечать опасность и звать взрослых на помощь. Проходи задания вместе с мамой, папой или другим взрослым.", "Learn to notice danger and ask grown-ups for help. Play together with a parent or another trusted adult.")}</p>
            </section>
            <div className="grid gap-4 sm:grid-cols-2">
              {safetyLessons.map((item) => (
                <Card key={item.id} className={`cursor-pointer overflow-hidden rounded-3xl border-0 bg-gradient-to-br ${item.color} p-5 shadow-md transition-transform hover:scale-[1.01] ${safetyLessons.indexOf(item) > 0 && !hasFullAccess ? "opacity-75" : ""}`} onClick={() => startLesson(item.id)}>
                  <div className="flex items-center justify-between text-5xl">{item.icon}{safetyLessons.indexOf(item) > 0 && !hasFullAccess && <Lock className="h-6 w-6" />}</div>
                  <h2 className="mt-3 text-lg font-extrabold text-slate-800">{t(item.title, item.id === "traffic" ? "Safe city and road rules" : item.id === "home" ? "Safe home and kitchen" : "Me, strangers and emergency help")}</h2>
                  <p className="mt-1 text-sm text-slate-700">{t(item.subtitle, item.id === "traffic" ? "Traffic lights, crossings and walks" : item.id === "home" ? "Sockets, hot things and sharp objects" : "Strangers, getting lost and asking for help")}</p>
                  <div className="mt-4 flex items-center justify-between text-sm font-semibold text-slate-700">
                    <span>{item.questions.length} {t("ситуации", "situations")}</span>
                    <span>{t("Начать", "Start")} →</span>
                  </div>
                </Card>
              ))}
            </div>
          </>
        ) : finished ? (
          <Card className="rounded-3xl p-7 text-center shadow-lg">
            <div className="text-6xl">🏅🦊</div>
            <h1 className="mt-4 text-2xl font-black">{t("Отличная работа!", "Great job!")}</h1>
            <p className="mt-2 text-muted-foreground">{t("Ты прошёл блок", "You completed")} «{t(lesson.title, lesson.id === "traffic" ? "Safe city and road rules" : lesson.id === "home" ? "Safe home and kitchen" : "Me, strangers and emergency help")}».</p>
            <p className="mt-4 text-3xl font-black text-emerald-600">{score} / {lesson.questions.length}</p>
            <p className="mt-2 text-sm text-muted-foreground">{t("Запомни: если сомневаешься — остановись и позови взрослого.", "Remember: if you are unsure, stop and ask a trusted grown-up.")}</p>
            {schoolCompleted && <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900"><p className="font-black">🚦 {t("Ты стал Юным инспектором!", "You are a Young Safety Inspector!")}</p><p className="mt-1 text-sm">{t("Все три блока пройдены. Эксклюзивный светофор ждёт тебя в разделе «Награды» в Домике.", "All three sections completed. Your exclusive traffic light is waiting in Rewards in your Home.")}</p><Button className="mt-3" onClick={() => navigate("/home")}>{t("Открыть Домик", "Open Home")}</Button></div>}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={() => startLesson(lesson.id)} className="gap-2"><RotateCcw className="h-4 w-4" />{t("Повторить", "Try again")}</Button>
              <Button variant="outline" onClick={backToLessons}>{t("Все блоки", "All lessons")}</Button>
            </div>
          </Card>
        ) : question ? (
          <Card className="rounded-3xl p-5 shadow-lg sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <div><div className="text-3xl">{lesson.icon}</div><h1 className="mt-1 text-lg font-bold">{t(lesson.title, lesson.id === "traffic" ? "Safe city and road rules" : lesson.id === "home" ? "Safe home and kitchen" : "Me, strangers and emergency help")}</h1></div>
              <span className="text-sm font-semibold text-muted-foreground">{questionIndex + 1} / {lesson.questions.length}</span>
            </div>
            <Progress value={(questionIndex / lesson.questions.length) * 100} className="mt-4 h-2" />
            {sessionLoading && <p className="mt-2 text-center text-sm text-muted-foreground">{t("Проверяем задание…", "Preparing question…")}</p>}
            {!sessionLoading && !sessionId && <p className="mt-2 text-center text-sm text-destructive">{t("Не удалось подключиться к проверке. Вернись к списку и попробуй снова.", "Could not connect to verification. Return to the list and try again.")}</p>}
            {lesson.id === "emergency" && (
              <div className="mt-4 rounded-2xl border border-rose-100 bg-rose-50 p-4">
                <p className="mb-3 text-center text-sm font-bold text-rose-900">{t("Запомни номера экстренной помощи", "Emergency help numbers")}</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { number: "101", label: t("Пожарные", "Fire service"), icon: "🚒" },
                    { number: "102", label: t("Полиция", "Police"), icon: "🚓" },
                    { number: "103", label: t("Скорая", "Ambulance"), icon: "🚑" },
                  ].map((service) => (
                    <button key={service.number} type="button" onClick={() => { void speak(`${service.number}. ${service.label}`, language === "en" ? "en-US" : "ru-RU"); void logActivity("click", { section: "safety", element: "emergency_number", number: service.number }); }} className="rounded-xl bg-white p-3 text-center shadow-sm transition-transform active:scale-95">
                      <span className="block text-2xl">{service.icon}</span>
                      <span className="block text-2xl font-black text-rose-700">{service.number}</span>
                      <span className="block text-xs font-semibold">{service.label}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-3 text-center text-xs text-rose-800">{t("Звони только при настоящей опасности. Ребёнку нужно сразу обратиться к взрослому.", "Call only in a real emergency. A child should immediately get help from an adult.")}</p>
              </div>
            )}

            <div className="my-5 space-y-4">
              <SafetyScene questionId={question.id} />
              <div className="rounded-2xl bg-muted/50 p-5">
              <p className="text-center text-xl font-bold leading-relaxed">{promptText}</p>
              <Button variant="ghost" size="sm" className="mx-auto mt-3 flex gap-2" onClick={() => void speak(promptText, language === "en" ? "en-US" : "ru-RU")}><Volume2 className="h-4 w-4" />{t("Послушать", "Listen")}</Button>
              </div>
            </div>
            <div className="grid gap-3">
              {(verifiedQuestion?.options ?? question.options).map((option, index) => {
                const displayOption = language === "en" && englishQuestion ? englishQuestion.options[index] : option;
                const isSelected = selected === index;
                const isAnswerCorrect = isCorrect === true && isSelected;
                return <Button key={index} variant={selected === null ? "outline" : isSelected ? (isAnswerCorrect ? "default" : "destructive") : "outline"} className="h-auto min-h-20 justify-start whitespace-normal rounded-2xl border-2 px-4 py-3 text-left text-base shadow-sm transition-all active:scale-[0.99]" disabled={selected !== null || sessionLoading || !sessionId || (pendingAnswerOption !== null && pendingAnswerOption !== index)} onClick={() => void answer(index)}><span className="flex w-full items-center"><SafetyOptionArt questionId={question.id} index={index} /><span className="flex-1 font-bold leading-snug">{displayOption}</span>{selected !== null && isAnswerCorrect && <CheckCircle2 className="ml-2 h-5 w-5 shrink-0" />}</span></Button>;
              })}
            </div>
            {answerError && selected === null && <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-3 text-center text-sm font-semibold text-amber-900">{t("Не удалось получить результат. Нажми ещё раз на тот же вариант — ответ будет проверен без повторного списания попытки.", "Could not get the result. Tap the same answer again — it will be checked without using another attempt.")}</p>}
            {selected !== null && (
              <div className={`mt-5 rounded-2xl p-4 ${isCorrect ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
                <p className="flex items-center gap-2 font-bold">{isCorrect ? "✅ " + t("Верно!", "Correct!") : "💡 " + t("Давай запомним", "Let's remember")}</p>
                <p className="mt-1 text-sm">{language === "en" && englishQuestion ? englishQuestion.explanation : verifiedQuestion?.explanation ?? question.explanation}</p>
                {!isCorrect && attempts < 3 ? <Button className="mt-3 w-full" onClick={() => { setSelected(null); setIsCorrect(null); }}>{t("Попробовать ещё", "Try again")} ({3 - attempts})</Button> : <Button className="mt-3 w-full" onClick={() => void next()}>{questionIndex === lesson.questions.length - 1 ? t("Завершить блок", "Finish section") : t("Дальше", "Next")}</Button>}
              </div>
            )}
          </Card>
        ) : null}
        <p className="text-center text-xs text-muted-foreground">{t("Учебная игра не заменяет присмотр взрослых. В реальной опасности сразу обращайся к взрослому.", "This learning game does not replace adult supervision. In real danger, seek help from an adult immediately.")}</p>
      </div>
    </main>
  );
}
