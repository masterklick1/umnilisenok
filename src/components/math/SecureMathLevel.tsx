import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Volume2 } from "lucide-react";
import { speak } from "@/lib/sound";
import { useToast } from "@/hooks/use-toast";
import { useSecureMathSession, type MathExerciseType } from "@/hooks/useSecureMathSession";

const LEVEL_TYPES: Record<number, { type: MathExerciseType; title: string; emoji: string }[]> = {
  1: [{type:"count",title:"Кормление животных",emoji:"🍎"},{type:"shapes",title:"Найди пару",emoji:"🔷"},{type:"sort",title:"Сортировка",emoji:"📦"},{type:"compare",title:"Больше-меньше",emoji:"🍊"},{type:"colors",title:"Цвета",emoji:"🎨"},{type:"bigsmall",title:"Большой-маленький",emoji:"🔍"}],
  2: [{type:"abacus",title:"Счёты-абак",emoji:"🧮"},{type:"building",title:"Строим домики",emoji:"🏗️"},{type:"3dshapes",title:"Объёмные фигуры",emoji:"🎲"},{type:"patterns",title:"Узоры",emoji:"🔢"},{type:"neighbors",title:"Соседи числа",emoji:"🔢"},{type:"comparenum",title:"Сравни числа",emoji:"⚖️"}],
  3: [{type:"count20",title:"Счёт до 20",emoji:"🔢"},{type:"problems",title:"Решаем задачи",emoji:"📝"},{type:"measurement",title:"Измеряем",emoji:"📏"},{type:"charts",title:"Графики",emoji:"📊"},{type:"doubles",title:"Удвоение",emoji:"✖️"},{type:"missing",title:"Найди пропуск",emoji:"❓"}],
  4: [{type:"count100",title:"Чётные и нечётные",emoji:"💯"},{type:"multiplication",title:"Умножение",emoji:"✖️"},{type:"puzzles",title:"Головоломки",emoji:"🧩"},{type:"spatial",title:"Пространство",emoji:"🎲"},{type:"division",title:"Деление",emoji:"➗"},{type:"addbig",title:"Сложение до 100",emoji:"➕"}],
};
const TITLES: Record<number, [string, string, string, string]> = {1:["Малыш-математик","Little Mathematician","3–4 года","Ages 3–4"],2:["Юный математик","Young Mathematician","4–5 лет","Ages 4–5"],3:["Исследователь чисел","Number Explorer","5–6 лет","Ages 5–6"],4:["Мастер чисел","Number Master","6–7 лет","Ages 6–7"]};
const COLOR: Record<string,string> = {red:"красный",blue:"синий",yellow:"жёлтый",green:"зелёный",orange:"оранжевый",purple:"фиолетовый"};
const SHAPE: Record<string,string> = {circle:"🔵",square:"🟦",triangle:"🔺",star:"⭐",cube:"🎲",sphere:"⚽",pyramid:"🔺",cylinder:"🥫"};

export function SecureMathLevel({ level, onBack, initialExerciseType }: { level: 1|2|3|4; onBack:()=>void; initialExerciseType?: MathExerciseType }) {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const { session, busy, error, startSession, submitAnswer, clearSession } = useSecureMathSession();
  const [score,setScore] = useState(0);
  const [total,setTotal] = useState(0);
  const [selected,setSelected] = useState<number[]>([]);
  const [feedback,setFeedback] = useState<string|null>(null);
  const [done,setDone] = useState(false);
  const [activeLesson,setActiveLesson] = useState<MathExerciseType | null>(initialExerciseType ?? null);
  const [practicePassed,setPracticePassed] = useState(false);
  const [practiceFeedback,setPracticeFeedback] = useState<string | null>(null);
  const items = LEVEL_TYPES[level].map((item) => ({ ...item, title: t(item.title, ({ "Кормление животных": "Feed the animals", "Найди пару": "Find a match", "Сортировка": "Sorting", "Больше-меньше": "More or less", "Цвета": "Colors", "Большой-маленький": "Big and small", "Счёты-абак": "Abacus", "Строим домики": "Number houses", "Объёмные фигуры": "3D shapes", "Узоры": "Patterns", "Соседи числа": "Number neighbors", "Сравни числа": "Compare numbers", "Счёт до 20": "Counting to 20", "Решаем задачи": "Word problems", "Измеряем": "Measurement", "Графики": "Charts", "Удвоение": "Doubles", "Найди пропуск": "Find the missing number", "Чётные и нечётные": "Even and odd", "Умножение": "Multiplication", "Головоломки": "Puzzles", "Пространство": "Spatial reasoning", "Деление": "Division", "Сложение до 100": "Addition to 100" } as Record<string,string>)[item.title] ?? item.title) }));
  const p = session?.presentation ?? {};
  const type = session?.exercise_type;
  // Every secure exercise family has a spoken instruction in both app languages.
  const speechPrompts: Partial<Record<MathExerciseType, [string, string]>> = {
    count: ["Посчитай предметы и выбери правильное число.", "Count the objects and choose the correct number."],
    shapes: ["Посмотри на фигуру и найди такую же.", "Look at the shape and find the matching shape."],
    sort: ["Расположи предметы от самого маленького к самому большому.", "Put the objects in order from smallest to biggest."],
    compare: ["Посмотри на две группы предметов. Выбери, где больше.", "Look at the two groups of objects. Choose the group with more."],
    colors: ["Послушай название цвета и найди его среди вариантов.", "Listen to the color name and find it among the choices."],
    bigsmall: ["Посмотри внимательно и выбери предмет нужного размера.", "Look carefully and choose the object with the requested size."],
    abacus: ["Посчитай бусины на счётах и выбери правильное число.", "Count the beads on the abacus and choose the correct number."],
    building: ["Посмотри на домик числа. Сложи числа в комнатах и найди целое.", "Look at the number house. Add the numbers in the rooms to find the total."],
    "3dshapes": ["Рассмотри объёмную фигуру и выбери правильный ответ.", "Look at the solid shape and choose the correct answer."],
    patterns: ["Посмотри на узор и выбери, что должно быть следующим.", "Look at the pattern and choose what comes next."],
    neighbors: ["Посмотри на число и найди его следующего соседа.", "Look at the number and find the next number."],
    comparenum: ["Сравни числа и выбери большее.", "Compare the numbers and choose the greater one."],
    count20: ["Посчитай десятки и единицы. Выбери число, которое получилось.", "Count the tens and ones. Choose the number they make."],
    problems: ["Послушай задачу, подумай и выбери правильный ответ.", "Listen to the word problem, think it through, and choose the correct answer."],
    measurement: ["Сравни предметы по длине, высоте или весу и выбери правильный.", "Compare the objects by length, height, or weight and choose the correct one."],
    charts: ["Посмотри на диаграмму и найди, чего больше всего.", "Look at the chart and find which group has the most."],
    doubles: ["Сделай два одинаковых набора и посчитай, сколько получится вместе.", "Make two equal groups and count how many there are altogether."],
    missing: ["Найди пропущенное число в равенстве.", "Find the missing number in the equation."],
    count100: ["Определи, чётное число или нечётное.", "Decide whether the number is even or odd."],
    multiplication: ["Посчитай предметы в одинаковых группах и выбери произведение.", "Count the objects in equal groups and choose the product."],
    puzzles: ["Найди правило числового ряда и продолжи его.", "Find the rule in the number sequence and continue it."],
    spatial: ["Посмотри на расположение предметов и найди нужное место.", "Look at where the objects are and find the requested position."],
    division: ["Раздели предметы поровну на группы и выбери ответ.", "Share the objects equally between the groups and choose the answer."],
    addbig: ["Реши пример на сложение и выбери правильный ответ.", "Solve the addition problem and choose the correct answer."],
  };
  const speechPrompt = type ? speechPrompts[type] ?? null : null;

  const lessonGuides: Partial<Record<MathExerciseType, { ru: string; en: string; example: string; goal: string; goalEn: string }>> = {
    count: { ru: "Давай посчитаем вместе. Касайся каждого предмета и называй числа по порядку: один, два, три… Последнее число подскажет, сколько всего предметов.", en: "Let's count together. Touch each object and say the numbers in order: one, two, three… The last number tells us how many objects there are.", example: "🍎  🍎  🍎  →  1, 2, 3", goal: "Научимся считать предметы до пяти.", goalEn: "Learn to count objects up to five." },
    shapes: { ru: "У каждой фигуры своя форма. Круг круглый, квадрат имеет четыре стороны, а у треугольника три угла. Найди такую же фигуру.", en: "Every shape has its own form. A circle is round, a square has four sides, and a triangle has three corners. Find the matching shape.", example: "🔵   🟦   🔺   ⭐", goal: "Научимся узнавать и сравнивать формы.", goalEn: "Learn to recognize and compare shapes." },
    sort: { ru: "Предметы бывают маленькими, средними и большими. Сначала найди самый маленький, затем средний, а потом самый большой.", en: "Objects can be small, medium, and big. Find the smallest first, then the medium one, and finally the biggest.", example: "🟢  →  🟢  →  🟢", goal: "Научимся сравнивать размеры и располагать предметы по порядку.", goalEn: "Learn to compare sizes and put objects in order." },
    compare: { ru: "Посмотри на две группы. В какой группе предметов больше? Можно считать по одному и сравнить числа.", en: "Look at the two groups. Which group has more objects? Count them one by one and compare the numbers.", example: "🍊 🍊   больше, чем   🍊", goal: "Научимся понимать, где больше и где меньше.", goalEn: "Learn to tell which group has more or fewer objects." },
    colors: { ru: "Посмотри на цветной образец и запомни его. Затем найди такой же цвет среди вариантов.", en: "Look at the color sample and remember it. Then find the same color among the choices.", example: "🔴  🔵  🟡  🟢", goal: "Научимся узнавать и называть основные цвета.", goalEn: "Learn to recognize and name basic colors." },
    bigsmall: { ru: "Один и тот же предмет может быть большим или маленьким. Сравни картинки и выбери тот размер, о котором попросит лисёнок.", en: "The same object can be big or small. Compare the pictures and choose the size the little fox asks for.", example: "🐘  большой     🐘  маленький", goal: "Научимся различать большой и маленький.", goalEn: "Learn to tell big and small apart." },
    abacus: { ru: "На счётах каждая бусина обозначает одну единицу. Передвигай бусины по одной и считай вслух. Когда передвинул пять, можно увидеть: пять — это половина от десяти.", en: "Each bead on the abacus represents one unit. Move the beads one at a time and count aloud. When five are moved, you can see that five is half of ten.", example: "⚪ ⚪ ⚪ ⚪ ⚪  →  5", goal: "Научимся считать до десяти и представлять количество на счётах.", goalEn: "Learn to count to ten and show quantities on an abacus." },
    building: { ru: "Число можно разложить на две части. Представь домик: две комнаты — это части, а крыша показывает целое число. Сложи числа из комнат, чтобы узнать, сколько всего.", en: "A number can be split into two parts. Imagine a house: the two rooms are the parts, and the roof shows the whole number. Add the room numbers to find the total.", example: "2 + 3 = 5", goal: "Научимся составлять число из двух частей.", goalEn: "Learn to make a number from two parts." },
    "3dshapes": { ru: "Объёмные фигуры можно держать в руках и рассматривать со всех сторон. Шар катится, куб имеет плоские грани, цилиндр похож на банку, а пирамида заканчивается вершиной.", en: "Solid shapes can be held and viewed from every side. A sphere rolls, a cube has flat faces, a cylinder looks like a can, and a pyramid has a pointed top.", example: "⚽ шар   🎲 куб   🥫 цилиндр", goal: "Научимся узнавать объёмные фигуры вокруг нас.", goalEn: "Learn to recognize solid shapes around us." },
    patterns: { ru: "Узор повторяется по правилу. Посмотри на первые элементы и найди, что повторяется: например, круг, квадрат, круг, квадрат. Следующим снова будет круг.", en: "A pattern follows a rule. Look at the first items and find what repeats: for example, circle, square, circle, square. The next one will be a circle again.", example: "🔴 🔵 🔴 🔵  →  🔴", goal: "Научимся замечать правило и продолжать узор.", goalEn: "Learn to spot a rule and continue a pattern." },
    neighbors: { ru: "У каждого числа есть соседи. Сосед слева на один меньше, а сосед справа на один больше. Считай по порядку, чтобы найти следующее число.", en: "Every number has neighbors. The neighbor on the left is one less, and the neighbor on the right is one more. Count in order to find the next number.", example: "6, 7, 8", goal: "Научимся находить следующее число в числовом ряду.", goalEn: "Learn to find the next number in a sequence." },
    comparenum: { ru: "Чтобы сравнить два числа, посчитай их или посмотри, какое из них стоит дальше при счёте. Чем дальше число, тем оно больше.", en: "To compare two numbers, count them or see which one comes later when counting. The number farther along is greater.", example: "8 > 5", goal: "Научимся сравнивать числа до десяти.", goalEn: "Learn to compare numbers up to ten." },
    count20: { ru: "Десять единиц составляют один десяток. Сначала посчитай полную рамку из десяти точек, затем оставшиеся точки. Соедини десяток и единицы.", en: "Ten ones make one ten. First count the full frame of ten dots, then count the remaining dots. Put the ten and ones together.", example: "10 + 4 = 14", goal: "Научимся считать до двадцати, выделяя десятки и единицы.", goalEn: "Learn to count to twenty using tens and ones." },
    problems: { ru: "В задаче важно понять, что происходит. Если предметы добавили — сложи. Если часть забрали — вычти. Нарисуй или посчитай предметы, чтобы найти ответ.", en: "In a word problem, first understand what happened. If items are added, add. If some are taken away, subtract. Draw or count the objects to find the answer.", example: "3 яблока + 2 яблока = 5", goal: "Научимся решать простые задачи на сложение и вычитание.", goalEn: "Learn to solve simple addition and subtraction word problems." },
    measurement: { ru: "Предметы можно сравнивать по длине, высоте и весу. Сравнивай один и тот же признак: например, какая полоска длиннее или какой предмет тяжелее.", en: "Objects can be compared by length, height, and weight. Compare the same property, such as which bar is longer or which object is heavier.", example: "📏 3 деления  <  5 делений", goal: "Научимся сравнивать величины по простой шкале.", goalEn: "Learn to compare quantities using a simple scale." },
    charts: { ru: "Столбчатая диаграмма помогает сравнивать количества. Каждый столбик показывает число предметов. Самый высокий столбик означает самое большое количество.", en: "A bar chart helps compare quantities. Each bar shows how many items there are. The tallest bar represents the greatest amount.", example: "🍎 ▮▮▮   🍐 ▮▮   🍊 ▮▮▮▮", goal: "Научимся читать простую диаграмму и находить большее количество.", goalEn: "Learn to read a simple chart and find the greatest amount." },
    doubles: { ru: "Удвоить число — значит взять столько же ещё раз. Два одинаковых набора можно сложить: три и ещё три — это шесть.", en: "To double a number means to take the same amount one more time. Add two equal groups: three and three more make six.", example: "3 + 3 = 6", goal: "Научимся находить удвоенное число.", goalEn: "Learn to find the double of a number." },
    missing: { ru: "В равенстве может быть неизвестное число. Подумай, какое число нужно прибавить, чтобы получить результат. Можно считать от первого числа до суммы.", en: "An equation can contain an unknown number. Think about what number must be added to reach the total. You can count up from the first number to the sum.", example: "4 + ? = 7  →  3", goal: "Научимся находить пропущенное слагаемое.", goalEn: "Learn to find the missing addend." },
    count100: { ru: "Чётные числа можно разделить на пары без остатка. У нечётных останется один предмет без пары. Посмотри на последнюю цифру числа: 0, 2, 4, 6, 8 — чётные; 1, 3, 5, 7, 9 — нечётные.", en: "Even numbers can be split into pairs with none left over. An odd number leaves one item without a pair. Look at the last digit: 0, 2, 4, 6, 8 are even; 1, 3, 5, 7, 9 are odd.", example: "8 = 4 пары   |   7 = 3 пары и 1", goal: "Научимся различать чётные и нечётные числа до ста.", goalEn: "Learn to identify even and odd numbers up to one hundred." },
    multiplication: { ru: "Умножение — это быстрый способ сложить одинаковые группы. Если есть три группы по два предмета, это два плюс два плюс два, то есть шесть.", en: "Multiplication is a quick way to add equal groups. Three groups of two items means two plus two plus two, which equals six.", example: "2 + 2 + 2 = 3 × 2 = 6", goal: "Поймём умножение как одинаковые группы.", goalEn: "Understand multiplication as equal groups." },
    puzzles: { ru: "В числовом ряду числа идут по правилу. Найди, на сколько увеличивается каждое число: на один, два или другое значение. Применяй то же правило дальше.", en: "Numbers in a sequence follow a rule. Find how much each number increases by: one, two, or another amount. Continue using the same rule.", example: "2 → 4 → 6 → 8", goal: "Научимся находить закономерность в числовых рядах.", goalEn: "Learn to find patterns in number sequences." },
    spatial: { ru: "Чтобы описать место предмета, используй слова: сверху, снизу, слева и справа. Сначала найди нужную клетку, затем посмотри, какой предмет в ней находится.", en: "Use the words top, bottom, left, and right to describe where an object is. First find the requested cell, then look at the object inside it.", example: "⬅️ слева   ⬆️ сверху", goal: "Научимся ориентироваться на простой сетке.", goalEn: "Learn to navigate a simple grid." },
    division: { ru: "Деление помогает разделить предметы поровну. Раздавай по одному предмету в каждую группу, пока все предметы не закончатся. В каждой группе должно быть одинаково.", en: "Division helps share items equally. Give one item to each group until all items are shared. Every group should have the same amount.", example: "8 конфет ÷ 2 группы = 4", goal: "Научимся делить предметы на равные группы.", goalEn: "Learn to share objects into equal groups." },
    addbig: { ru: "При сложении двузначных чисел удобно сначала сложить десятки, затем единицы. Если единиц получилось десять или больше, объедини десять единиц в один десяток.", en: "When adding two-digit numbers, add the tens first and then the ones. If the ones make ten or more, regroup ten ones as one ten.", example: "20 + 13 = 33", goal: "Научимся складывать числа в пределах ста.", goalEn: "Learn to add numbers up to one hundred." },
  };
  const practiceCards: Partial<Record<MathExerciseType, { question: [string, string]; visual: string; choices: { label: [string, string]; value: string }[]; correct: string }>> = {
    count: { question: ["Сколько здесь яблок?","How many apples are here?"], visual: "🍎  🍎  🍎", choices: [{label:["Два","Two"],value:"2"},{label:["Три","Three"],value:"3"},{label:["Четыре","Four"],value:"4"}], correct:"3" },
    shapes: { question: ["Найди круг.","Find the circle."], visual: "🔵   🟦   🔺", choices: [{label:["Круг","Circle"],value:"circle"},{label:["Квадрат","Square"],value:"square"},{label:["Треугольник","Triangle"],value:"triangle"}], correct:"circle" },
    sort: { question: ["Что меньше?","Which one is smaller?"], visual: "🟢       🟢", choices: [{label:["Первый","First"],value:"small"},{label:["Второй","Second"],value:"big"}], correct:"small" },
    compare: { question: ["Где больше апельсинов?","Which group has more oranges?"], visual: "🍊 🍊 🍊       🍊", choices: [{label:["В первой группе","First group"],value:"first"},{label:["Во второй группе","Second group"],value:"second"}], correct:"first" },
    colors: { question: ["Какой кружок синий?","Which circle is blue?"], visual: "🔴   🔵   🟡", choices: [{label:["Красный","Red"],value:"red"},{label:["Синий","Blue"],value:"blue"},{label:["Жёлтый","Yellow"],value:"yellow"}], correct:"blue" },
    bigsmall: { question: ["Покажи большого слона.","Choose the big elephant."], visual: "🐘       🐘", choices: [{label:["Маленький","Small"],value:"small"},{label:["Большой","Big"],value:"big"}], correct:"big" },
    abacus: { question: ["Сколько бусин передвинуто?","How many beads have moved?"], visual: "🔴 🔴 🔴 🔴", choices: [{label:["Три","Three"],value:"3"},{label:["Четыре","Four"],value:"4"},{label:["Пять","Five"],value:"5"}], correct:"4" },
    building: { question: ["Сколько будет 2 и ещё 3?","What is 2 and 3 more?"], visual: "🏠  2 + 3 = ?", choices: [{label:["4","4"],value:"4"},{label:["5","5"],value:"5"},{label:["6","6"],value:"6"}], correct:"5" },
    "3dshapes": { question: ["Какая фигура похожа на мяч?","Which shape looks like a ball?"], visual: "⚽", choices: [{label:["Куб","Cube"],value:"cube"},{label:["Шар","Sphere"],value:"sphere"},{label:["Цилиндр","Cylinder"],value:"cylinder"}], correct:"sphere" },
    patterns: { question: ["Что будет дальше?","What comes next?"], visual: "🔴 🔵 🔴 🔵 ?", choices: [{label:["🔴","🔴"],value:"red"},{label:["🔵","🔵"],value:"blue"},{label:["🟡","🟡"],value:"yellow"}], correct:"red" },
    neighbors: { question: ["Какое число идёт после 6?","Which number comes after 6?"], visual: "5  →  6  →  ?", choices: [{label:["5","5"],value:"5"},{label:["7","7"],value:"7"},{label:["8","8"],value:"8"}], correct:"7" },
    comparenum: { question: ["Какое число больше?","Which number is greater?"], visual: "8     5", choices: [{label:["8","8"],value:"8"},{label:["5","5"],value:"5"},{label:["Одинаковые","Equal"],value:"equal"}], correct:"8" },
    count20: { question: ["Сколько получится: один десяток и четыре единицы?","How many is one ten and four ones?"], visual: "10 + 4 = ?", choices: [{label:["12","12"],value:"12"},{label:["14","14"],value:"14"},{label:["15","15"],value:"15"}], correct:"14" },
    problems: { question: ["Было 3 яблока, добавили ещё 2. Сколько стало?","There were 3 apples and 2 more were added. How many now?"], visual: "🍎 🍎 🍎  +  🍎 🍎", choices: [{label:["4","4"],value:"4"},{label:["5","5"],value:"5"},{label:["6","6"],value:"6"}], correct:"5" },
    measurement: { question: ["Какая полоска длиннее?","Which bar is longer?"], visual: "🟦 ▰▰▰     🟩 ▰▰▰▰▰", choices: [{label:["Синяя","Blue"],value:"blue"},{label:["Зелёная","Green"],value:"green"},{label:["Одинаковые","Equal"],value:"equal"}], correct:"green" },
    charts: { question: ["У кого больше всего?","Which has the most?"], visual: "🍎 ▮▮   🍐 ▮▮▮   🍊 ▮", choices: [{label:["Яблок","Apples"],value:"apples"},{label:["Груш","Pears"],value:"pears"},{label:["Апельсинов","Oranges"],value:"oranges"}], correct:"pears" },
    doubles: { question: ["Сколько будет два раза по 3?","What is double 3?"], visual: "⭐ ⭐ ⭐  +  ⭐ ⭐ ⭐", choices: [{label:["5","5"],value:"5"},{label:["6","6"],value:"6"},{label:["7","7"],value:"7"}], correct:"6" },
    missing: { question: ["Какое число пропущено?","Which number is missing?"], visual: "4 + ? = 7", choices: [{label:["2","2"],value:"2"},{label:["3","3"],value:"3"},{label:["4","4"],value:"4"}], correct:"3" },
    count100: { question: ["Число 28 чётное или нечётное?","Is 28 even or odd?"], visual: "28", choices: [{label:["Чётное","Even"],value:"even"},{label:["Нечётное","Odd"],value:"odd"}], correct:"even" },
    multiplication: { question: ["Сколько всего: 3 группы по 2?","How many are 3 groups of 2?"], visual: "🍎🍎  🍎🍎  🍎🍎", choices: [{label:["5","5"],value:"5"},{label:["6","6"],value:"6"},{label:["8","8"],value:"8"}], correct:"6" },
    puzzles: { question: ["Продолжи ряд: 2, 4, 6, ...","Continue: 2, 4, 6, ..."], visual: "2 → 4 → 6 → ?", choices: [{label:["7","7"],value:"7"},{label:["8","8"],value:"8"},{label:["10","10"],value:"10"}], correct:"8" },
    spatial: { question: ["Что находится сверху справа?","What is at the top right?"], visual: "🐶 | 🚗\n🌳 | ⭐", choices: [{label:["Собака","Dog"],value:"🐶"},{label:["Машина","Car"],value:"🚗"},{label:["Звезда","Star"],value:"⭐"}], correct:"🚗" },
    division: { question: ["Раздели 8 конфет на 2 группы поровну. Сколько в каждой?","Share 8 candies equally into 2 groups. How many in each?"], visual: "🍬🍬🍬🍬🍬🍬🍬🍬 ÷ 2", choices: [{label:["3","3"],value:"3"},{label:["4","4"],value:"4"},{label:["5","5"],value:"5"}], correct:"4" },
    addbig: { question: ["Сколько будет 20 + 13?","What is 20 + 13?"], visual: "20 + 13 = ?", choices: [{label:["23","23"],value:"23"},{label:["33","33"],value:"33"},{label:["43","43"],value:"43"}], correct:"33" },
  };
  const begin = async (exercise: MathExerciseType) => {
    setSelected([]); setFeedback(null); setDone(false); clearSession();
    try { await startSession(level, exercise); }
    catch (e) { toast({title:t("Не удалось загрузить задание","Could not load exercise"),description:e instanceof Error?e.message:String(e),variant:"destructive"}); }
  };
  const answer = async (value: string) => {
    if (!session || busy || done) return;
    try {
      const result = await submitAnswer(value);
      if (result.correct) {
        setTotal(v=>v+1);
        setScore(v=>v+1); setDone(true); setSelected([]); setFeedback(t("Правильно! Молодец! +1 ⭐","+1 ⭐ Correct! Well done!"));
        toast({title:t("Правильно!","Correct!"),description:t("+1 звезда и 10 опыта","+1 star and 10 XP")});
      } else if (result.session_status === "failed") {
        setTotal(v=>v+1);
        setDone(true); setSelected([]); setFeedback(t("Попытки закончились. Попробуем новое задание!","No attempts left. Let's try a new exercise!"));
      } else {
        // A wrong ordered sequence must be fully retryable: unlock every item.
        setSelected([]);
        setFeedback(t(`Неверно. Осталось попыток: ${result.remaining_attempts}`,`Not quite. Attempts left: ${result.remaining_attempts}`));
      }
    } catch(e) {
      setSelected([]);
      toast({title:t("Ошибка проверки","Answer check failed"),description:e instanceof Error?e.message:String(e),variant:"destructive"});
    }
  };
  // Keep the navigation inside the current math level until the topic list is reached.
  const handleBack = () => {
    if (session) {
      clearSession();
      setSelected([]);
      setFeedback(null);
      setDone(false);
      setPracticePassed(false);
      setPracticeFeedback(null);
      setActiveLesson(null);
      return;
    }
    if (activeLesson) {
      setActiveLesson(null);
      setPracticePassed(false);
      setPracticeFeedback(null);
      return;
    }
    onBack();
  };
  const next = () => { if(type) void begin(type); };
  const field = (key:string, fallback="") => String(p[key] ?? fallback);
  const arr = (key:string): unknown[] => Array.isArray(p[key]) ? p[key] as unknown[] : [];
  const options = arr("options").length ? arr("options") : arr("choices").length ? arr("choices") : arr("answer_options").length ? arr("answer_options") : type==="charts" ? arr("labels") : [];
  const optionButton = (v:unknown, i:number) => {
    const value = String(v);
    const label = (type==="shapes" || type==="3dshapes") ? (SHAPE[value] ?? value)
      : type==="colors" ? ({red:"🔴",blue:"🔵",yellow:"🟡",green:"🟢",orange:"🟠",purple:"🟣"} as Record<string,string>)[value] ?? value
      : type==="count100" ? (value==="even" ? t("Чётное","Even") : t("Нечётное","Odd"))
      : value;
    return <Button key={i} disabled={busy||done} variant="outline" className="h-20 text-3xl" onClick={()=>void answer(value)}>{label}</Button>;
  };
  const question = () => {
    switch(type) {
      case "count": return <><h2 className="text-2xl font-bold mb-5">{t("Сколько предметов?","How many items?")}</h2><div className="text-5xl mb-6">{field("emoji","🟠").repeat(Math.min(20,Number(p.count)||1))}</div></>;
      case "abacus": return <><h2 className="text-2xl font-bold mb-5">{t("Посчитай бусины на счётах","Count the beads on the abacus")}</h2><div className="mx-auto mb-6 max-w-xl rounded-2xl border-4 border-amber-700/70 bg-amber-50 p-5 shadow-inner"><div className="mb-3 h-2 rounded-full bg-amber-800"/><div className="flex flex-wrap justify-center gap-2">{Array.from({length:10},(_,i)=><span key={i} className={`h-8 w-8 rounded-full border-2 border-amber-800 shadow-sm ${i<Number(p.count)?"bg-rose-500":"bg-white"}`}/>)}</div><div className="mt-3 h-2 rounded-full bg-amber-800"/></div><p className="mb-4 text-lg text-muted-foreground">{t("Сколько бусин передвинуто?","How many beads have moved?")}</p></>;
      case "shapes": case "3dshapes": return <><h2 className="text-2xl font-bold mb-5">{t("Найди такую же фигуру:","Find the matching shape:")}</h2><div className="text-8xl mb-6">{SHAPE[field("target")]??field("target")}</div></>;
      case "sort": return <><h2 className="text-2xl font-bold mb-5">{t("Нажимай от маленького к большому","Tap from smallest to biggest")}</h2><div className="flex justify-center gap-4 mb-5">{arr("items").map((x:any)=><Button key={x.id} disabled={selected.includes(Number(x.id))||busy||done} onClick={()=>{const n=[...selected,Number(x.id)];setSelected(n);if(n.length===3)void answer(JSON.stringify(n));}} className="min-h-24 min-w-24 bg-white/90 text-foreground hover:bg-white" style={{fontSize:`${1.1 + Number(x.size || 1) * 0.8}rem`}}>{x.label}</Button>)}</div><p>{selected.length}/3</p></>;
      case "compare": case "comparenum": return <><h2 className="text-2xl font-bold mb-5">{t("Какое число больше?","Which number is bigger?")}</h2><div className="grid grid-cols-2 gap-4 text-5xl">{["a","b"].map(k=><Button key={k} disabled={busy||done} className="h-28 text-5xl" onClick={()=>void answer(k)}>{field(k)}</Button>)}</div></>;
      case "colors": return <><h2 className="text-2xl font-bold mb-5">{t("Найди цвет:","Find the color:")} {t(COLOR[field("target")]??field("target"),field("target"))}</h2></>;
      case "bigsmall": return <><h2 className="text-2xl font-bold mb-5">{t("Нажми нужный размер:","Choose the requested size:")} {t(field("target")==="big"?"БОЛЬШОЙ":"МАЛЕНЬКИЙ",field("target").toUpperCase())}</h2><div className="grid grid-cols-2 gap-4">{(["left","right"] as const).map(k=><Button key={k} disabled={busy||done} className="h-28 text-6xl" onClick={()=>void answer(k)}><span aria-hidden="true" style={{fontSize:field(k+"_size")==="big"?"5.5rem":"2.5rem",lineHeight:1.1,transition:"font-size 250ms ease"}}>{field("emoji","⭐")}</span><span className="text-sm font-semibold">{field(k+"_size")==="big"?t("Большой","Big"):t("Маленький","Small")}</span></Button>)}</div></>;
      case "building": { const parts=field("expression").split(" "); return <><h2 className="text-2xl font-bold mb-5">{t("Построй домик числа","Build the number house")}</h2><div className="mx-auto mb-5 max-w-sm overflow-hidden rounded-2xl border-4 border-amber-700 bg-amber-50 shadow-lg"><div className="bg-amber-700 px-4 py-3 text-center text-3xl font-black text-white">?</div><div className="grid grid-cols-2 gap-2 p-3"><div className="rounded-xl border-2 border-sky-500 bg-sky-100 p-5 text-4xl font-black text-sky-900">{parts[0]??"?"}</div><div className="rounded-xl border-2 border-emerald-500 bg-emerald-100 p-5 text-4xl font-black text-emerald-900">{parts[2]??"?"}</div></div></div><p className="text-3xl font-bold">{field("expression")} = ?</p></>; }
      case "patterns": return <><h2 className="text-2xl font-bold mb-5">{t("Продолжи узор","Continue the pattern")}</h2><div className="text-5xl mb-5">{arr("sequence").map(String).join(" ")} ?</div></>;
      case "neighbors": return <h2 className="text-3xl font-bold mb-6">{t("Какое число идёт после","What comes after")} {field("number")}?</h2>;
      case "count20": { const tens=Number(p.tens)||0; const ones=Number(p.ones)||0; const frame=(filled:number,key:string)=><div key={key} className="grid grid-cols-5 gap-1 rounded-xl border-2 border-sky-300 bg-sky-50 p-2">{Array.from({length:10},(_,i)=><span key={i} className={`h-5 w-5 rounded-full border ${i<filled?"border-sky-700 bg-sky-500":"border-slate-300 bg-white"}`}/>)}</div>; return <><h2 className="mb-5 text-2xl font-bold">{t("Посчитай десятки и единицы","Count the tens and ones")}</h2><div className="mx-auto mb-4 flex max-w-md flex-wrap justify-center gap-3">{Array.from({length:tens},(_,i)=>frame(10,`ten-${i}`))}{ones>0&&frame(ones,"ones")}</div><div className="mb-4 flex justify-center gap-8 text-lg font-bold"><span>{t("Десятки","Tens")}: {tens}</span><span>{t("Единицы","Ones")}: {ones}</span></div><p className="text-muted-foreground">{t("Выбери число, которое получилось.","Choose the number shown.")}</p></>; }
      case "problems": { const first=Number(p.first)||0; const second=Number(p.second??p.removed)||0; const emoji=field("emoji","🍎"); return <><h2 className="mb-4 text-2xl font-bold">{field("operation")==="add"?t("Сколько будет вместе?","How many are there altogether?"):t("Сколько останется?","How many are left?")}</h2><div className="mb-5 flex flex-wrap items-center justify-center gap-2 text-3xl"><span>{emoji.repeat(Math.min(first,12))}</span><span className="font-black">{field("operation")==="add"?"+":"−"}</span><span className="rounded-xl bg-amber-100 px-3 py-2">{emoji.repeat(Math.min(second,12))}</span><span className="font-black">= ?</span></div><p className="text-2xl font-bold">{first} {field("operation")==="add"?"+":"−"} {second} = ?</p></>; }
      case "measurement": return <><h2 className="text-2xl font-bold mb-5">{t("Выбери правильный предмет:","Choose the correct item:")} {t(field("question"),field("question"))}</h2><div className="mx-auto grid max-w-lg gap-3">{arr("items").map((x:any)=><Button key={x.emoji} type="button" variant="outline" disabled={busy||done} className="flex h-auto min-h-16 items-center justify-start gap-4 p-3" onClick={()=>void answer(String(x.emoji))}><span className="w-12 text-4xl">{x.emoji}</span><span className="h-5 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500" style={{width:`${Math.max(12,Number(x.value)*18)}%`}}/></span><span className="w-8 text-right text-lg font-bold">{String(x.value)}</span></Button>)}</div><p className="mt-3 text-sm text-muted-foreground">{t("Сравни длину, вес или высоту по шкале.","Compare length, weight, or height using the scale.")}</p></>;
      case "charts": { const values=arr("values").map(Number); const max=Math.max(1,...values); return <><h2 className="text-2xl font-bold mb-5">{t("Чего больше всего?","Which has the most?")}</h2><div className="mx-auto mb-4 flex max-w-md items-end justify-around gap-4 rounded-xl bg-muted/40 p-4">{arr("labels").map((x:any,i)=><div key={i} className="flex flex-1 flex-col items-center gap-2"><span className="text-3xl">{String(x)}</span><div className="flex h-36 w-full items-end justify-center rounded-t-lg bg-muted"><div className="flex w-full items-start justify-center rounded-t-lg bg-gradient-to-t from-sky-600 to-cyan-400 pt-1 text-sm font-bold text-white" style={{height:`${(Number(values[i]??0)/max)*100}%`}}>{String(values[i]??"")}</div></div></div>)}</div></>; }
      case "doubles": { const n=Number(p.number)||1; return <><h2 className="mb-4 text-2xl font-bold">{t("Сделай два одинаковых набора","Make two equal groups")}</h2><div className="mb-4 flex flex-wrap justify-center gap-4"><div className="rounded-xl border-2 border-sky-300 bg-sky-50 p-4"><p className="mb-2 text-sm font-bold">{t("Первый набор","First group")}</p><div className="text-3xl">{ "⭐".repeat(n) }</div></div><div className="rounded-xl border-2 border-emerald-300 bg-emerald-50 p-4"><p className="mb-2 text-sm font-bold">{t("Второй набор","Second group")}</p><div className="text-3xl">{ "⭐".repeat(n) }</div></div></div><p className="text-2xl font-bold">{n} + {n} = ?</p></>; }
      case "missing": return <h2 className="text-3xl font-bold mb-6">{field("first")} + ? = {field("sum")}</h2>;
      case "count100": return <h2 className="text-5xl font-bold mb-6">{field("number")} — {t("чётное или нечётное?","even or odd?")}</h2>;
      case "multiplication": { const groups=Number(p.groups)||1; const each=Number(p.per_group)||1; const emoji=field("emoji","⭐"); return <><h2 className="mb-4 text-2xl font-bold">{t("Посчитай предметы в одинаковых группах","Count the objects in equal groups")}</h2><div className="mx-auto mb-5 grid max-w-lg grid-cols-2 gap-3 sm:grid-cols-4">{Array.from({length:groups},(_,i)=><div key={i} className="rounded-xl border-2 border-violet-300 bg-violet-50 p-3"><p className="mb-2 text-xs font-bold text-muted-foreground">{t("Группа","Group")} {i+1}</p><div className="text-2xl">{emoji.repeat(each)}</div></div>)}</div><p className="text-3xl font-bold">{groups} × {each} = ?</p></>; }
      case "puzzles": return <><h2 className="text-2xl font-bold mb-5">{t("Продолжи числовой ряд","Continue the number sequence")}</h2><div className="text-4xl mb-5">{arr("sequence").map(String).join(" → ")} → ?</div></>;
      case "spatial": { const symbols=["🐶","🚗","🌳","⭐","🎈"]; const target=field("target","🐶"); const index=Math.max(0,symbols.indexOf(target)); const cells=[symbols[(index+1)%symbols.length],symbols[(index+2)%symbols.length],symbols[(index+3)%symbols.length],symbols[(index+4)%symbols.length]]; const targetSlot=index%4; cells.splice(targetSlot,0,target); cells.length=4; const positions=[[t("сверху слева","top left"),t("сверху справа","top right")],[t("снизу слева","bottom left"),t("снизу справа","bottom right")]]; return <><h2 className="mb-4 text-2xl font-bold">{t("Что находится в указанном месте?","What is in the indicated position?")}</h2><p className="mb-4 text-lg font-semibold">{t("Найди:","Find:")} {positions[Math.floor(targetSlot/2)][targetSlot%2]}</p><div className="mx-auto mb-5 grid max-w-xs grid-cols-2 gap-3">{cells.map((symbol,i)=><div key={i} className="flex h-24 items-center justify-center rounded-2xl border-2 border-violet-300 bg-violet-50 text-5xl shadow-sm">{symbol}</div>)}</div></>; }
      case "division": { const total=Number(p.total)||0; const groups=Number(p.groups)||1; const each=groups?total/groups:0; const emoji="🍬"; return <><h2 className="mb-4 text-2xl font-bold">{t("Раздели поровну на группы","Share equally between the groups")}</h2><div className="mb-5 flex flex-wrap justify-center gap-3"><div className="rounded-xl border-2 border-amber-300 bg-amber-50 p-3"><p className="mb-2 text-sm font-bold">{t("Всего","Total")}: {total}</p><div className="text-2xl">{emoji.repeat(Math.min(total,24))}</div></div><div className="flex items-center text-3xl font-black">→</div><div className="grid grid-cols-2 gap-2">{Array.from({length:groups},(_,i)=><div key={i} className="rounded-xl border-2 border-emerald-300 bg-emerald-50 p-2"><p className="text-xs font-bold">{t("Группа","Group")} {i+1}</p><div className="text-xl">{emoji.repeat(each)}</div></div>)}</div></div><p className="text-3xl font-bold">{total} ÷ {groups} = ?</p></>; }
      case "addbig": return <h2 className="text-5xl font-bold mb-6">{field("a")} + {field("b")} = ?</h2>;
      default: return null;
    }
  };
  const answerOptions = options.length ? options : type==="count100" ? ["even","odd"] : type==="colors" ? ["red","blue","yellow","green","orange","purple"] : [];
  const menuTitle = TITLES[level];
  return <div className="min-h-screen bg-gradient-to-br from-blue-50 via-cyan-50 to-background p-4"><div className="container mx-auto max-w-4xl">
    <div className="flex justify-between items-center mb-6"><Button variant="ghost" onClick={handleBack}><ArrowLeft className="mr-2 h-4 w-4"/>{t("Назад","Back")}</Button><div className="font-semibold">{t("Счёт:","Score:")} {score} / {total}</div></div>
    {!session ? (activeLesson ? (() => {
      const lesson = items.find((item) => item.type === activeLesson);
      const guide = lessonGuides[activeLesson];
      if (!lesson || !guide) return null;
      const practice = practiceCards[activeLesson];
      return <Card className="mx-auto max-w-2xl p-6 sm:p-8 text-center">
        <Button variant="ghost" className="mb-4" onClick={() => setActiveLesson(null)}><ArrowLeft className="mr-2 h-4 w-4"/>{t("К темам","Back to topics")}</Button>
        <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-amber-100 text-6xl animate-bounce-gentle">🦊</div>
        <p className="mb-2 text-sm font-bold uppercase tracking-wide text-primary">{t("Урок с лисёнком","A lesson with the little fox")}</p>
        <h2 className="mb-3 text-2xl font-extrabold">{t(lesson.title,lesson.title)}</h2>
        <p className="mb-5 text-muted-foreground">{language === "en" ? guide.goalEn : guide.goal}</p>
        <div className="mb-5 rounded-2xl bg-muted/60 p-5 text-left">
          <p className="mb-3 leading-relaxed">{language === "en" ? guide.en : guide.ru}</p>
          <div className="rounded-xl bg-background p-4 text-center text-3xl font-bold tracking-widest">{guide.example}</div>
        </div>
        {practice && <div className="mb-5 rounded-2xl border border-primary/20 bg-primary/5 p-5">
          <p className="mb-3 font-bold">{t("Покажи, как ты понял:","Let’s see what you learned:")}</p>
          <div className="mb-3 flex items-center justify-center gap-2"><p>{practice.question[language === "en" ? 1 : 0]}</p><Button type="button" size="sm" variant="ghost" className="h-8 w-8 shrink-0 p-0" aria-label={t("Озвучить вопрос","Read question aloud")} onClick={() => void speak(practice.question[language === "en" ? 1 : 0], language === "en" ? "en-US" : "ru-RU")}><Volume2 className="h-4 w-4" /></Button></div>
          <div className="mb-4 text-4xl tracking-widest">{practice.visual}</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {practice.choices.map((choice) => <Button key={choice.value} type="button" variant="outline" disabled={practicePassed} onClick={() => {
              if (choice.value === practice.correct) { setPracticePassed(true); setPracticeFeedback(null); }
              else setPracticeFeedback(t("Попробуй ещё раз — у тебя получится!","Try once more — you can do it!"));
            }}>{choice.label[language === "en" ? 1 : 0]}</Button>)}
          </div>
          {practicePassed && <p className="mt-3 font-semibold text-green-700">{t("Отлично! Ты готов к заданию. ⭐","Great! You are ready for the exercise. ⭐")}</p>}
          {practiceFeedback && <p className="mt-3 font-medium text-amber-700" role="status">{practiceFeedback}</p>}
        </div>}
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Button variant="outline" onClick={() => void speak(language === "en" ? guide.en : guide.ru,language==="en"?"en-US":"ru-RU")}><Volume2 className="mr-2 h-4 w-4"/>{t("Послушать объяснение","Listen to the explanation")}</Button>
          <Button onClick={() => void begin(activeLesson)} disabled={busy || !practicePassed}>{t("Начать задания","Start exercises")} <span className="ml-2">⭐</span></Button>
        </div>
      </Card>;
    })() : <><div className="text-center mb-8"><div className="text-6xl mb-4">{level===1?"🐣":level===2?"🎯":level===3?"🔢":"🎓"}</div><h1 className="text-3xl font-bold">{t(menuTitle[0],menuTitle[1])}</h1><p>{t(menuTitle[2],menuTitle[3])}</p></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{items.map(x=><Card key={x.type} className="p-6 cursor-pointer hover:shadow-lg" onClick={()=>{setActiveLesson(x.type);setPracticePassed(false);setPracticeFeedback(null);}}><div className="text-5xl mb-3">{x.emoji}</div><h3 className="text-xl font-bold">{t(x.title,x.title)}</h3></Card>)}</div></>) :
    <Card className="p-8 text-center">{question()} {speechPrompt && <div className="mb-4 flex justify-center"><Button type="button" variant="outline" size="sm" onClick={()=>void speak(speechPrompt[language==="en"?1:0],language==="en"?"en-US":"ru-RU")}><Volume2 className="mr-2 h-4 w-4"/>{t("Послушать задание","Listen to the task")}</Button></div>} {!["sort","compare","comparenum","bigsmall","measurement"].includes(type??"") && <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5">{answerOptions.map(optionButton)}</div>}
      {feedback && <p className="mt-5 text-lg font-semibold">{feedback}</p>}
      {done && <Button className="mt-5" onClick={next} disabled={busy}>{t("Следующее задание","Next exercise")}</Button>}
      <p className="mt-4 text-sm text-muted-foreground">{t("Попытка","Attempt")} {session.attempts}/3</p>
      {error && <p className="text-destructive mt-3">{error}</p>}
    </Card>}
  </div></div>;
}
