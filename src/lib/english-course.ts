import { ENGLISH_ANIMALS } from "./english-animals";
import { ENGLISH_VOCABULARY as WORDS } from "./english-vocabulary";

const ORDERS = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];

type Word = { word: string; translation: string; emoji: string; reply?: string };
type Unit = {
  title: string;
  label: string;
  icon: string;
  words: Word[];
  request?: (word: string) => string;
  question?: string;
  reply?: (item: Word) => string;
};

const asNoun = (word: string) => `It's ${/^[aeiou]/i.test(word) ? "an" : "a"} ${word}.`;

const BASE_UNITS: Unit[] = [
  { title: "Animals", label: "Животные", icon: "🐾", words: ENGLISH_ANIMALS.slice(0, 6) },
  {
    title: "Colors", label: "Цвета", icon: "🎨",
    words: WORDS.colors.slice(0, 6).map((item) => ({ ...item, reply: `It's ${item.word.toLowerCase()}.` })),
    request: (word) => `Show me ${word}.`,
    question: "What color is it?",
  },
  {
    title: "Numbers", label: "Счёт", icon: "🔢", question: "How many dots?",
    words: WORDS.numbers.slice(0, 6).map((item, index) => ({
      ...item, emoji: "●".repeat(index + 1),
      reply: index === 0 ? "One dot." : `${item.word} dots.`,
    })),
    request: (word) => `Find ${word} ${word === "one" ? "dot" : "dots"}.`,
  },
  { title: "Food", label: "Еда", icon: "🍎", words: [WORDS.food[1], WORDS.food[2], WORDS.food[4], WORDS.food[0], WORDS.food[3], WORDS.food[5]] },
  { title: "Transport", label: "Транспорт", icon: "🚌", words: WORDS.transport.slice(0, 6) },
  {
    title: "Family", label: "Семья", icon: "👪", question: "Who is it?",
    words: WORDS.family.slice(0, 6).map((item) => ({
      ...item, reply: ["Mom", "Dad", "Baby"].includes(item.word) ? `It's ${item.word === "Baby" ? "a baby" : `my ${item.word.toLowerCase()}`}.` : `It's my ${item.word.toLowerCase()}.`,
    })),
    request: (word) => `Show me ${word === "baby" ? "the baby" : `my ${word}`}.`,
  },
  { title: "Clothes", label: "Одежда", icon: "👕", words: WORDS.clothes.slice(0, 6) },
  {
    title: "My body", label: "Части тела", icon: "✋",
    words: [WORDS.body[1], WORDS.body[2], WORDS.body[4], WORDS.body[0], WORDS.body[3], WORDS.body[5]],
  },
  {
    title: "Nature", label: "Природа", icon: "🌻",
    words: WORDS.nature.slice(0, 6),
    reply: (item) => ({ Sun: "It's the sun.", Moon: "It's the moon.", Tree: "It's a tree.", Flower: "It's a flower.", Rain: "It's rain.", Star: "It's a star." }[item.word] ?? asNoun(item.word.toLowerCase())),
  },
  { title: "At home", label: "Дом", icon: "🏠", words: [WORDS.home[1], WORDS.home[2], WORDS.home[3], WORDS.home[0], WORDS.home[4], WORDS.home[5]] },
  { title: "School", label: "Школа", icon: "🎒", words: WORDS.school.slice(0, 6) },
  { title: "Toys", label: "Игрушки", icon: "🧸", words: WORDS.toys.slice(0, 6) },
  { title: "Rooms", label: "Комнаты", icon: "🛋️", words: WORDS.rooms.slice(0, 6) },
  { title: "Actions", label: "Действия", icon: "🏃", words: WORDS.actions.slice(0, 6), request: (word) => `Can you ${word.toLowerCase()}?`, question: "What can you do?", reply: (item) => `I can ${item.word.toLowerCase()}.` },
  { title: "Greetings", label: "Приветствия", icon: "👋", words: WORDS.greetings.slice(0, 6), request: (word) => `Say ${word.toLowerCase()}.`, question: "What do you say?", reply: (item) => `${item.word}!` },
  { title: "Prepositions", label: "Где находится?", icon: "📍", words: WORDS.prepositions.slice(0, 6), request: (word) => `Choose ${word.toLowerCase()}.`, question: "Where is the ball?", reply: (item) => item.word === "Between" ? "The ball is between the boxes." : `The ball is ${item.word.toLowerCase()} the box.` },
  { title: "Places", label: "Места", icon: "🗺️", words: WORDS.places.slice(0, 6) },
  { title: "Jobs", label: "Профессии", icon: "👩‍🚒", words: WORDS.jobs.slice(0, 6), question: "Who is this?" },
  { title: "Sports", label: "Спорт", icon: "⚽", words: WORDS.sports.slice(0, 6), request: (word) => `Let's try ${word.toLowerCase()}.`, question: "What sport is it?", reply: (item) => `I like ${item.word.toLowerCase()}.` },
  { title: "Vegetables", label: "Овощи", icon: "🥕", words: WORDS.vegetables.slice(0, 6) },
  { title: "Drinks", label: "Напитки", icon: "🥛", words: WORDS.drinks.slice(0, 6) },
  { title: "Sea animals", label: "Морские животные", icon: "🐬", words: WORDS.sea.slice(0, 6) },
  { title: "Little creatures", label: "Насекомые", icon: "🦋", words: WORDS.bugs.slice(0, 6) },
  { title: "Shapes", label: "Фигуры", icon: "🔺", words: WORDS.shapes.slice(0, 6), question: "What shape is it?" },
  { title: "Time", label: "Время", icon: "⏰", words: WORDS.time.slice(0, 6), request: (word) => `Say ${word.toLowerCase()}.`, question: "Which time word do you hear?", reply: (item) => `The word is ${item.word.toLowerCase()}.` },
  { title: "How I feel", label: "Как я себя чувствую", icon: "😊", words: WORDS.feelings.slice(0, 6), request: (word) => `Say ${word.toLowerCase()}.`, question: "How do you feel?", reply: (item) => `${item.word}.` },
  { title: "Questions", label: "Вопросы", icon: "❓", words: WORDS.questions.slice(0, 6), request: (word) => `Listen to this question: ${word}`, question: "Listen and repeat:", reply: (item) => item.word },
  { title: "Useful phrases", label: "Полезные фразы", icon: "💬", words: WORDS.verbs.slice(0, 6), request: (word) => `Say: ${word}.`, question: "Listen and repeat:", reply: (item) => `${item.word}.` },
  { title: "Opposites", label: "Противоположности", icon: "↔️", words: WORDS.adjectives.slice(0, 6), request: (word) => `Show me ${word}.`, question: "Which word do you hear?", reply: (item) => `The word is ${item.word.toLowerCase()}.` },
  { title: "Good manners", label: "Вежливые слова", icon: "💛", words: WORDS.manners.slice(0, 6), request: (word) => `Say ${word.toLowerCase()}.`, question: "What do you say?", reply: (item) => `${item.word}!` },
];

const makeStage = (stage: 0 | 1): Unit[] => BASE_UNITS.map((unit) => ({
  ...unit,
  title: stage === 0 ? unit.title : `${unit.title} 2`,
  label: stage === 0 ? unit.label : `${unit.label} · часть 2`,
  words: unit.words.slice(stage * 3, stage * 3 + 3),
}));

// Stage 1 keeps the original 30 lessons in exactly the same order.
// Stage 2 then revisits every topic with three new words.
const UNITS: Unit[] = [...makeStage(0), ...makeStage(1)];

export const ENGLISH_COURSE_UNITS = UNITS.map((unit, index) => ({
  label: unit.label,
  title: unit.title,
  icon: unit.icon,
  firstLesson: index * ORDERS.length,
  size: ORDERS.length,
}));

export const ENGLISH_COURSE_LESSONS = UNITS.flatMap((unit, unitIndex) => {
  const request = unit.request ?? ((word: string) => `Show me the ${word}.`);
  const question = unit.question ?? "What is it?";
  const reply = (item: Word) => item.reply ?? unit.reply?.(item) ?? asNoun(item.word.toLowerCase());
  return [
    { title: unit.title, description: "Услышь слово", descriptionEn: "Listen to a word", prompt: (item: Word) => item.word.toLowerCase() },
    { title: request(unit.words[1].word.toLowerCase()).replace(/[.!?]+$/, ""), description: "Пойми просьбу", descriptionEn: "Understand a phrase", prompt: (item: Word) => request(item.word.toLowerCase()) },
    { title: question, description: "Повтори фразу", descriptionEn: "Repeat a phrase", prompt: (item: Word) => `${question} ${reply(item)}` },
  ].map((lesson, index) => ({
    ...lesson, words: unit.words, unitIndex, order: ORDERS[index], repeat: index === 2, reply,
  }));
});
