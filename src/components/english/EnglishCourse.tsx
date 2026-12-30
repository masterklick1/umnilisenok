import { Capacitor } from "@capacitor/core";
import { useLanguage } from "@/contexts/LanguageContext";
import { useHasFullAccess } from "@/lib/use-has-full-access";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, Check, Ear, Flame, Headphones, Lock, Mic2, PencilLine,
  RotateCcw, Sparkles, Star, Volume2, BookOpen, Trophy, Languages,
} from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  ENGLISH_COURSE_LESSONS as LESSONS,
  ENGLISH_COURSE_UNITS as UNITS,
  type EnglishExerciseType,
  type EnglishWord,
} from "@/lib/english-course";
import { speakEnglish, stopSpeech } from "@/lib/sound";

const WORDS_PER_LESSON = 6;
const wordId = z.number().int().min(0).max(WORDS_PER_LESSON - 1);
const wordIds = z.array(wordId).min(1).max(WORDS_PER_LESSON);
const courseSchema = z.object({
  completed: z.number().int().min(0).max(LESSONS.length),
  xp: z.number().int().min(0).default(0),
  streak: z.number().int().min(0).default(0),
  lastStudyDate: z.string().nullable().default(null),
  reviewQueue: z.array(z.object({ lesson: z.number().int().min(0).max(LESSONS.length - 1), words: wordIds })).max(100).default([]),
  run: z.object({
    lesson: z.number().int().min(0).max(LESSONS.length - 1),
    order: wordIds,
    step: z.number().int().min(0).max(24),
    missed: z.array(wordId).max(WORDS_PER_LESSON),
    wrong: z.array(z.number().int().min(0).max(20)).max(21),
    built: z.array(z.number().int().min(0).max(15)).max(16).default([]),
    solved: z.boolean(),
    review: z.boolean(),
  }).nullable(),
}).refine(({ run, completed }) => !run || run.lesson <= completed);

type Course = z.infer<typeof courseSchema>;
type Run = NonNullable<Course["run"]>;
type ReviewGroup = { lesson: number; words: number[] };

type SpeechRecognitionEventLike = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};
type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function createSpeechRecognition(): SpeechRecognitionLike | null {
  const speechWindow = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  const Constructor = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  return Constructor ? new Constructor() : null;
}

function normalizeSpokenText(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
}

function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function previousDateKey() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return localDateKey(date);
}

function loadCourse(key: string): Course {
  try {
    const saved = courseSchema.safeParse(JSON.parse(localStorage.getItem(key) ?? "null"));
    if (saved.success) {
      // Old lessons used three words and one question per word. Keep all completed
      // lessons and restart only an unfinished lesson in the richer exercise format.
      if (saved.data.run && saved.data.run.order.length < WORDS_PER_LESSON) {
        return { ...saved.data, run: null };
      }
      return saved.data;
    }
  } catch {
    // Keep the course playable when local storage is unavailable.
  }
  return { completed: 0, xp: 0, streak: 0, lastStudyDate: null, reviewQueue: [], run: null };
}

function getRoundType(lesson: (typeof LESSONS)[number], step: number, orderLength: number): EnglishExerciseType {
  const round = Math.floor(step / orderLength);
  const slot = step % orderLength;
  const requested = lesson.exerciseTypes[round] ?? "mixed";
  if (requested !== "mixed") return requested;
  return (["listen", "translate", "spell", "sentence"] as EnglishExerciseType[])[slot % 4];
}

function makeWordOptions(target: EnglishWord, pool: EnglishWord[], seed: number) {
  const distractors = pool.filter((item) => item.word !== target.word);
  const picked = [target, ...Array.from({ length: Math.min(3, distractors.length) }, (_, index) =>
    distractors[(seed * 3 + index * 5) % distractors.length],
  )];
  const shift = seed % picked.length;
  return [...picked.slice(shift), ...picked.slice(0, shift)];
}

function spellingData(target: EnglishWord, seed: number) {
  const token = target.word
    .replace(/[?!.,]/g, "")
    .split(/\s+/)
    .filter((part) => part.length > 2)
    .sort((a, b) => b.length - a.length)[0] ?? target.word.replace(/[^a-z]/gi, "").slice(0, 1);
  const clean = token.toLowerCase();
  const missingIndex = clean.length > 1 ? seed % clean.length : 0;
  const answer = clean[missingIndex] ?? clean[0] ?? "a";
  const letters = [answer, ..."aeioubcdfgklmnprst"].filter((letter, index, all) => all.indexOf(letter) === index).slice(0, 4);
  const shift = seed % letters.length;
  return {
    display: clean.split("").map((letter, index) => index === missingIndex ? "_" : letter).join(" "),
    answer,
    options: [...letters.slice(shift), ...letters.slice(0, shift)],
  };
}

function sentenceTiles(sentence: string, seed: number) {
  const tokens = sentence.trim().split(/\s+/).filter(Boolean).slice(0, 12);
  const shift = tokens.length > 1 ? (seed % (tokens.length - 1)) + 1 : 0;
  const indexes = tokens.map((_, index) => index);
  return {
    tokens,
    shuffled: [...indexes.slice(shift), ...indexes.slice(0, shift)].reverse(),
  };
}

function getStudyStats(course: Course, mistakes: number) {
  const today = localDateKey();
  const nextStreak = course.lastStudyDate === today
    ? course.streak
    : course.lastStudyDate === previousDateKey()
      ? course.streak + 1
      : 1;
  return {
    xp: course.xp + 15 + (mistakes === 0 ? 5 : 0),
    streak: nextStreak,
    lastStudyDate: today,
  };
}

function updateReviewQueue(queue: Array<Partial<ReviewGroup>>, run: Run): ReviewGroup[] {
  const groups = new Map<number, Set<number>>();
  for (const group of queue) {
    if (typeof group.lesson === "number") groups.set(group.lesson, new Set(group.words ?? []));
  }
  const current = groups.get(run.lesson) ?? new Set<number>();
  if (run.review || run.missed.length === 0) {
    for (const wordIndex of run.order) current.delete(wordIndex);
  }
  for (const wordIndex of run.missed) current.add(wordIndex);
  if (current.size) groups.set(run.lesson, current);
  else groups.delete(run.lesson);
  return [...groups.entries()]
    .sort(([left], [right]) => left - right)
    .map(([lesson, words]) => ({ lesson, words: [...words].sort((a, b) => a - b) }));
}

export function EnglishCourse({ learner }: { learner: string }) {
  const { t } = useLanguage();
  const hasFullAccess = useHasFullAccess();
  const storageKey = `fox-english-animals-v1:${learner}`;
  const [course, setCourse] = useState<Course>(() => loadCourse(storageKey));
  const [showLesson, setShowLesson] = useState(false);
  const [selectedUnitIndex, setSelectedUnitIndex] = useState<number | null>(null);
  const [speechMessage, setSpeechMessage] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const { completed, run } = course;
  const reviewWordCount = course.reviewQueue.reduce((sum, group) => sum + group.words.length, 0);
  const lesson = run ? LESSONS[run.lesson] : null;
  const exerciseCount = lesson && run ? run.order.length * lesson.exerciseTypes.length : 0;
  const done = !!run && run.step >= exerciseCount;
  const currentSlot = run && !done ? run.step % run.order.length : 0;
  const targetIndex = run && !done ? run.order[currentSlot] : null;
  const target = lesson && targetIndex !== null ? lesson.words[targetIndex] : null;
  const exerciseType = lesson && run && !done ? getRoundType(lesson, run.step, run.order.length) : "listen";
  const example = target && lesson ? lesson.example(target) : null;
  const optionSeed = run ? run.lesson * 17 + run.step * 7 + currentSlot : 0;
  const options = target && lesson ? makeWordOptions(target, lesson.allWords, optionSeed) : [];
  const spell = target && exerciseType === "spell" ? spellingData(target, optionSeed) : null;
  const tileData = example && exerciseType === "build" ? sentenceTiles(example.sentence, optionSeed) : null;

  useEffect(() => () => { recognitionRef.current?.stop(); void stopSpeech(); }, []);

  const save = (next: Course) => {
    setCourse(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // The current lesson can still be completed in memory.
    }
  };

  const start = (lessonIndex: number, reviewOrder?: number[]) => {
    if (lessonIndex >= 3 && !hasFullAccess) return;
    const next: Run = {
      lesson: lessonIndex,
      order: reviewOrder?.length ? reviewOrder : LESSONS[lessonIndex].order,
      step: 0,
      missed: [],
      wrong: [],
      built: [],
      solved: false,
      review: !!reviewOrder?.length,
    };
    save({ ...course, run: next });
    setSelectedUnitIndex(null);
    setShowLesson(true);
    setSpeechMessage(null);
    const firstWord = LESSONS[lessonIndex].words[next.order[0]];
    const type = LESSONS[lessonIndex].exerciseTypes[0];
    void speakEnglish(type === "sentence" || type === "build" || type === "repeat"
      ? LESSONS[lessonIndex].example(firstWord).sentence
      : firstWord.word);
  };

  const openLesson = (lessonIndex: number) => {
    if (lessonIndex >= 3 && !hasFullAccess) return;
    if (run?.lesson === lessonIndex && !done && run.order.length === WORDS_PER_LESSON) {
      setShowLesson(true);
      return;
    }
    start(lessonIndex);
  };

  const markMissed = (current: Run, index: number) => (
    current.missed.includes(index) ? current.missed : [...current.missed, index]
  );

  const solveCurrent = () => {
    if (!run || !target || run.solved) return;
    save({ ...course, run: { ...run, solved: true, wrong: [] } });
    const spoken = exerciseType === "sentence" || exerciseType === "build" || exerciseType === "repeat"
      ? example?.sentence ?? target.word
      : target.word;
    void speakEnglish(spoken);
  };

  const startSpeechPractice = async () => {
    if (!example || !run || run.solved || isListening) return;
    recognitionRef.current?.stop();
    setSpeechMessage(t("Слушаю тебя… Произнеси фразу целиком.", "Listening… Say the whole sentence."));
    setIsListening(true);

    const checkSpokenAnswer = (spoken: string) => {
      const actual = normalizeSpokenText(spoken);
      const expected = normalizeSpokenText(example.sentence);
      const matches = actual === expected || (actual.length >= 5 && (actual.includes(expected) || expected.includes(actual)));
      setIsListening(false);
      if (matches) {
        setSpeechMessage(t("Отличное произношение!", "Great speaking!"));
        solveCurrent();
      } else if (spoken) {
        setSpeechMessage(t(
          `Я услышал: «${spoken}». Попробуй ещё раз медленно.`,
          `I heard: "${spoken}". Try again slowly.`,
        ));
      } else {
        setSpeechMessage(t("Я не расслышал фразу. Попробуй ещё раз.", "I couldn't hear the sentence. Please try again."));
      }
    };

    try {
      if (Capacitor.isNativePlatform()) {
        const { SpeechRecognition } = await import("@capacitor-community/speech-recognition");
        let permission = await SpeechRecognition.checkPermissions();
        if (permission.speechRecognition !== "granted") {
          permission = await SpeechRecognition.requestPermissions();
        }
        if (permission.speechRecognition !== "granted") {
          setIsListening(false);
          setSpeechMessage(t(
            "Нужно разрешить доступ к микрофону в настройках приложения.",
            "Please allow microphone access in the app settings.",
          ));
          return;
        }

        const availability = await SpeechRecognition.available();
        if (!availability.available) {
          setIsListening(false);
          setSpeechMessage(t(
            "На устройстве не найден сервис распознавания речи. Установи или включи службу Speech Services by Google и попробуй снова.",
            "No speech recognition service was found. Install or enable Speech Services by Google, then try again.",
          ));
          return;
        }

        const result = await SpeechRecognition.start({
          language: "en-US",
          maxResults: 3,
          prompt: t("Повтори английскую фразу", "Repeat the English sentence"),
          popup: true,
          partialResults: false,
        });
        checkSpokenAnswer(result.matches?.[0] ?? "");
        return;
      }

      const recognition = createSpeechRecognition();
      if (!recognition) {
        setIsListening(false);
        setSpeechMessage(t(
          "В этом браузере распознавание речи недоступно. Открой приложение в Chrome или повтори фразу самостоятельно.",
          "Speech recognition is unavailable in this browser. Try Chrome or repeat the sentence yourself.",
        ));
        return;
      }

      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;
      recognition.onresult = (event) => checkSpokenAnswer(event.results[0]?.[0]?.transcript ?? "");
      recognition.onerror = () => {
        setIsListening(false);
        setSpeechMessage(t("Не удалось распознать речь. Проверь разрешение на микрофон и попробуй ещё раз.", "Speech recognition failed. Check microphone permission and try again."));
      };
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setSpeechMessage(t(
        "Не получилось включить распознавание. Проверь разрешение на микрофон и доступность службы распознавания речи.",
        "Could not start speech recognition. Check microphone permission and make sure a speech recognition service is available.",
      ));
    }
  };

  const chooseWord = (choice: number) => {
    if (!run || !target || run.solved) return;
    const selected = options[choice];
    if (selected?.word === target.word) {
      solveCurrent();
      return;
    }
    save({
      ...course,
      run: {
        ...run,
        missed: markMissed(run, targetIndex ?? 0),
        wrong: [...new Set([...run.wrong, choice])],
      },
    });
    void speakEnglish(exerciseType === "sentence" ? example?.sentence ?? target.word : target.word);
  };

  const chooseLetter = (choice: number) => {
    if (!run || !spell || run.solved) return;
    if (spell.options[choice] === spell.answer) {
      solveCurrent();
      return;
    }
    save({
      ...course,
      run: {
        ...run,
        missed: markMissed(run, targetIndex ?? 0),
        wrong: [...new Set([...run.wrong, choice])],
      },
    });
    void speakEnglish(target?.word ?? "");
  };

  const chooseSentenceTile = (tileIndex: number) => {
    if (!run || !target || !tileData || run.solved || run.built.includes(tileIndex)) return;
    const expectedIndex = run.built.length;
    if (tileIndex === expectedIndex) {
      const built = [...run.built, tileIndex];
      if (built.length === tileData.tokens.length) {
        save({ ...course, run: { ...run, built, solved: true, wrong: [] } });
        void speakEnglish(tileData.tokens.join(" "));
      } else {
        save({ ...course, run: { ...run, built, wrong: [] } });
      }
      return;
    }
    save({
      ...course,
      run: {
        ...run,
        missed: markMissed(run, targetIndex ?? 0),
        wrong: [...new Set([...run.wrong, tileIndex])],
      },
    });
  };

  const advance = () => {
    if (!run || !run.solved || !lesson || done) return;
    const nextStep = run.step + 1;
    if (nextStep >= exerciseCount) {
      const stats = getStudyStats(course, run.missed.length);
      save({
        ...course,
        completed: Math.max(course.completed, run.lesson + 1),
        ...stats,
        reviewQueue: updateReviewQueue(course.reviewQueue, run),
        run: { ...run, step: exerciseCount, solved: false, wrong: [], built: [] },
      });
      void speakEnglish("Amazing! You finished the lesson!");
      return;
    }
    const nextRun = { ...run, step: nextStep, solved: false, wrong: [], built: [] };
    save({ ...course, run: nextRun });
    const nextSlot = nextStep % run.order.length;
    const nextType = getRoundType(lesson, nextStep, run.order.length);
    const nextWord = lesson.words[run.order[nextSlot]];
    void speakEnglish(
      nextType === "sentence" || nextType === "build" || nextType === "repeat"
        ? lesson.example(nextWord).sentence
        : nextWord.word,
    );
  };

  const goToRoute = () => {
    void stopSpeech();
    setSelectedUnitIndex(null);
    setShowLesson(false);
  };

  const playCurrent = () => {
    if (!target || !lesson) return;
    const text = exerciseType === "sentence" || exerciseType === "build" || exerciseType === "repeat"
      ? example?.sentence ?? target.word
      : target.word;
    void speakEnglish(text, 0.82);
  };

  const currentTaskTitle = {
    listen: t("Послушай и найди", "Listen and choose"),
    translate: t("Выбери перевод", "Choose the English word"),
    match: t("Соедини слово и перевод", "Match the word and meaning"),
    spell: t("Вставь пропущенную букву", "Complete the word"),
    sentence: t("Пойми предложение", "Understand the sentence"),
    build: t("Собери предложение", "Build the sentence"),
    repeat: t("Повтори за Лисёнком", "Repeat after Little Fox"),
    mixed: t("Проверь знания", "Mixed practice"),
  }[exerciseType];

  if (showLesson && run && lesson) {
    const percent = exerciseCount > 0 ? Math.min(100, ((run.step + Number(run.solved)) / exerciseCount) * 100) : 0;
    const isWordChoice = exerciseType === "listen" || exerciseType === "translate" || exerciseType === "match" || exerciseType === "sentence";
    return (
      <Card className="overflow-hidden rounded-3xl border-teal-200">
        <div className="space-y-3 bg-teal-950 p-4 text-white sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <Button variant="ghost" onClick={goToRoute} className="text-white hover:bg-teal-900 hover:text-white">
              <ArrowLeft className="mr-2 h-4 w-4" /> {t("Выйти из урока", "Exit lesson")}
            </Button>
            <span className="text-sm font-bold text-teal-100">{t("Урок", "Lesson")} {run.lesson + 1}/{LESSONS.length}</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-teal-200">
            <Headphones className="h-4 w-4" /> {run.review ? t("Повторение ошибок", "Mistake review") : lesson.title}
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-teal-800" role="progressbar" aria-label={t("Прогресс урока", "Lesson progress")} aria-valuemin={0} aria-valuemax={exerciseCount} aria-valuenow={run.step + Number(run.solved)}>
            <div className="h-full rounded-full bg-lime-300 transition-all" style={{ width: `${percent}%` }} />
          </div>
          <div className="flex items-center justify-between text-xs text-teal-100">
            <span>{t("Задание", "Exercise")} {Math.min(run.step + Number(run.solved) + 1, exerciseCount)} / {exerciseCount}</span>
            <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 text-yellow-300" /> {course.xp} XP</span>
          </div>
        </div>

        {done ? (
          <div className="space-y-5 p-5 text-center sm:p-7">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-amber-100 text-4xl">🏆</div>
            <div>
              <h2 className="text-2xl font-black text-teal-950">{run.review ? t("Повторение завершено!", "Review complete!") : t("Урок пройден!", "Lesson complete!")}</h2>
              <p className="mt-2 text-muted-foreground">{t("Ты отлично поработал! Лисёнок гордится тобой.", "Great work! Little Fox is proud of you.")}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-amber-50 p-3">
                <Star className="mx-auto mb-1 h-6 w-6 text-amber-500" />
                <p className="text-xl font-black text-amber-700">+{15 + (run.missed.length === 0 ? 5 : 0)} XP</p>
                <p className="text-xs text-amber-800">{t("Награда", "Reward")}</p>
              </div>
              <div className="rounded-2xl bg-rose-50 p-3">
                <Flame className="mx-auto mb-1 h-6 w-6 text-rose-500" />
                <p className="text-xl font-black text-rose-700">{course.streak}</p>
                <p className="text-xs text-rose-800">{t("Дней подряд", "Day streak")}</p>
              </div>
            </div>
            {run.missed.length > 0 && (
              <Button size="lg" variant="outline" className="w-full" onClick={() => start(run.lesson, run.missed)}>
                <RotateCcw className="mr-2 h-5 w-5" /> {t("Повторить сложные слова", "Practice tricky words")}
              </Button>
            )}
            {course.reviewQueue.length > 0 && (
              <Button size="lg" variant="outline" className="w-full" onClick={() => {
                const group = course.reviewQueue[0];
                start(group.lesson, group.words);
              }}>
                <BookOpen className="mr-2 h-5 w-5" /> {t("Повторить слова из прошлых уроков", "Review words from earlier lessons")}
              </Button>
            )}
            {course.completed < LESSONS.length ? (
              <Button size="lg" className="w-full bg-teal-700 hover:bg-teal-800" onClick={() => start(course.completed)}>
                {t("Следующий урок", "Next lesson")} <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            ) : (
              <p className="font-bold text-teal-800">{t("Весь курс пройден! Ты настоящий чемпион!", "You completed the whole course! You are a champion!")}</p>
            )}
            <Button variant="ghost" onClick={goToRoute} className="w-full">{t("Вернуться к карте", "Back to the path")}</Button>
          </div>
        ) : (
          <div className="space-y-5 p-4 sm:p-6">
            <div className="space-y-2 text-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                {exerciseType === "listen" ? <Ear className="h-4 w-4" /> :
                  exerciseType === "translate" || exerciseType === "match" ? <Languages className="h-4 w-4" /> :
                    exerciseType === "spell" ? <PencilLine className="h-4 w-4" /> :
                      exerciseType === "build" ? <BookOpen className="h-4 w-4" /> :
                        exerciseType === "repeat" ? <Mic2 className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                {currentTaskTitle}
              </div>
              <h2 className="text-xl font-black text-teal-950 sm:text-2xl">
                {exerciseType === "listen" && t("Какое слово ты слышишь?", "Which word do you hear?")}
                {exerciseType === "translate" && t("Найди английское слово", "Find the English word")}
                {exerciseType === "match" && t("Найди правильный перевод", "Match the correct meaning")}
                {exerciseType === "spell" && t("Какой буквы не хватает?", "Which letter is missing?")}
                {exerciseType === "sentence" && t("Какое слово подходит к фразе?", "Which word matches the sentence?")}
                {exerciseType === "build" && t("Составь предложение по словам", "Put the words in the right order")}
                {exerciseType === "repeat" && t("Послушай и повтори вслух", "Listen and repeat out loud")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {exerciseType === "listen" && t("Сначала послушай, затем выбери картинку.", "Listen first, then choose the picture.")}
                {exerciseType === "translate" && target?.translation}
                {exerciseType === "match" && target?.word}
                {exerciseType === "spell" && t("Собери слово, выбрав пропущенную букву.", "Complete the word by choosing the missing letter.")}
                {exerciseType === "sentence" && example?.translation}
                {exerciseType === "build" && example?.translation}
                {exerciseType === "repeat" && example?.translation}
              </p>
            </div>

            <div className="flex justify-center">
              <Button size="lg" variant="outline" className="min-h-14 rounded-2xl border-2 border-teal-200 px-6 text-base" onClick={playCurrent}>
                <Volume2 className="mr-2 h-5 w-5" /> {t("Послушать", "Listen")}
              </Button>
            </div>

            {isWordChoice && (
              <div className="mx-auto grid max-w-xl grid-cols-2 gap-3">
                {options.map((item, index) => {
                  const selectedWrong = run.wrong.includes(index);
                  const selectedCorrect = run.solved && item.word === target?.word;
                  return (
                    <button type="button" key={item.word} disabled={run.solved || selectedWrong} onClick={() => chooseWord(index)}
                      aria-label={`${item.word}, ${item.translation}`}
                      className={`flex min-h-28 flex-col items-center justify-center gap-2 rounded-2xl border-2 p-3 text-center transition ${selectedCorrect ? "border-emerald-500 bg-emerald-50" : selectedWrong ? "border-rose-300 bg-rose-50 opacity-60" : "border-teal-100 bg-teal-50 hover:border-teal-400"}`}>
                      <span className="text-4xl sm:text-5xl">{item.emoji}</span>
                      {exerciseType !== "listen" && <span className="font-bold text-slate-800">{exerciseType === "match" ? item.translation : item.word}</span>}
                    </button>
                  );
                })}
              </div>
            )}

            {exerciseType === "spell" && spell && (
              <div className="space-y-5 text-center">
                <div className="rounded-2xl bg-amber-50 px-4 py-6">
                  <p className="text-3xl font-black tracking-[0.25em] text-amber-900 sm:text-4xl">{spell.display}</p>
                  <p className="mt-2 text-sm text-amber-800">{target?.translation}</p>
                </div>
                <div className="mx-auto grid max-w-xs grid-cols-4 gap-2">
                  {spell.options.map((letter, index) => (
                    <Button key={`${letter}-${index}`} size="lg" variant="outline" disabled={run.solved || run.wrong.includes(index)}
                      className={`h-14 text-2xl font-black ${run.solved && letter === spell.answer ? "border-emerald-500 bg-emerald-50" : ""}`}
                      onClick={() => chooseLetter(index)}>{letter.toUpperCase()}</Button>
                  ))}
                </div>
              </div>
            )}

            {exerciseType === "build" && tileData && (
              <div className="space-y-4">
                <div className="flex min-h-20 flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-teal-200 bg-teal-50 p-3">
                  {run.built.length ? run.built.map((index) => (
                    <span key={`built-${index}`} className="rounded-lg bg-teal-700 px-3 py-2 font-bold text-white">{tileData.tokens[index]}</span>
                  )) : <span className="text-sm text-teal-600">{t("Нажимай на слова в правильном порядке", "Tap the words in the correct order")}</span>}
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {tileData.shuffled.map((originalIndex) => {
                    const token = tileData.tokens[originalIndex];
                    const used = run.built.includes(originalIndex);
                    const wrong = run.wrong.includes(originalIndex);
                    return (
                      <Button key={`tile-${originalIndex}`} size="lg" variant="outline" disabled={run.solved || used}
                        className={`min-h-12 text-base font-bold ${wrong ? "border-rose-400 bg-rose-50" : "border-teal-200 bg-white"}`}
                        onClick={() => chooseSentenceTile(originalIndex)}>{token}</Button>
                    );
                  })}
                </div>
                <p className="text-center text-xs text-muted-foreground">{t("Слушай предложение ещё раз, чтобы проверить себя.", "Listen to the sentence again to check your answer.")}</p>
              </div>
            )}

            {exerciseType === "repeat" && example && (
              <div className="space-y-4 rounded-2xl bg-indigo-50 p-5 text-center">
                <p lang="en" className="text-2xl font-black text-indigo-950">{example.sentence}</p>
                <p className="text-sm text-indigo-700">{example.translation}</p>
                <Button size="lg" className="min-h-14 w-full bg-indigo-600 hover:bg-indigo-700" onClick={startSpeechPractice} disabled={run.solved || isListening}>
                  <Mic2 className="mr-2 h-5 w-5" /> {isListening ? t("Слушаю…", "Listening…") : t("Проверить произношение", "Check my speaking")}
                </Button>
                <Button size="lg" variant="outline" className="min-h-12 w-full" onClick={solveCurrent} disabled={run.solved}>
                  {t("Я повторил самостоятельно", "I repeated it myself")}
                </Button>
                {speechMessage && <p role="status" className="text-sm font-semibold text-indigo-900">{speechMessage}</p>}
              </div>
            )}

            {run.solved && (
              <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                <div className="flex items-center justify-center gap-2 font-bold text-emerald-800"><Check className="h-5 w-5" /> {t("Отлично! Правильно!", "Great job! Correct!")}</div>
                <p lang="en" className="text-lg font-extrabold text-emerald-950">{exerciseType === "sentence" || exerciseType === "build" || exerciseType === "repeat" ? example?.sentence : target?.word}</p>
                <p className="text-sm text-emerald-800">{exerciseType === "sentence" || exerciseType === "build" || exerciseType === "repeat" ? example?.translation : target?.translation}</p>
                {exerciseType !== "repeat" && (
                  <Button variant="outline" size="sm" onClick={playCurrent}>
                    <Volume2 className="mr-2 h-4 w-4" /> {t("Повторить произношение", "Hear it again")}
                  </Button>
                )}
                <Button size="lg" className="min-h-14 w-full bg-emerald-600 text-base font-bold hover:bg-emerald-700" onClick={advance}>
                  {t("Дальше", "Continue")} <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </div>
            )}

            {!run.solved && run.wrong.length > 0 && (
              <p role="status" className="rounded-xl bg-rose-50 p-3 text-center text-sm font-semibold text-rose-800">
                {exerciseType === "build"
                  ? t("Почти! Попробуй поставить следующее слово на правильное место.", "Almost! Try placing the next word in the right spot.")
                  : t("Не совсем. Послушай ещё раз и попробуй снова.", "Not quite. Listen again and try once more.")}
              </p>
            )}
          </div>
        )}
      </Card>
    );
  }

  const progressPercent = Math.round((course.completed / LESSONS.length) * 100);
  const nextUnitIndex = Math.min(Math.floor(completed / 3), UNITS.length - 1);
  const unitIndex = selectedUnitIndex ?? nextUnitIndex;
  const selected = UNITS[unitIndex] ?? UNITS[0];

  return (
    <Card className="overflow-hidden rounded-3xl border-teal-200">
      <div className="space-y-4 bg-teal-950 p-5 text-white sm:p-6">
        <div className="flex items-center gap-2 text-sm font-bold text-teal-200"><Headphones className="h-4 w-4" /> {t("Академия английского", "English learning path")}</div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-black sm:text-3xl">{t("Английский по шагам", "English step by step")}</h2>
            <p className="mt-1 text-sm text-teal-100">{t("Слова, фразы, чтение, слушание и грамматика", "Words, phrases, reading, listening and grammar")}</p>
          </div>
          <div className="rounded-2xl bg-teal-900 p-2 text-3xl">🦊</div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-teal-900 p-3 text-center">
            <Star className="mx-auto mb-1 h-5 w-5 text-yellow-300" />
            <p className="text-lg font-black">{course.xp}</p>
            <p className="text-[11px] text-teal-200">XP</p>
          </div>
          <div className="rounded-xl bg-teal-900 p-3 text-center">
            <Flame className="mx-auto mb-1 h-5 w-5 text-orange-300" />
            <p className="text-lg font-black">{course.streak}</p>
            <p className="text-[11px] text-teal-200">{t("дней подряд", "day streak")}</p>
          </div>
          <div className="rounded-xl bg-teal-900 p-3 text-center">
            <Trophy className="mx-auto mb-1 h-5 w-5 text-lime-300" />
            <p className="text-lg font-black">{course.completed}/{LESSONS.length}</p>
            <p className="text-[11px] text-teal-200">{t("уроков", "lessons")}</p>
          </div>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-teal-100"><span>{t("Общий прогресс", "Course progress")}</span><span>{progressPercent}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-teal-800"><div className="h-full rounded-full bg-lime-300" style={{ width: `${progressPercent}%` }} /></div>
        </div>
        {run && !done ? (
          <Button className="min-h-12 w-full bg-lime-300 font-black text-teal-950 hover:bg-lime-200" onClick={() => { if (run && run.lesson >= 3 && !hasFullAccess) return; setShowLesson(true); }} disabled={!!run && run.lesson >= 3 && !hasFullAccess}>
            {t("Продолжить урок", "Continue lesson")} <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        ) : completed < LESSONS.length ? (
          <Button className="min-h-12 w-full bg-lime-300 font-black text-teal-950 hover:bg-lime-200" onClick={() => start(completed)}>
            {completed ? t("Продолжить обучение", "Continue learning") : t("Начать обучение", "Start learning")} <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        ) : <p className="font-bold text-lime-200">{t("Поздравляем! Ты прошёл весь курс!", "Congratulations! You completed the whole course!")}</p>}
        {reviewWordCount > 0 && (
          <Button variant="outline" className="min-h-11 w-full border-teal-500 bg-teal-900 text-white hover:bg-teal-800 hover:text-white"
            onClick={() => {
              const group = course.reviewQueue[0];
              start(group.lesson, group.words);
            }}>
            <RotateCcw className="mr-2 h-4 w-4" /> {t(`Повторить сложные слова · ${reviewWordCount}`, `Review tricky words · ${reviewWordCount}`)}
          </Button>
        )}
      </div>

      <div className="space-y-3 border-b border-teal-100 bg-teal-50 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="english-course-unit" className="text-sm font-bold text-teal-950">{t("Тема обучения", "Learning topic")}</label>
          <span className="text-xs font-semibold text-teal-700">{selected.wordCount} {t("слов в блоке", "words in this block")}</span>
        </div>
        <select id="english-course-unit" value={unitIndex} onChange={(event) => setSelectedUnitIndex(Number(event.target.value))}
          className="min-h-12 w-full rounded-xl border border-teal-200 bg-white px-3 text-base font-bold text-teal-950">
          {UNITS.map((item, index) => {
            const count = Math.max(0, Math.min(item.size, completed - item.firstLesson));
            return <option key={item.label} value={index}>{item.icon} {t(item.label, item.title)} · {count}/{item.size}{item.grammar ? " · Grammar" : ""}</option>;
          })}
        </select>
        {selected.grammar && (
          <div className="flex items-center gap-2 rounded-xl bg-indigo-100 px-3 py-2 text-sm font-semibold text-indigo-900">
            <BookOpen className="h-4 w-4" /> {t("Грамматика: учим правило на примерах и фразах", "Grammar: learn rules through examples and phrases")}
          </div>
        )}
      </div>

      <div className="space-y-3 bg-white p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-slate-900">{t("Путь обучения", "Your learning path")}</h3>
          <span className="text-xs font-semibold text-muted-foreground">{selected.icon} {selected.title}</span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {LESSONS.slice(selected.firstLesson, selected.firstLesson + selected.size).map(({ title, description, descriptionEn }, offset) => {
            const index = selected.firstLesson + offset;
            const isCompleted = index < completed;
            const isCurrent = index === completed;
            const isLocked = index > completed || (index >= 3 && !hasFullAccess);
            return (
              <button type="button" key={index} disabled={isLocked} onClick={() => openLesson(index)}
                className={`flex min-h-32 flex-col items-center justify-center gap-2 rounded-2xl border-2 p-3 text-center transition ${isCompleted ? "border-emerald-300 bg-emerald-50" : isCurrent ? "border-teal-500 bg-teal-50 shadow-md" : "border-slate-100 bg-slate-50 opacity-60"}`}>
                <span className={`flex h-12 w-12 items-center justify-center rounded-full text-xl font-black ${isCompleted ? "bg-emerald-500 text-white" : isCurrent ? "bg-teal-700 text-white" : "bg-slate-200 text-slate-500"}`}>
                  {isCompleted ? <Check className="h-6 w-6" /> : isLocked ? <Lock className="h-5 w-5" /> : index + 1}
                </span>
                <span className="text-xs font-black leading-tight text-slate-800">{t(description, descriptionEn)}</span>
                <span className="line-clamp-2 text-[11px] text-slate-500">{title}</span>
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
