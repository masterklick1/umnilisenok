import { ENGLISH_ANIMALS } from "./english-animals";
import { ENGLISH_VOCABULARY as WORDS } from "./english-vocabulary";

export type EnglishWord = {
  word: string;
  translation: string;
  emoji: string;
  example?: string;
  exampleTranslation?: string;
};

export type EnglishExample = { sentence: string; translation: string };
export type EnglishExerciseType = "listen" | "translate" | "match" | "spell" | "sentence" | "build" | "repeat" | "mixed";

type Unit = {
  title: string;
  label: string;
  icon: string;
  words: EnglishWord[];
  example: (item: EnglishWord) => EnglishExample;
  grammar?: boolean;
};

const combine = (first: EnglishWord[], more: EnglishWord[]) => [...first, ...more];
const example = (sentence: string, translation: string): EnglishExample => ({ sentence, translation });
const withExample = (sentence: string, translation: string): EnglishExample => ({ sentence, translation });
const articleFor = (word: string) => (/^[aeiou]/i.test(word) ? "an" : "a");
const pluralFor = (word: string) => ({
  Apple: "apples", Banana: "bananas", Orange: "oranges", Grapes: "grapes", Pear: "pears",
  Cherry: "cherries", Lemon: "lemons", Mango: "mangoes", Peach: "peaches", Cookie: "cookies", Sandwich: "sandwiches", Egg: "eggs",
  Watermelon: "watermelons", Pineapple: "pineapples", Strawberry: "strawberries",
  Carrot: "carrots", Potato: "potatoes", Tomato: "tomatoes", Cucumber: "cucumbers",
  Onion: "onions", Pepper: "peppers", Peas: "peas", Mushroom: "mushrooms",
}[word] ?? word.toLowerCase());

const BASE_UNITS: Unit[] = [
  { title: "Animals", label: "Животные", icon: "🐾", words: combine(ENGLISH_ANIMALS, WORDS.animalsExtra), example: (w) => example(`I can see ${articleFor(w.word)} ${w.word.toLowerCase()}.`, `Я вижу: ${w.translation.toLowerCase()}.`) },
  { title: "Colors", label: "Цвета", icon: "🎨", words: combine(WORDS.colors, WORDS.colorsMore), example: (w) => example(`The ball is ${w.word.toLowerCase()}.`, `Мяч ${w.translation.toLowerCase()} цвета.`) },
  { title: "Numbers", label: "Счёт", icon: "🔢", words: combine(WORDS.numbers, WORDS.numbersMore), example: (w) => example(`I can count to ${w.word.toLowerCase()}.`, `Я умею считать до ${w.translation.toLowerCase()}.`) },
  { title: "Food", label: "Еда", icon: "🍎", words: combine(WORDS.food, WORDS.foodMore), example: (w) => example(`I like ${w.word.toLowerCase()}.`, `Мне нравится: ${w.translation.toLowerCase()}.`) },
  { title: "Transport", label: "Транспорт", icon: "🚌", words: combine(WORDS.transport, WORDS.transportMore), example: (w) => example(`I go by ${w.word.toLowerCase()}.`, `Я еду на: ${w.translation.toLowerCase()}.`) },
  { title: "Family", label: "Семья", icon: "👪", words: combine(WORDS.family, WORDS.familyMore), example: (w) => example(w.word === "Parents" ? "These are my parents." : `This is my ${w.word.toLowerCase()}.`, w.word === "Parents" ? "Это мои родители." : `Это мой близкий человек: ${w.translation.toLowerCase()}.`) },
  { title: "Clothes", label: "Одежда", icon: "👕", words: combine(WORDS.clothes, WORDS.clothesMore), example: (w) => example(`I wear my ${w.word.toLowerCase()}.`, `Я надеваю: ${w.translation.toLowerCase()}.`) },
  { title: "My body", label: "Части тела", icon: "✋", words: combine([WORDS.body[1], WORDS.body[2], WORDS.body[4], WORDS.body[0], WORDS.body[3], WORDS.body[5]], WORDS.bodyMore), example: (w) => example(`Touch your ${w.word.toLowerCase()}.`, `Дотронься до части тела: ${w.translation.toLowerCase()}.`) },
  { title: "Nature", label: "Природа", icon: "🌻", words: combine(WORDS.nature, WORDS.natureMore), example: (w) => example(`Look at the ${w.word.toLowerCase()}.`, `Посмотри на: ${w.translation.toLowerCase()}.`) },
  { title: "At home", label: "Дом", icon: "🏠", words: combine([WORDS.home[1], WORDS.home[2], WORDS.home[3], WORDS.home[0], WORDS.home[4], WORDS.home[5]], WORDS.homeMore), example: (w) => example(`I can see the ${w.word.toLowerCase()} at home.`, `Я вижу дома: ${w.translation.toLowerCase()}.`) },
  { title: "School", label: "Школа", icon: "🎒", words: combine(WORDS.school, WORDS.schoolMore), example: (w) => example(w.word === "Scissors" ? "I use scissors at school." : w.word === "Glue" ? "I use glue at school." : w.word === "Teacher" ? "My teacher is kind." : `I see ${articleFor(w.word)} ${w.word.toLowerCase()} at school.`, `В школе я вижу или использую: ${w.translation.toLowerCase()}.`) },
  { title: "Toys", label: "Игрушки", icon: "🧸", words: combine(WORDS.toys, WORDS.toysMore), example: (w) => example(`Let's play with the ${w.word.toLowerCase()}.`, `Давай поиграем с игрушкой: ${w.translation.toLowerCase()}.`) },
  { title: "Rooms", label: "Комнаты", icon: "🛋️", words: combine(WORDS.rooms, WORDS.roomsMore), example: (w) => example(w.word === "Stairs" ? "I am on the stairs." : `I am in the ${w.word.toLowerCase()}.`, `Я нахожусь здесь: ${w.translation.toLowerCase()}.`) },
  { title: "Actions", label: "Действия", icon: "🏃", words: combine(WORDS.actions, WORDS.actionsMore), example: (w) => example(`I can ${w.word.toLowerCase()}.`, `Я умею: ${w.translation.toLowerCase()}.`) },
  { title: "Greetings", label: "Приветствия", icon: "👋", words: combine(WORDS.greetings, WORDS.greetingsMore), example: (w) => example(`I can say: ${w.word}.`, `Я могу сказать: ${w.translation.toLowerCase()}.`) },
  { title: "Prepositions", label: "Где находится?", icon: "📍", words: combine(WORDS.prepositions, WORDS.prepositionsMore), example: (w) => example(w.word === "Between" ? "The ball is between the boxes." : `The ball is ${w.word.toLowerCase()} the box.`, w.word === "Between" ? "Мяч находится между коробками." : `Мяч находится: ${w.translation.toLowerCase()} коробки.`) },
  { title: "Places", label: "Места", icon: "🗺️", words: combine(WORDS.places, WORDS.placesMore), example: (w) => example(`Let's go to the ${w.word.toLowerCase()}.`, `Давай пойдём в: ${w.translation.toLowerCase()}.`) },
  { title: "Jobs", label: "Профессии", icon: "👩‍🚒", words: combine(WORDS.jobs, WORDS.jobsMore), example: (w) => example(`My neighbour is ${articleFor(w.word)} ${w.word.toLowerCase()}.`, `Мой сосед работает: ${w.translation.toLowerCase()}.`) },
  { title: "Sports", label: "Спорт", icon: "⚽", words: combine(WORDS.sports, WORDS.sportsMore), example: (w) => example(`I like ${w.word.toLowerCase()}.`, `Мне нравится спорт: ${w.translation.toLowerCase()}.`) },
  { title: "Vegetables", label: "Овощи", icon: "🥕", words: combine(WORDS.vegetables, WORDS.vegetablesMore), example: (w) => example(`I like ${pluralFor(w.word)}.`, `Мне нравятся: ${w.translation.toLowerCase()}.`) },
  { title: "Drinks", label: "Напитки", icon: "🥛", words: combine(WORDS.drinks, WORDS.drinksMore), example: (w) => example(`I drink ${w.word.toLowerCase()}.`, `Я пью: ${w.translation.toLowerCase()}.`) },
  { title: "Sea animals", label: "Морские животные", icon: "🐬", words: combine(WORDS.sea, WORDS.seaMore), example: (w) => example(`${/^[aeiou]/i.test(w.word) ? "An" : "A"} ${w.word.toLowerCase()} lives in the sea.`, `${w.translation} живёт в море.`) },
  { title: "Little creatures", label: "Насекомые", icon: "🦋", words: combine(WORDS.bugs, WORDS.bugsMore), example: (w) => example(`${/^[aeiou]/i.test(w.word) ? "An" : "A"} ${w.word.toLowerCase()} is a little creature.`, `${w.translation} — маленькое живое существо.`) },
  { title: "Shapes", label: "Фигуры", icon: "🔺", words: combine(WORDS.shapes, WORDS.shapesMore), example: (w) => example(`This shape is ${/^[aeiou]/i.test(w.word) ? "an" : "a"} ${w.word.toLowerCase()}.`, `Эта фигура — ${w.translation.toLowerCase()}.`) },
  { title: "Time", label: "Время", icon: "⏰", words: combine(WORDS.time, WORDS.timeMore), example: (w) => example(`The word is ${w.word}.`, `Это слово означает: ${w.translation.toLowerCase()}.`) },
  { title: "How I feel", label: "Как я себя чувствую", icon: "😊", words: combine(WORDS.feelings, WORDS.feelingsMore), example: (w) => example(w.word.endsWith("?") ? w.word : `${w.word.endsWith(".") ? w.word : w.word + "."}`, w.translation) },
  { title: "Questions", label: "Вопросы", icon: "❓", words: combine(WORDS.questions, WORDS.questionsMore), example: (w) => example(w.word, w.translation) },
  { title: "Useful phrases", label: "Полезные фразы", icon: "💬", words: combine(WORDS.verbs, WORDS.verbsMore), example: (w) => example(w.word.endsWith(".") || w.word.endsWith("!") ? w.word : `${w.word}.`, w.translation) },
  { title: "Opposites", label: "Противоположности", icon: "↔️", words: combine(WORDS.adjectives, WORDS.adjectivesMore), example: (w) => example(`The elephant is ${w.word.toLowerCase()}.`, `Слон ${w.translation.toLowerCase()}.`) },
  { title: "Good manners", label: "Вежливые слова", icon: "💛", words: combine(WORDS.manners, WORDS.mannersMore), example: (w) => example(`I say "${w.word}" politely.`, `Я вежливо говорю: «${w.translation}».`) },
];

const EXTRA_UNITS: Unit[] = [
  { title: "Weather", label: "Погода", icon: "🌦️", words: combine(WORDS.weather, WORDS.weatherMore), example: (w) => example(`The weather is ${w.word.toLowerCase()}.`, `Погода: ${w.translation.toLowerCase()}.`) },
  { title: "Fruit", label: "Фрукты", icon: "🍓", words: combine(WORDS.fruits, WORDS.fruitsMore), example: (w) => example(`I like ${pluralFor(w.word)}.`, `Мне нравится: ${w.translation.toLowerCase()}.`) },
  { title: "Emotions", label: "Эмоции", icon: "💗", words: combine(WORDS.emotions, WORDS.emotionsMore), example: (w) => example(`I feel ${w.word.toLowerCase()}.`, `Я чувствую себя: ${w.translation.toLowerCase()}.`) },
  { title: "Birds", label: "Птицы", icon: "🐦", words: [
    { word: "Bird", translation: "Птица", emoji: "🐦" }, { word: "Duck", translation: "Утка", emoji: "🦆" },
    { word: "Owl", translation: "Сова", emoji: "🦉" }, { word: "Eagle", translation: "Орёл", emoji: "🦅" },
    { word: "Parrot", translation: "Попугай", emoji: "🦜" }, { word: "Penguin", translation: "Пингвин", emoji: "🐧" },
    { word: "Swan", translation: "Лебедь", emoji: "🦢" }, { word: "Peacock", translation: "Павлин", emoji: "🦚" },
    { word: "Ostrich", translation: "Страус", emoji: "🐦" }, { word: "Crow", translation: "Ворона", emoji: "🐦‍⬛" },
    { word: "Sparrow", translation: "Воробей", emoji: "🐦" }, { word: "Flamingo", translation: "Фламинго", emoji: "🦩" },
  ], example: (w) => example(w.word === "Penguin" ? "A penguin can swim." : w.word === "Ostrich" ? "An ostrich can run fast." : `Look at this bird: ${articleFor(w.word)} ${w.word.toLowerCase()}.`, `Посмотри на эту птицу: ${w.translation.toLowerCase()}.`) },
  { title: "Farm animals", label: "Домашние животные", icon: "🐄", words: [
    { word: "Cow", translation: "Корова", emoji: "🐄" }, { word: "Horse", translation: "Лошадь", emoji: "🐎" },
    { word: "Sheep", translation: "Овца", emoji: "🐑" }, { word: "Goat", translation: "Коза", emoji: "🐐" },
    { word: "Pig", translation: "Свинья", emoji: "🐖" }, { word: "Chicken", translation: "Курица", emoji: "🐔" },
    { word: "Rooster", translation: "Петух", emoji: "🐓" }, { word: "Donkey", translation: "Осёл", emoji: "🫏" },
    { word: "Duckling", translation: "Утёнок", emoji: "🐥" }, { word: "Goose", translation: "Гусь", emoji: "🪿" },
    { word: "Calf", translation: "Теленок", emoji: "🐄" }, { word: "Lamb", translation: "Ягнёнок", emoji: "🐑" },
  ], example: (w) => example(`${/^[aeiou]/i.test(w.word) ? "An" : "A"} ${w.word.toLowerCase()} lives on a farm.`, `${w.translation} живёт на ферме.`) },
  { title: "Days and months", label: "Дни и месяцы", icon: "📆", words: [
    { word: "January", translation: "Январь", emoji: "❄️" }, { word: "February", translation: "Февраль", emoji: "💙" },
    { word: "March", translation: "Март", emoji: "🌱" }, { word: "April", translation: "Апрель", emoji: "🌷" },
    { word: "May", translation: "Май", emoji: "🌼" }, { word: "June", translation: "Июнь", emoji: "☀️" },
    { word: "July", translation: "Июль", emoji: "🏖️" }, { word: "August", translation: "Август", emoji: "🌻" },
    { word: "September", translation: "Сентябрь", emoji: "🍂" }, { word: "October", translation: "Октябрь", emoji: "🎃" },
    { word: "November", translation: "Ноябрь", emoji: "🍁" }, { word: "December", translation: "Декабрь", emoji: "🎄" },
  ], example: (w) => example(`My birthday is in ${w.word.toLowerCase()}.`, `Мой день рождения в месяце: ${w.translation.toLowerCase()}.`) },
];

const GRAMMAR_UNITS: Unit[] = [
  { title: "Pronouns", label: "Местоимения", icon: "👤", grammar: true, words: [
    { word: "I", translation: "Я", emoji: "🙋", example: "I am happy.", exampleTranslation: "Я счастлив." },
    { word: "You", translation: "Ты / Вы", emoji: "👉", example: "You are kind.", exampleTranslation: "Ты добрый." },
    { word: "He", translation: "Он", emoji: "👦", example: "He is my brother.", exampleTranslation: "Он мой брат." },
    { word: "She", translation: "Она", emoji: "👧", example: "She is my sister.", exampleTranslation: "Она моя сестра." },
    { word: "It", translation: "Оно / Это", emoji: "🐱", example: "It is a cat.", exampleTranslation: "Это кошка." },
    { word: "We", translation: "Мы", emoji: "👨‍👩‍👧", example: "We are friends.", exampleTranslation: "Мы друзья." },
  ], example: (w) => withExample(w.example ?? `${w.word} is here.`, w.exampleTranslation ?? w.translation) },
  { title: "The verb to be", label: "Глагол быть: am / is / are", icon: "🧩", grammar: true, words: [
    { word: "I am", translation: "Я есть / Я являюсь", emoji: "🙋", example: "I am a child.", exampleTranslation: "Я ребёнок." },
    { word: "You are", translation: "Ты есть / Ты являешься", emoji: "👉", example: "You are nice.", exampleTranslation: "Ты хороший." },
    { word: "He is", translation: "Он есть / Он является", emoji: "👦", example: "He is tall.", exampleTranslation: "Он высокий." },
    { word: "She is", translation: "Она есть / Она является", emoji: "👧", example: "She is kind.", exampleTranslation: "Она добрая." },
    { word: "It is", translation: "Это есть", emoji: "🐶", example: "It is a dog.", exampleTranslation: "Это собака." },
    { word: "We are", translation: "Мы есть / Мы являемся", emoji: "👨‍👩‍👧", example: "We are happy.", exampleTranslation: "Мы счастливы." },
  ], example: (w) => withExample(w.example ?? w.word, w.exampleTranslation ?? w.translation) },
  { title: "A, an and plurals", label: "Артикли и множественное число", icon: "🔤", grammar: true, words: [
    { word: "a cat", translation: "одна кошка", emoji: "🐱", example: "I see a cat.", exampleTranslation: "Я вижу кошку." },
    { word: "an apple", translation: "одно яблоко", emoji: "🍎", example: "I eat an apple.", exampleTranslation: "Я ем яблоко." },
    { word: "one book", translation: "одна книга", emoji: "📘", example: "I have one book.", exampleTranslation: "У меня одна книга." },
    { word: "two books", translation: "две книги", emoji: "📚", example: "I have two books.", exampleTranslation: "У меня две книги." },
    { word: "a dog", translation: "одна собака", emoji: "🐶", example: "This is a dog.", exampleTranslation: "Это собака." },
    { word: "three balls", translation: "три мяча", emoji: "⚽", example: "I have three balls.", exampleTranslation: "У меня три мяча." },
  ], example: (w) => withExample(w.example ?? w.word, w.exampleTranslation ?? w.translation) },
  { title: "Can and can't", label: "Умею и не умею", icon: "💪", grammar: true, words: [
    { word: "I can swim", translation: "Я умею плавать", emoji: "🏊", example: "I can swim.", exampleTranslation: "Я умею плавать." },
    { word: "I can run", translation: "Я умею бегать", emoji: "🏃", example: "I can run fast.", exampleTranslation: "Я умею быстро бегать." },
    { word: "I can sing", translation: "Я умею петь", emoji: "🎤", example: "I can sing a song.", exampleTranslation: "Я умею петь песню." },
    { word: "I can't fly", translation: "Я не умею летать", emoji: "🪽", example: "I can't fly.", exampleTranslation: "Я не умею летать." },
    { word: "Can you jump?", translation: "Ты умеешь прыгать?", emoji: "🤸", example: "Can you jump?", exampleTranslation: "Ты умеешь прыгать?" },
    { word: "Yes, I can", translation: "Да, умею", emoji: "✅", example: "Yes, I can!", exampleTranslation: "Да, умею!" },
  ], example: (w) => withExample(w.example ?? w.word, w.exampleTranslation ?? w.translation) },
  { title: "Present simple", label: "Настоящее время", icon: "🔁", grammar: true, words: [
    { word: "I play", translation: "Я играю", emoji: "🎮", example: "I play every day.", exampleTranslation: "Я играю каждый день." },
    { word: "I read", translation: "Я читаю", emoji: "📖", example: "I read a book.", exampleTranslation: "Я читаю книгу." },
    { word: "I like", translation: "Мне нравится", emoji: "❤️", example: "I like apples.", exampleTranslation: "Мне нравятся яблоки." },
    { word: "He plays", translation: "Он играет", emoji: "⚽", example: "He plays football.", exampleTranslation: "Он играет в футбол." },
    { word: "She reads", translation: "Она читает", emoji: "📚", example: "She reads a story.", exampleTranslation: "Она читает рассказ." },
    { word: "We go", translation: "Мы идём", emoji: "🚶", example: "We go to school.", exampleTranslation: "Мы идём в школу." },
  ], example: (w) => withExample(w.example ?? w.word, w.exampleTranslation ?? w.translation) },
  { title: "Questions and answers", label: "Вопросы и ответы", icon: "💬", grammar: true, words: [
    { word: "What is this?", translation: "Что это?", emoji: "❓", example: "What is this? It is a book.", exampleTranslation: "Что это? Это книга." },
    { word: "Who is he?", translation: "Кто он?", emoji: "👦", example: "Who is he? He is Tom.", exampleTranslation: "Кто он? Он Том." },
    { word: "Where are you?", translation: "Где ты?", emoji: "📍", example: "Where are you? I am here.", exampleTranslation: "Где ты? Я здесь." },
    { word: "How old are you?", translation: "Сколько тебе лет?", emoji: "🎂", example: "I am six years old.", exampleTranslation: "Мне шесть лет." },
    { word: "Do you like it?", translation: "Тебе это нравится?", emoji: "❤️", example: "Yes, I like it.", exampleTranslation: "Да, мне это нравится." },
    { word: "What do you see?", translation: "Что ты видишь?", emoji: "👀", example: "I see a little fox.", exampleTranslation: "Я вижу маленького лисёнка." },
  ], example: (w) => withExample(w.example ?? w.word, w.exampleTranslation ?? w.translation) },
  { title: "Have got", label: "У меня есть", icon: "🎁", grammar: true, words: [
    { word: "I have got a dog", translation: "У меня есть собака", emoji: "🐶", example: "I have got a dog.", exampleTranslation: "У меня есть собака." },
    { word: "You have got a book", translation: "У тебя есть книга", emoji: "📘", example: "You have got a book.", exampleTranslation: "У тебя есть книга." },
    { word: "He has got a ball", translation: "У него есть мяч", emoji: "⚽", example: "He has got a ball.", exampleTranslation: "У него есть мяч." },
    { word: "She has got a cat", translation: "У неё есть кошка", emoji: "🐱", example: "She has got a cat.", exampleTranslation: "У неё есть кошка." },
    { word: "Have you got a toy?", translation: "У тебя есть игрушка?", emoji: "🧸", example: "Yes, I have.", exampleTranslation: "Да, есть." },
    { word: "I haven't got a bike", translation: "У меня нет велосипеда", emoji: "🚲", example: "I haven't got a bike.", exampleTranslation: "У меня нет велосипеда." },
  ], example: (w) => withExample(w.example ?? w.word, w.exampleTranslation ?? w.translation) },
  { title: "Present continuous", label: "Что происходит сейчас", icon: "🎬", grammar: true, words: [
    { word: "I am reading", translation: "Я читаю сейчас", emoji: "📖", example: "I am reading a book.", exampleTranslation: "Я сейчас читаю книгу." },
    { word: "You are playing", translation: "Ты играешь сейчас", emoji: "🎮", example: "You are playing.", exampleTranslation: "Ты сейчас играешь." },
    { word: "He is running", translation: "Он бежит", emoji: "🏃", example: "He is running.", exampleTranslation: "Он сейчас бежит." },
    { word: "She is singing", translation: "Она поёт", emoji: "🎤", example: "She is singing.", exampleTranslation: "Она сейчас поёт." },
    { word: "We are learning", translation: "Мы учимся", emoji: "📚", example: "We are learning English.", exampleTranslation: "Мы учим английский." },
    { word: "They are dancing", translation: "Они танцуют", emoji: "💃", example: "They are dancing.", exampleTranslation: "Они сейчас танцуют." },
  ], example: (w) => withExample(w.example ?? w.word, w.exampleTranslation ?? w.translation) },
  { title: "Everyday dialogues", label: "Мини-диалоги", icon: "🗣️", grammar: true, words: [
    { word: "Hello! How are you?", translation: "Привет! Как дела?", emoji: "👋", example: "Hello! How are you? — I'm fine, thank you.", exampleTranslation: "Привет! Как дела? — Хорошо, спасибо." },
    { word: "What's your name?", translation: "Как тебя зовут?", emoji: "🙂", example: "What's your name? — My name is Alex.", exampleTranslation: "Как тебя зовут? — Меня зовут Алекс." },
    { word: "How old are you?", translation: "Сколько тебе лет?", emoji: "🎂", example: "How old are you? — I'm seven.", exampleTranslation: "Сколько тебе лет? — Мне семь." },
    { word: "Do you like apples?", translation: "Тебе нравятся яблоки?", emoji: "🍎", example: "Do you like apples? — Yes, I do!", exampleTranslation: "Тебе нравятся яблоки? — Да!" },
    { word: "Can I have some water?", translation: "Можно мне воды?", emoji: "💧", example: "Can I have some water? — Here you are.", exampleTranslation: "Можно мне воды? — Вот, пожалуйста." },
    { word: "Where is my bag?", translation: "Где моя сумка?", emoji: "🎒", example: "Where is my bag? — It is on the chair.", exampleTranslation: "Где моя сумка? — Она на стуле." },
  ], example: (w) => withExample(w.example ?? w.word, w.exampleTranslation ?? w.translation) },
  { title: "Little stories", label: "Короткие истории", icon: "📚", grammar: true, words: [
    { word: "The fox wakes up.", translation: "Лисёнок просыпается.", emoji: "🦊", example: "The fox wakes up.", exampleTranslation: "Лисёнок просыпается." },
    { word: "The fox is hungry.", translation: "Лисёнок голоден.", emoji: "🍎", example: "The fox is hungry.", exampleTranslation: "Лисёнок голоден." },
    { word: "It sees a red apple.", translation: "Он видит красное яблоко.", emoji: "🍎", example: "It sees a red apple.", exampleTranslation: "Он видит красное яблоко." },
    { word: "The fox eats the apple.", translation: "Лисёнок ест яблоко.", emoji: "😋", example: "The fox eats the apple.", exampleTranslation: "Лисёнок ест яблоко." },
    { word: "Now the fox is happy.", translation: "Теперь лисёнок счастлив.", emoji: "😊", example: "Now the fox is happy.", exampleTranslation: "Теперь лисёнок счастлив." },
    { word: "Let's go and play!", translation: "Пойдём играть!", emoji: "⚽", example: "Let's go and play!", exampleTranslation: "Пойдём играть!" },
  ], example: (w) => withExample(w.example ?? w.word, w.exampleTranslation ?? w.translation) },
  { title: "There is / There are", label: "Есть и находятся", icon: "🏡", grammar: true, words: [
    { word: "There is a cat", translation: "Здесь есть кошка", emoji: "🐱", example: "There is a cat in the room.", exampleTranslation: "В комнате есть кошка." },
    { word: "There is a book", translation: "Здесь есть книга", emoji: "📘", example: "There is a book on the table.", exampleTranslation: "На столе есть книга." },
    { word: "There are two dogs", translation: "Здесь есть две собаки", emoji: "🐶", example: "There are two dogs in the park.", exampleTranslation: "В парке есть две собаки." },
    { word: "There are many toys", translation: "Здесь много игрушек", emoji: "🧸", example: "There are many toys in the box.", exampleTranslation: "В коробке много игрушек." },
    { word: "Is there a ball?", translation: "Здесь есть мяч?", emoji: "⚽", example: "Is there a ball under the chair?", exampleTranslation: "Под стулом есть мяч?" },
    { word: "Are there apples?", translation: "Здесь есть яблоки?", emoji: "🍎", example: "Are there apples in the bag?", exampleTranslation: "В сумке есть яблоки?" },
  ], example: (w) => withExample(w.example ?? w.word, w.exampleTranslation ?? w.translation) },
  { title: "Possessives", label: "Чей? Мой, твой, его, её", icon: "🎒", grammar: true, words: [
    { word: "my book", translation: "моя книга", emoji: "📘", example: "This is my book.", exampleTranslation: "Это моя книга." },
    { word: "your bag", translation: "твоя сумка", emoji: "🎒", example: "Is this your bag?", exampleTranslation: "Это твоя сумка?" },
    { word: "his ball", translation: "его мяч", emoji: "⚽", example: "This is his ball.", exampleTranslation: "Это его мяч." },
    { word: "her doll", translation: "её кукла", emoji: "🪆", example: "That is her doll.", exampleTranslation: "Вон та кукла — её." },
    { word: "our house", translation: "наш дом", emoji: "🏠", example: "Our house is big.", exampleTranslation: "Наш дом большой." },
    { word: "their cat", translation: "их кошка", emoji: "🐱", example: "Their cat is small.", exampleTranslation: "Их кошка маленькая." },
  ], example: (w) => withExample(w.example ?? w.word, w.exampleTranslation ?? w.translation) },
  { title: "Past simple", label: "Прошедшее время", icon: "🕰️", grammar: true, words: [
    { word: "I played", translation: "Я играл", emoji: "⚽", example: "I played with my friends.", exampleTranslation: "Я играл с друзьями." },
    { word: "I walked", translation: "Я гулял", emoji: "🚶", example: "I walked in the park.", exampleTranslation: "Я гулял в парке." },
    { word: "I watched", translation: "Я смотрел", emoji: "📺", example: "I watched a cartoon.", exampleTranslation: "Я смотрел мультфильм." },
    { word: "I went", translation: "Я ходил / ездил", emoji: "🚌", example: "I went to school.", exampleTranslation: "Я ходил в школу." },
    { word: "I saw", translation: "Я увидел", emoji: "👀", example: "I saw a little bird.", exampleTranslation: "Я увидел маленькую птицу." },
    { word: "I had", translation: "У меня было", emoji: "🍎", example: "I had an apple.", exampleTranslation: "У меня было яблоко." },
  ], example: (w) => withExample(w.example ?? w.word, w.exampleTranslation ?? w.translation) },
];

const STAGE_SIZE = 6;
const ORDERS = [
  [0, 1, 2, 3, 4, 5],
  [1, 3, 5, 0, 2, 4],
  [5, 4, 3, 2, 1, 0],
];
const EXERCISE_SETS: EnglishExerciseType[][] = [
  ["listen", "match", "spell"],
  ["sentence", "build", "repeat"],
  ["mixed", "spell", "sentence", "build"],
];

type CourseUnit = Unit & { allWords: EnglishWord[]; stage: number };
const ALL_UNITS: CourseUnit[] = [
  ...BASE_UNITS.flatMap((unit) => [
    { ...unit, title: `${unit.title} · 1`, label: `${unit.label} · часть 1`, allWords: unit.words, stage: 0, words: unit.words.slice(0, STAGE_SIZE) },
  ]),
  ...BASE_UNITS.map((unit) => ({ ...unit, title: `${unit.title} · 2`, label: `${unit.label} · часть 2`, allWords: unit.words, stage: 1, words: unit.words.slice(STAGE_SIZE, STAGE_SIZE * 2) })),
  ...EXTRA_UNITS.flatMap((unit) => [
    { ...unit, title: `${unit.title} · 1`, label: `${unit.label} · часть 1`, allWords: unit.words, stage: 0, words: unit.words.slice(0, STAGE_SIZE) },
  ]),
  ...EXTRA_UNITS.map((unit) => ({ ...unit, title: `${unit.title} · 2`, label: `${unit.label} · часть 2`, allWords: unit.words, stage: 1, words: unit.words.slice(STAGE_SIZE, STAGE_SIZE * 2) })),
  ...GRAMMAR_UNITS.map((unit) => ({ ...unit, allWords: unit.words, stage: 0 })),
];

export const ENGLISH_COURSE_UNITS = ALL_UNITS.map((unit, index) => ({
  label: unit.label,
  title: unit.title,
  icon: unit.icon,
  firstLesson: index * 3,
  size: 3,
  grammar: !!unit.grammar,
  wordCount: unit.words.length,
}));

export const ENGLISH_COURSE_LESSONS = ALL_UNITS.flatMap((unit, unitIndex) => {
  const exampleFor = (item: EnglishWord) => unit.example(item);
  return [
    { title: unit.title, description: "Услышь и запомни", descriptionEn: "Listen and learn", prompt: (item: EnglishWord) => item.word.toLowerCase() },
    { title: "Понимай фразы", description: "Пойми смысл предложения", descriptionEn: "Understand a sentence", prompt: (item: EnglishWord) => exampleFor(item).sentence },
    { title: "Проверка знаний", description: "Повтори и закрепи", descriptionEn: "Review and practice", prompt: (item: EnglishWord) => exampleFor(item).sentence },
  ].map((lesson, lessonOrder) => ({
    ...lesson,
    words: unit.words,
    allWords: unit.allWords,
    unitIndex,
    order: ORDERS[lessonOrder],
    exerciseTypes: EXERCISE_SETS[lessonOrder],
    example: exampleFor,
    grammar: !!unit.grammar,
    repeat: lessonOrder === 1,
  }));
});
