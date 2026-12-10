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
const TITLES: Record<number, [string,string]> = {1:["Малыш-математик","3–4 года"],2:["Юный математик","4–5 лет"],3:["Исследователь чисел","5–6 лет"],4:["Мастер чисел","6–7 лет"]};
const COLOR: Record<string,string> = {red:"красный",blue:"синий",yellow:"жёлтый",green:"зелёный",orange:"оранжевый",purple:"фиолетовый"};
const SHAPE: Record<string,string> = {circle:"🔵",square:"🟦",triangle:"🔺",star:"⭐",cube:"🎲",sphere:"⚽",pyramid:"🔺",cylinder:"🥫"};

export function SecureMathLevel({ level, onBack }: { level: 1|2|3|4; onBack:()=>void }) {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const { session, busy, error, startSession, submitAnswer, clearSession } = useSecureMathSession();
  const [score,setScore] = useState(0);
  const [total,setTotal] = useState(0);
  const [selected,setSelected] = useState<number[]>([]);
  const [feedback,setFeedback] = useState<string|null>(null);
  const [done,setDone] = useState(false);
  const [activeLesson,setActiveLesson] = useState<MathExerciseType | null>(null);
  const [practicePassed,setPracticePassed] = useState(false);
  const [practiceFeedback,setPracticeFeedback] = useState<string | null>(null);
  const items = LEVEL_TYPES[level];
  const p = session?.presentation ?? {};
  const type = session?.exercise_type;
  const speechPrompt = (() => {
    if (level !== 1 || !type) return null;
    const prompts: Partial<Record<MathExerciseType, [string, string]>> = {
      count: ["Посчитай предметы и выбери правильное число.", "Count the objects and choose the correct number."],
      shapes: ["Посмотри на фигуру и найди такую же.", "Look at the shape and find the matching one."],
      sort: ["Нажимай на кружки от самого маленького к самому большому.", "Tap the circles from the smallest to the biggest."],
      compare: ["Посмотри на два количества. Выбери, где больше.", "Look at the two amounts. Choose the bigger one."],
      colors: ["Послушай название цвета и найди его.", "Listen to the color and find it."],
      bigsmall: ["Посмотри внимательно и выбери предмет нужного размера.", "Look carefully and choose the object with the requested size."],
    };
    return prompts[type] ?? null;
  })();

  const lessonGuides: Partial<Record<MathExerciseType, { ru: string; en: string; example: string; goal: string; goalEn: string }>> = {
    count: { ru: "Давай посчитаем вместе. Касайся каждого предмета и называй числа по порядку: один, два, три… Последнее число подскажет, сколько всего предметов.", en: "Let's count together. Touch each object and say the numbers in order: one, two, three… The last number tells us how many objects there are.", example: "🍎  🍎  🍎  →  1, 2, 3", goal: "Научимся считать предметы до пяти.", goalEn: "Learn to count objects up to five." },
    shapes: { ru: "У каждой фигуры своя форма. Круг круглый, квадрат имеет четыре стороны, а у треугольника три угла. Найди такую же фигуру.", en: "Every shape has its own form. A circle is round, a square has four sides, and a triangle has three corners. Find the matching shape.", example: "🔵   🟦   🔺   ⭐", goal: "Научимся узнавать и сравнивать формы.", goalEn: "Learn to recognize and compare shapes." },
    sort: { ru: "Предметы бывают маленькими, средними и большими. Сначала найди самый маленький, затем средний, а потом самый большой.", en: "Objects can be small, medium, and big. Find the smallest first, then the medium one, and finally the biggest.", example: "🟢  →  🟢  →  🟢", goal: "Научимся сравнивать размеры и располагать предметы по порядку.", goalEn: "Learn to compare sizes and put objects in order." },
    compare: { ru: "Посмотри на две группы. В какой группе предметов больше? Можно считать по одному и сравнить числа.", en: "Look at the two groups. Which group has more objects? Count them one by one and compare the numbers.", example: "🍊 🍊   больше, чем   🍊", goal: "Научимся понимать, где больше и где меньше.", goalEn: "Learn to tell which group has more or fewer objects." },
    colors: { ru: "Посмотри на цветной образец и запомни его. Затем найди такой же цвет среди вариантов.", en: "Look at the color sample and remember it. Then find the same color among the choices.", example: "🔴  🔵  🟡  🟢", goal: "Научимся узнавать и называть основные цвета.", goalEn: "Learn to recognize and name basic colors." },
    bigsmall: { ru: "Один и тот же предмет может быть большим или маленьким. Сравни картинки и выбери тот размер, о котором попросит лисёнок.", en: "The same object can be big or small. Compare the pictures and choose the size the little fox asks for.", example: "🐘  большой     🐘  маленький", goal: "Научимся различать большой и маленький.", goalEn: "Learn to tell big and small apart." },
  };
  const practiceCards: Partial<Record<MathExerciseType, { question: [string, string]; visual: string; choices: { label: [string, string]; value: string }[]; correct: string }>> = {
    count: { question: ["Сколько здесь яблок?","How many apples are here?"], visual: "🍎  🍎  🍎", choices: [{label:["Два","Two"],value:"2"},{label:["Три","Three"],value:"3"},{label:["Четыре","Four"],value:"4"}], correct:"3" },
    shapes: { question: ["Найди круг.","Find the circle."], visual: "🔵   🟦   🔺", choices: [{label:["Круг","Circle"],value:"circle"},{label:["Квадрат","Square"],value:"square"},{label:["Треугольник","Triangle"],value:"triangle"}], correct:"circle" },
    sort: { question: ["Что меньше?","Which one is smaller?"], visual: "🟢       🟢", choices: [{label:["Первый","First"],value:"small"},{label:["Второй","Second"],value:"big"}], correct:"small" },
    compare: { question: ["Где больше апельсинов?","Which group has more oranges?"], visual: "🍊 🍊 🍊       🍊", choices: [{label:["В первой группе","First group"],value:"first"},{label:["Во второй группе","Second group"],value:"second"}], correct:"first" },
    colors: { question: ["Какой кружок синий?","Which circle is blue?"], visual: "🔴   🔵   🟡", choices: [{label:["Красный","Red"],value:"red"},{label:["Синий","Blue"],value:"blue"},{label:["Жёлтый","Yellow"],value:"yellow"}], correct:"blue" },
    bigsmall: { question: ["Покажи большого слона.","Choose the big elephant."], visual: "🐘       🐘", choices: [{label:["Маленький","Small"],value:"small"},{label:["Большой","Big"],value:"big"}], correct:"big" },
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
      case "count": case "abacus": return <><h2 className="text-2xl font-bold mb-5">{t("Сколько предметов?","How many items?")}</h2><div className="text-5xl mb-6">{field("emoji","🟠").repeat(Math.min(20,Number(p.count)||1))}</div></>;
      case "shapes": case "3dshapes": return <><h2 className="text-2xl font-bold mb-5">{t("Найди такую же фигуру:","Find the matching shape:")}</h2><div className="text-8xl mb-6">{SHAPE[field("target")]??field("target")}</div></>;
      case "sort": return <><h2 className="text-2xl font-bold mb-5">{t("Нажимай от маленького к большому","Tap from smallest to biggest")}</h2><div className="flex justify-center gap-4 mb-5">{arr("items").map((x:any)=><Button key={x.id} disabled={selected.includes(Number(x.id))||busy||done} onClick={()=>{const n=[...selected,Number(x.id)];setSelected(n);if(n.length===3)void answer(JSON.stringify(n));}} className="min-h-24 min-w-24 bg-white/90 text-foreground hover:bg-white" style={{fontSize:`${1.1 + Number(x.size || 1) * 0.8}rem`}}>{x.label}</Button>)}</div><p>{selected.length}/3</p></>;
      case "compare": case "comparenum": return <><h2 className="text-2xl font-bold mb-5">{t("Какое число больше?","Which number is bigger?")}</h2><div className="grid grid-cols-2 gap-4 text-5xl">{["a","b"].map(k=><Button key={k} disabled={busy||done} className="h-28 text-5xl" onClick={()=>void answer(k)}>{field(k)}</Button>)}</div></>;
      case "colors": return <><h2 className="text-2xl font-bold mb-5">{t("Найди цвет:","Find the color:")} {t(COLOR[field("target")]??field("target"),field("target"))}</h2></>;
      case "bigsmall": return <><h2 className="text-2xl font-bold mb-5">{t("Нажми нужный размер:","Choose the requested size:")} {t(field("target")==="big"?"БОЛЬШОЙ":"МАЛЕНЬКИЙ",field("target").toUpperCase())}</h2><div className="grid grid-cols-2 gap-4">{(["left","right"] as const).map(k=><Button key={k} disabled={busy||done} className="h-28 text-6xl" onClick={()=>void answer(k)}><span aria-hidden="true" style={{fontSize:field(k+"_size")==="big"?"5.5rem":"2.5rem",lineHeight:1.1,transition:"font-size 250ms ease"}}>{field("emoji","⭐")}</span><span className="text-sm font-semibold">{field(k+"_size")==="big"?t("Большой","Big"):t("Маленький","Small")}</span></Button>)}</div></>;
      case "building": return <h2 className="text-5xl font-bold mb-6">{field("expression")} = ?</h2>;
      case "patterns": return <><h2 className="text-2xl font-bold mb-5">{t("Продолжи узор","Continue the pattern")}</h2><div className="text-5xl mb-5">{arr("sequence").map(String).join(" ")} ?</div></>;
      case "neighbors": return <h2 className="text-3xl font-bold mb-6">{t("Какое число идёт после","What comes after")} {field("number")}?</h2>;
      case "count20": return <h2 className="text-3xl font-bold mb-6">{t("Сколько десятков и единиц? Выбери число","Choose the number")} {field("number")}</h2>;
      case "problems": return <h2 className="text-3xl font-bold mb-6">{field("first")} {field("operation")==="add"?"+":"−"} {field("second",field("removed"))} {field("emoji")} = ?</h2>;
      case "measurement": return <><h2 className="text-2xl font-bold mb-5">{t("Выбери правильный предмет:","Choose the correct item:")} {t(field("question"),field("question"))}</h2><div className="grid grid-cols-3 gap-3">{arr("items").map((x:any)=><Button key={x.emoji} disabled={busy||done} className="h-24 text-5xl" onClick={()=>void answer(String(x.emoji))}>{x.emoji}</Button>)}</div></>;
      case "charts": return <><h2 className="text-2xl font-bold mb-5">{t("Чего больше всего?","Which has the most?")}</h2><div className="flex justify-around text-4xl">{arr("labels").map((x:any,i)=><div key={i}>{String(x)}<div className="text-lg">{String(arr("values")[i]??"")}</div></div>)}</div></>;
      case "doubles": return <h2 className="text-3xl font-bold mb-6">{t("Удвой число","Double the number")}: {field("number")} × 2 = ?</h2>;
      case "missing": return <h2 className="text-3xl font-bold mb-6">{field("first")} + ? = {field("sum")}</h2>;
      case "count100": return <h2 className="text-5xl font-bold mb-6">{field("number")} — {t("чётное или нечётное?","even or odd?")}</h2>;
      case "multiplication": return <h2 className="text-4xl font-bold mb-6">{field("groups")} × {field("per_group")} {field("emoji")} = ?</h2>;
      case "puzzles": return <><h2 className="text-2xl font-bold mb-5">{t("Продолжи числовой ряд","Continue the number sequence")}</h2><div className="text-4xl mb-5">{arr("sequence").map(String).join(" → ")} → ?</div></>;
      case "spatial": return <><h2 className="text-2xl font-bold mb-5">{t("Найди такую же фигуру","Find the matching figure")}</h2><div className="text-8xl mb-5">{field("target")}</div></>;
      case "division": return <h2 className="text-5xl font-bold mb-6">{field("total")} ÷ {field("groups")} = ?</h2>;
      case "addbig": return <h2 className="text-5xl font-bold mb-6">{field("a")} + {field("b")} = ?</h2>;
      default: return null;
    }
  };
  const answerOptions = options.length ? options : type==="count100" ? ["even","odd"] : type==="colors" ? ["red","blue","yellow","green","orange","purple"] : [];
  const menuTitle = TITLES[level];
  return <div className="min-h-screen bg-gradient-to-br from-blue-50 via-cyan-50 to-background p-4"><div className="container mx-auto max-w-4xl">
    <div className="flex justify-between items-center mb-6"><Button variant="ghost" onClick={()=>{clearSession();onBack();}}><ArrowLeft className="mr-2 h-4 w-4"/>{t("Назад","Back")}</Button><div className="font-semibold">{t("Счёт:","Score:")} {score} / {total}</div></div>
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
          <p className="mb-3">{practice.question[language === "en" ? 1 : 0]}</p>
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
    })() : <><div className="text-center mb-8"><div className="text-6xl mb-4">{level===1?"🐣":level===2?"🎯":level===3?"🔢":"🎓"}</div><h1 className="text-3xl font-bold">{t(menuTitle[0],menuTitle[0])}</h1><p>{menuTitle[1]}</p></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{items.map(x=><Card key={x.type} className="p-6 cursor-pointer hover:shadow-lg" onClick={()=>{setActiveLesson(x.type);setPracticePassed(false);setPracticeFeedback(null);}}><div className="text-5xl mb-3">{x.emoji}</div><h3 className="text-xl font-bold">{t(x.title,x.title)}</h3></Card>)}</div></>) :
    <Card className="p-8 text-center">{question()} {speechPrompt && <div className="mb-4 flex justify-center"><Button type="button" variant="outline" size="sm" onClick={()=>void speak(speechPrompt[language==="en"?1:0],language==="en"?"en-US":"ru-RU")}><Volume2 className="mr-2 h-4 w-4"/>{t("Послушать задание","Listen to the task")}</Button></div>} {!["sort","compare","comparenum","bigsmall","measurement"].includes(type??"") && <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5">{answerOptions.map(optionButton)}</div>}
      {feedback && <p className="mt-5 text-lg font-semibold">{feedback}</p>}
      {done && <Button className="mt-5" onClick={next} disabled={busy}>{t("Следующее задание","Next exercise")}</Button>}
      <p className="mt-4 text-sm text-muted-foreground">{t("Попытка","Attempt")} {session.attempts}/3</p>
      {error && <p className="text-destructive mt-3">{error}</p>}
    </Card>}
  </div></div>;
}
