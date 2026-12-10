import { useLanguage } from "@/contexts/LanguageContext";
import { useEffect, useRef, useState } from "react";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { ArrowLeft, Mic, Volume2 } from "lucide-react";
import { Link } from "react-router-dom";
import AnimatedFox from "@/components/AnimatedFox";
import { SchoolModeGuard } from "@/components/child/SchoolModeGuard";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { speak, stopSpeech } from "@/lib/sound";

type LocaleText = { ru: string; en: string };
type Choice = { visual: string; label: LocaleText };
type Round = {
  visual: string;
  label: LocaleText;
  question: LocaleText;
  phrase: LocaleText;
  answers: { ru: string[]; en: string[] };
  choices: [Choice, Choice];
};

type Lesson = { id: string; title: LocaleText; rounds: Round[] };

const lessonSpeech = registerPlugin<{
  checkAvailability(): Promise<{ available: boolean }>;
  listen(options: { language: string }): Promise<{ alternatives: string[] }>;
  cancel(): Promise<void>;
}>("LessonSpeech");

const choice = (visual: string, ru: string, en: string): Choice => ({ visual, label: { ru, en } });
const round = (
  visual: string, labelRu: string, labelEn: string, questionRu: string, questionEn: string,
  phraseRu: string, phraseEn: string, answersRu: string[], answersEn: string[],
  a: Choice, b: Choice,
): Round => ({
  visual, label: { ru: labelRu, en: labelEn }, question: { ru: questionRu, en: questionEn },
  phrase: { ru: phraseRu, en: phraseEn }, answers: { ru: answersRu, en: answersEn }, choices: [a, b],
});

const LESSONS: Lesson[] = [
  { id: "toys", title: { ru: "Мои игрушки", en: "My toys" }, rounds: [
    round("⚽", "мяч", "ball", "Что это? Скажи: мяч.", "What is it? Say: ball.", "Это мяч!", "It’s a ball!", ["мяч", "мячик"], ["ball", "a ball"], choice("⚽","мяч","ball"), choice("🧸","мишка","teddy bear")),
    round("🪆", "кукла", "doll", "Что это? Скажи: кукла.", "What is it? Say: doll.", "Это кукла!", "It’s a doll!", ["кукла","куколка"], ["doll","a doll"], choice("🪆","кукла","doll"), choice("🚗","машинка","toy car")),
    round("🧸", "мишка", "teddy bear", "Что это? Скажи: мишка.", "What is it? Say: teddy bear.", "Это мишка!", "It’s a teddy bear!", ["мишка","медведь","медвежонок"], ["teddy bear","bear"], choice("🧸","мишка","teddy bear"), choice("⚽","мяч","ball")),
  ]},
  { id: "actions", title: { ru: "Что делает мишка?", en: "What is the teddy doing?" }, rounds: [
    round("😴", "спит", "sleeping", "Что делает мишка?", "What is the teddy doing?", "Мишка спит.", "The teddy is sleeping.", ["спит","мишка спит"], ["sleeping","he is sleeping","the teddy is sleeping"], choice("😴","спит","sleeping"), choice("🍎","ест","eating")),
    round("🍎", "ест", "eating", "Что делает мишка?", "What is the teddy doing?", "Мишка ест.", "The teddy is eating.", ["ест","мишка ест"], ["eating","he is eating","the teddy is eating"], choice("🍎","ест","eating"), choice("⚽","играет","playing")),
    round("⚽", "играет", "playing", "Что делает мишка?", "What is the teddy doing?", "Мишка играет.", "The teddy is playing.", ["играет","мишка играет"], ["playing","he is playing","the teddy is playing"], choice("⚽","играет","playing"), choice("😴","спит","sleeping")),
  ]},
  { id: "colors", title: { ru: "Цвета", en: "Colors" }, rounds: [
    round("❤️", "красный", "red", "Какого цвета сердце?", "What color is the heart?", "Красный!", "Red!", ["красный","красное","красная"], ["red"], choice("❤️","красный","red"), choice("💙","синий","blue")),
    round("💛", "жёлтый", "yellow", "Какого цвета солнце?", "What color is the sun?", "Жёлтый!", "Yellow!", ["желтый","жёлтый","желтое"], ["yellow"], choice("💛","жёлтый","yellow"), choice("💚","зелёный","green")),
    round("💙", "синий", "blue", "Какого цвета капля?", "What color is the drop?", "Синий!", "Blue!", ["синий","синяя","синее"], ["blue"], choice("💙","синий","blue"), choice("❤️","красный","red")),
  ]},
  { id: "animals", title: { ru: "Животные", en: "Animals" }, rounds: [
    round("🐱", "кошка", "cat", "Кто это? Назови животное.", "What is it? Name the animal.", "Это кошка.", "It’s a cat.", ["кошка","кот"], ["cat","a cat"], choice("🐱","кошка","cat"), choice("🐶","собака","dog")),
    round("🐶", "собака", "dog", "Кто это? Назови животное.", "What is it? Name the animal.", "Это собака.", "It’s a dog.", ["собака","пёс","пес"], ["dog","a dog"], choice("🐶","собака","dog"), choice("🐰","заяц","rabbit")),
    round("🐰", "заяц", "rabbit", "Кто это? Назови животное.", "What is it? Name the animal.", "Это зайчик.", "It’s a rabbit.", ["заяц","зайчик","кролик"], ["rabbit","a rabbit","bunny"], choice("🐰","заяц","rabbit"), choice("🐱","кошка","cat")),
  ]},
  { id: "food", title: { ru: "Фрукты и еда", en: "Fruit and food" }, rounds: [
    round("🍎", "яблоко", "apple", "Что это за фрукт?", "What fruit is this?", "Это яблоко.", "It’s an apple.", ["яблоко"], ["apple","an apple"], choice("🍎","яблоко","apple"), choice("🍌","банан","banana")),
    round("🍌", "банан", "banana", "Что это за фрукт?", "What fruit is this?", "Это банан.", "It’s a banana.", ["банан"], ["banana","a banana"], choice("🍌","банан","banana"), choice("🍓","клубника","strawberry")),
    round("🍓", "клубника", "strawberry", "Что это за ягода?", "What berry is this?", "Это клубника.", "It’s a strawberry.", ["клубника","клубнику"], ["strawberry","a strawberry"], choice("🍓","клубника","strawberry"), choice("🍎","яблоко","apple")),
  ]},
  { id: "transport", title: { ru: "Транспорт", en: "Transport" }, rounds: [
    round("🚗", "машина", "car", "На чём мы едем?", "What do we travel in?", "Это машина.", "It’s a car.", ["машина","автомобиль"], ["car","a car"], choice("🚗","машина","car"), choice("🚌","автобус","bus")),
    round("🚌", "автобус", "bus", "Что это за транспорт?", "What vehicle is this?", "Это автобус.", "It’s a bus.", ["автобус"], ["bus","a bus"], choice("🚌","автобус","bus"), choice("🚲","велосипед","bicycle")),
    round("🚲", "велосипед", "bicycle", "На чём можно кататься?", "What can you ride?", "Это велосипед.", "It’s a bicycle.", ["велосипед"], ["bicycle","bike","a bicycle"], choice("🚲","велосипед","bicycle"), choice("🚗","машина","car")),
  ]},
  { id: "family", title: { ru: "Моя семья", en: "My family" }, rounds: [
    round("👩", "мама", "mom", "Кто это?", "Who is this?", "Это мама.", "This is mom.", ["мама"], ["mom","mum","mother"], choice("👩","мама","mom"), choice("👨","папа","dad")),
    round("👨", "папа", "dad", "Кто это?", "Who is this?", "Это папа.", "This is dad.", ["папа"], ["dad","father"], choice("👨","папа","dad"), choice("👵","бабушка","grandma")),
    round("👵", "бабушка", "grandma", "Кто это?", "Who is this?", "Это бабушка.", "This is grandma.", ["бабушка"], ["grandma","granny"], choice("👵","бабушка","grandma"), choice("👴","дедушка","grandpa")),
  ]},
  { id: "numbers", title: { ru: "Считаем до трёх", en: "Count to three" }, rounds: [
    round("1️⃣", "один", "one", "Скажи число: один.", "Say the number: one.", "Один!", "One!", ["один"], ["one"], choice("1️⃣","один","one"), choice("2️⃣","два","two")),
    round("2️⃣", "два", "two", "Скажи число: два.", "Say the number: two.", "Два!", "Two!", ["два"], ["two"], choice("2️⃣","два","two"), choice("3️⃣","три","three")),
    round("3️⃣", "три", "three", "Скажи число: три.", "Say the number: three.", "Три!", "Three!", ["три"], ["three"], choice("3️⃣","три","three"), choice("1️⃣","один","one")),
  ]},
];

const normalize = (value: string) => value.toLocaleLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\s]/gu, " ").trim().replace(/\s+/g, " ");
const matchesAnswer = (phrase: string, answers: readonly string[]) => {
  const normalized = normalize(phrase).replace(/^(это|я вижу)\s+/, "");
  return answers.some((answer) => normalize(answer) === normalized);
};

export default function VoiceTeacherPage() {
  const { t } = useLanguage();
  const [lessonId, setLessonId] = useState(LESSONS[0].id);
  const lesson = LESSONS.find((item) => item.id === lessonId) ?? LESSONS[0];

  return (
    <main className="min-h-screen bg-gradient-to-b from-amber-50 via-background to-teal-50 px-3 py-3 sm:px-6 sm:py-6">
      <div className="mx-auto max-w-2xl">
        <Button asChild variant="ghost" className="mb-2 min-h-11 gap-2 px-3 text-base">
          <Link to="/"><ArrowLeft className="h-5 w-5" /> {t("Назад", "Back")}</Link>
        </Button>
        <SchoolModeGuard>
          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label={t("Выбрать урок", "Choose a lesson")}>
            {LESSONS.map((item) => (
              <Button key={item.id} className="h-auto min-h-12 whitespace-normal px-2 py-2 text-sm"
                variant={lessonId === item.id ? "default" : "outline"} aria-pressed={lessonId === item.id}
                onClick={() => setLessonId(item.id)}>{item.title[t("ru", "en")]}</Button>
            ))}
          </div>
          <VoiceLesson key={lesson.id} lesson={lesson} />
        </SchoolModeGuard>
      </div>
    </main>
  );
}

function VoiceLesson({ lesson }: { lesson: Lesson }) {
  const { t, language } = useLanguage();
  const english = language === "en";
  const locale = english ? "en-US" : "ru-RU";
  const rounds = lesson.rounds;
  const [index, setIndex] = useState(-1);
  const [canListen, setCanListen] = useState(false);
  const [listening, setListening] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [answered, setAnswered] = useState(false);
  const [selected, setSelected] = useState(false);
  const attempt = useRef(0);
  const current = rounds[index];
  const finished = index === rounds.length;
  const text = (value: LocaleText) => value[english ? "en" : "ru"];

  useEffect(() => {
    let active = true;
    if (Capacitor.getPlatform() === "android") {
      void lessonSpeech.checkAvailability().then(({ available }) => { if (active) setCanListen(available); }).catch(() => {});
    }
    return () => {
      active = false;
      attempt.current += 1;
      if (Capacitor.getPlatform() === "android") void lessonSpeech.cancel().catch(() => {});
      void stopSpeech();
    };
  }, []);

  const goTo = (next: number) => {
    setIndex(next); setAnswered(false); setSelected(false); setFeedback("");
    const message = next === rounds.length
      ? t("Молодец! Спасибо за урок!", "Great job! Thanks for learning with me!")
      : text(rounds[next].question);
    void speak(message, locale);
  };

  const respond = (correct: boolean) => {
    if (correct) {
      setAnswered(true);
      const reply = text(current.phrase);
      setFeedback(reply);
      void speak(english ? `Great job! ${reply}` : `Молодец! ${reply}`, locale);
    } else {
      const reply = t("Попробуй ещё раз. Ты справишься!", "Try again. You can do it!");
      setFeedback(reply); void speak(reply, locale);
    }
  };

  const listen = async () => {
    if (!current || listening || answered) return;
    const attemptId = ++attempt.current;
    setListening(true); setFeedback("");
    try {
      await stopSpeech();
      if (attempt.current !== attemptId) return;
      const { alternatives } = await lessonSpeech.listen({ language: locale });
      if (attempt.current !== attemptId) return;
      respond(matchesAnswer(alternatives[0] ?? "", current.answers[english ? "en" : "ru"]));
    } catch (error) {
      if (attempt.current !== attemptId) return;
      const code = (error as { code?: string } | null)?.code;
      const unavailable = code === "PERMISSION_DENIED" || code === "LANGUAGE_UNAVAILABLE" || code === "UNAVAILABLE";
      const reply = unavailable
        ? t("Распознавание речи недоступно. Выбери картинку.", "Speech recognition is unavailable. Choose a picture.")
        : t("Я не расслышал. Попробуй ещё раз или выбери картинку.", "I didn’t catch that. Try again or choose a picture.");
      setFeedback(reply); if (code !== "CANCELLED") void speak(reply, locale);
    } finally {
      if (attempt.current === attemptId) setListening(false);
    }
  };

  const choose = (visual: string) => {
    if (!current) return;
    const correct = visual === current.visual;
    setSelected(true);
    respond(correct);
  };

  return (
    <Card className="space-y-4 rounded-3xl p-3 text-center sm:space-y-5 sm:p-7">
      <header>
        <p className="text-base font-semibold text-teal-800 sm:text-lg">{t("Голосовой учитель", "Voice teacher")}</p>
        <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">{text(lesson.title)}</h1>
      </header>
      {!current && (
        <>
          <AnimatedFox size={220} />
          <p className="text-xl font-semibold sm:text-2xl">{finished
            ? t("Молодец! Урок завершён.", "Well done! Lesson completed.")
            : t("Лисёнок задаст три вопроса. Отвечай голосом или выбирай картинку.", "Little Fox will ask three questions. Answer by voice or choose a picture.")}</p>
          <Button size="lg" className="h-auto min-h-14 w-full max-w-md whitespace-normal py-3 text-xl" onClick={() => goTo(0)}>
            {finished ? t("Повторить урок", "Repeat lesson") : t("Начать урок", "Start lesson")}
          </Button>
        </>
      )}
      {current && (
        <>
          <p className="text-base font-semibold text-muted-foreground">{index + 1} {t("из", "of")} {rounds.length}</p>
          <div className="mx-auto flex aspect-square w-48 items-center justify-center rounded-3xl bg-amber-50 text-8xl sm:w-56">{current.visual}</div>
          <p className="text-xl font-semibold sm:text-2xl">{text(current.question)}</p>
          <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-3">
            {current.choices.map((item) => (
              <button key={item.visual} type="button" disabled={answered || listening} onClick={() => choose(item.visual)}
                className="min-w-0 rounded-3xl border-2 border-teal-200 bg-background p-3 text-center enabled:hover:border-teal-600">
                <span className="block text-5xl">{item.visual}</span>
                <span className="mt-2 block text-lg font-semibold">{text(item.label)}</span>
              </button>
            ))}
          </div>
          <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-2">
            <Button variant="outline" className="h-auto min-h-14 whitespace-normal px-2 py-2 text-lg" onClick={() => void speak(answered ? feedback : text(current.question), locale)}>
              <Volume2 className="mr-2 h-6 w-6 shrink-0" /> {t("Послушать", "Listen")}
            </Button>
            {canListen && !answered && (
              <Button className="h-auto min-h-14 whitespace-normal px-2 py-2 text-lg" onClick={() => void listen()} disabled={listening}>
                <Mic className="mr-2 h-6 w-6 shrink-0" /> {listening ? t("Слушаю…", "Listening…") : t("Ответить голосом", "Answer by voice")}
              </Button>
            )}
          </div>
          {feedback && <p className="text-xl font-semibold sm:text-2xl" role="status">{feedback}</p>}
          {answered && <Button className="h-auto min-h-14 w-full max-w-md bg-emerald-700 py-3 text-xl text-white hover:bg-emerald-800" size="lg"
            onClick={() => goTo(index + 1)}>{t("Дальше", "Next")} <span aria-hidden="true" className="ml-2">→</span></Button>}
          {selected && !answered && <p className="text-sm text-muted-foreground">{t("Нажми на другой вариант или попробуй ответить голосом.", "Choose the other option or try answering by voice.")}</p>}
        </>
      )}
    </Card>
  );
}
