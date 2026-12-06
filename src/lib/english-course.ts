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
};

const asNoun = (word: string) => `It's ${/^[aeiou]/i.test(word) ? "an" : "a"} ${word}.`;

const UNITS: Unit[] = [
  { title: "Animals", label: "Животные", icon: "🐾", words: ENGLISH_ANIMALS.slice(0, 3) },
  {
    title: "Colors", label: "Цвета", icon: "🎨",
    words: WORDS.colors.slice(0, 3).map((item) => ({ ...item, reply: `It's ${item.word.toLowerCase()}.` })),
    request: (word) => `Show me ${word}.`,
    question: "What color is it?",
  },
  {
    title: "Numbers", label: "Счёт", icon: "🔢", question: "How many dots?",
    words: WORDS.numbers.slice(0, 3).map((item, index) => ({
      ...item, emoji: "●".repeat(index + 1),
      reply: index === 0 ? "One dot." : `${item.word} dots.`,
    })),
    request: (word) => `Find ${word} ${word === "one" ? "dot" : "dots"}.`,
  },
  { title: "Food", label: "Еда", icon: "🍎", words: [WORDS.food[1], WORDS.food[2], WORDS.food[4]] },
  { title: "Transport", label: "Транспорт", icon: "🚌", words: WORDS.transport.slice(0, 3) },
  {
    title: "Family", label: "Семья", icon: "👪", question: "Who is it?",
    words: WORDS.family.slice(0, 3).map((item, index) => ({
      ...item, reply: index === 2 ? "It's a baby." : `It's ${item.word}.`,
    })),
    request: (word) => word === "baby" ? "Show me the baby." : `Show me ${word === "mom" ? "Mom" : "Dad"}.`,
  },
  { title: "Clothes", label: "Одежда", icon: "👕", words: WORDS.clothes.slice(0, 3) },
  {
    title: "My body", label: "Части тела", icon: "✋",
    words: [WORDS.body[1], WORDS.body[2], WORDS.body[4]],
  },
  {
    title: "Nature", label: "Природа", icon: "🌻",
    words: WORDS.nature.slice(0, 3).map((item, index) => ({ ...item, reply: index < 2 ? `It's the ${item.word.toLowerCase()}.` : "It's a tree." })),
  },
  { title: "At home", label: "Дом", icon: "🏠", words: [WORDS.home[1], WORDS.home[2], WORDS.home[3]] },

  { title: "School", label: "Школа", icon: "🎒", words: WORDS.school.slice(0, 3) },
  { title: "Toys", label: "Игрушки", icon: "🧸", words: WORDS.toys.slice(0, 3) },
  { title: "Rooms", label: "Комнаты", icon: "🛋️", words: WORDS.rooms.slice(0, 3) },
  { title: "Actions", label: "Действия", icon: "🏃", words: WORDS.actions.slice(0, 3), request: (word) => `Can you ${word.toLowerCase()}?`, question: "What can you do?" },
  { title: "Greetings", label: "Приветствия", icon: "👋", words: WORDS.greetings.slice(0, 3), request: (word) => `Say ${word.toLowerCase()}.`, question: "What do you say?" },
  { title: "Prepositions", label: "Где находится?", icon: "📍", words: WORDS.prepositions.slice(0, 3), request: (word) => `Choose ${word.toLowerCase()}.`, question: "Where is the ball?" },
  { title: "Places", label: "Места", icon: "🗺️", words: WORDS.places.slice(0, 3) },
  { title: "Jobs", label: "Профессии", icon: "👩‍🚒", words: WORDS.jobs.slice(0, 3), question: "Who is this?" },
  { title: "Sports", label: "Спорт", icon: "⚽", words: WORDS.sports.slice(0, 3), request: (word) => `Let's try ${word.toLowerCase()}.`, question: "What sport is it?" },
  { title: "Vegetables", label: "Овощи", icon: "🥕", words: WORDS.vegetables.slice(0, 3) },
  { title: "Drinks", label: "Напитки", icon: "🥛", words: WORDS.drinks.slice(0, 3) },
  { title: "Sea animals", label: "Морские животные", icon: "🐬", words: WORDS.sea.slice(0, 3) },
  { title: "Little creatures", label: "Насекомые", icon: "🦋", words: WORDS.bugs.slice(0, 3) },
  { title: "Shapes", label: "Фигуры", icon: "🔺", words: WORDS.shapes.slice(0, 3), question: "What shape is it?" },
  { title: "Time", label: "Время", icon: "⏰", words: WORDS.time.slice(0, 3), question: "When is it?" },
  { title: "How I feel", label: "Как я себя чувствую", icon: "😊", words: WORDS.feelings.slice(0, 3), question: "How do you feel?" },
  { title: "Questions", label: "Вопросы", icon: "❓", words: WORDS.questions.slice(0, 3), question: "Listen to the question" },
  { title: "Useful phrases", label: "Полезные фразы", icon: "💬", words: WORDS.verbs.slice(0, 3), question: "Say it in English" },
  { title: "Opposites", label: "Противоположности", icon: "↔️", words: WORDS.adjectives.slice(0, 3), question: "Which word do you hear?" },
  { title: "Good manners", label: "Вежливые слова", icon: "💛", words: WORDS.manners.slice(0, 3), question: "What is the polite answer?" },
];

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
  const reply = (item: Word) => item.reply ?? asNoun(item.word.toLowerCase());
  return [
    { title: unit.title, description: "Услышь слово", descriptionEn: "Listen to a word", prompt: (item: Word) => item.word.toLowerCase() },
    { title: request(unit.words[1].word.toLowerCase()).slice(0, -1), description: "Пойми просьбу", descriptionEn: "Follow an instruction", prompt: (item: Word) => request(item.word.toLowerCase()) },
    { title: question, description: "Повтори фразу", descriptionEn: "Repeat a phrase", prompt: (item: Word) => `${question} ${reply(item)}` },
  ].map((lesson, index) => ({
    ...lesson, words: unit.words, unitIndex, order: ORDERS[index], repeat: index === 2, reply,
  }));
});
