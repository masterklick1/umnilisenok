import { useMemo } from "react";

type Scene = { title: string; hint: string; sky: string; ground: string; objects: { emoji: string; label: string; motion?: string }[] };

const scenes: Record<string, Scene> = {
  "traffic-light": { title: "Красный свет — стой!", hint: "Лисёнок ждёт рядом со взрослым. Машины пока едут.", sky: "from-sky-200 via-cyan-50 to-amber-50", ground: "bg-slate-400", objects: [{ emoji: "🚦", label: "Красный сигнал", motion: "animate-pulse" }, { emoji: "🚗", label: "Машины едут", motion: "animate-[safetyDrive_4s_ease-in-out_infinite]" }, { emoji: "🦊", label: "Лисёнок ждёт", motion: "animate-bounce" }, { emoji: "🧑", label: "Взрослый рядом" }] },
  zebra: { title: "Переходим только по зебре", hint: "Остановись у края дороги, посмотри по сторонам и держи взрослого за руку.", sky: "from-sky-200 via-white to-emerald-100", ground: "bg-slate-500", objects: [{ emoji: "🚸", label: "Знак перехода" }, { emoji: "🦊", label: "Лисёнок", motion: "animate-bounce" }, { emoji: "🤝", label: "Рука взрослого", motion: "animate-pulse" }, { emoji: "🚶", label: "Пешеходная зебра" }] },
  ball: { title: "Мяч укатился к машине", hint: "Не выбегай за мячом. Остановись в безопасном месте и позови взрослого.", sky: "from-sky-200 via-white to-orange-100", ground: "bg-slate-500", objects: [{ emoji: "⚽", label: "Мяч укатился", motion: "animate-[safetyBall_2s_ease-in-out_infinite]" }, { emoji: "🚙", label: "Рядом машина" }, { emoji: "✋", label: "Стой!", motion: "animate-pulse" }, { emoji: "🦊", label: "Позови взрослого" }] },
  reflector: { title: "Сделай себя заметным в темноте", hint: "Носи светоотражатель. Он отражает свет фар, но гулять всё равно нужно со взрослым.", sky: "from-indigo-950 via-slate-800 to-blue-900", ground: "bg-slate-700", objects: [{ emoji: "🌙", label: "Вечер" }, { emoji: "🦺", label: "Светоотражатель", motion: "animate-pulse" }, { emoji: "🚘", label: "Свет фар", motion: "animate-[safetyGlow_2s_ease-in-out_infinite]" }, { emoji: "🦊", label: "Рядом со взрослым" }] },
  socket: { title: "Розетка — не игрушка", hint: "Не вставляй пальцы и предметы в розетку. Отойди и скажи взрослому.", sky: "from-amber-100 via-white to-rose-100", ground: "bg-amber-200", objects: [{ emoji: "🔌", label: "Не трогай", motion: "animate-pulse" }, { emoji: "✋", label: "Остановись" }, { emoji: "🦊", label: "Отойди", motion: "animate-bounce" }, { emoji: "🧑", label: "Скажи взрослому" }] },
  "hot-kettle": { title: "Горячо! Не подходи к чайнику", hint: "Пар и горячая вода могут обжечь. Не трогай чайник и позови взрослого.", sky: "from-orange-100 via-white to-rose-100", ground: "bg-orange-200", objects: [{ emoji: "🫖", label: "Горячий чайник", motion: "animate-pulse" }, { emoji: "♨️", label: "Горячий пар", motion: "animate-bounce" }, { emoji: "🦊", label: "Держись подальше" }, { emoji: "🧑", label: "Позови взрослого" }] },
  sharp: { title: "Острые предметы опасны", hint: "Игрушкой можно играть, а ножи и острые инструменты трогать нельзя.", sky: "from-violet-100 via-white to-amber-100", ground: "bg-amber-200", objects: [{ emoji: "🧸", label: "Безопасная игрушка" }, { emoji: "🔪", label: "Острый нож", motion: "animate-pulse" }, { emoji: "🚫", label: "Не трогай" }, { emoji: "🦊", label: "Спроси взрослого" }] },
  chemicals: { title: "Таблетки — не конфеты", hint: "Не пробуй лекарства и бытовую химию. Не трогай их и сразу скажи взрослому.", sky: "from-rose-100 via-white to-purple-100", ground: "bg-rose-200", objects: [{ emoji: "💊", label: "Лекарства" }, { emoji: "🧴", label: "Бытовая химия" }, { emoji: "🚫", label: "Не пробовать", motion: "animate-pulse" }, { emoji: "🦊", label: "Скажи взрослому" }] },
  stranger: { title: "Не уходи с незнакомцем", hint: "Скажи громкое «Нет!». Не бери подарки и сразу иди к своему взрослому.", sky: "from-rose-100 via-white to-sky-100", ground: "bg-emerald-200", objects: [{ emoji: "🧑", label: "Незнакомец" }, { emoji: "🦊", label: "Нет!", motion: "animate-bounce" }, { emoji: "✋", label: "Стой!", motion: "animate-pulse" }, { emoji: "👨‍👩‍👧", label: "Твои близкие" }] },
  lost: { title: "Потерялся в магазине?", hint: "Останься внутри. Попроси помощи у кассира или сотрудника в форме. Не выходи на улицу один.", sky: "from-sky-100 via-white to-amber-100", ground: "bg-amber-200", objects: [{ emoji: "🏬", label: "Оставайся внутри" }, { emoji: "🦊", label: "Не уходи", motion: "animate-bounce" }, { emoji: "🧑‍💼", label: "Сотрудник магазина" }, { emoji: "🛟", label: "Попроси помощи" }] },
  fire: { title: "Дым или огонь — уходи в безопасное место", hint: "Не прячься и не туши пожар сам. Отойди подальше и немедленно позови взрослого.", sky: "from-orange-100 via-white to-rose-100", ground: "bg-orange-200", objects: [{ emoji: "🔥", label: "Огонь", motion: "animate-pulse" }, { emoji: "🦊", label: "Отойди", motion: "animate-bounce" }, { emoji: "🚪", label: "В безопасное место" }, { emoji: "🧑‍🚒", label: "Взрослые помогут" }] },
  numbers: { title: "Службы, которые помогают", hint: "Если случилась беда, сразу скажи взрослому. Он позвонит в нужную службу.", sky: "from-blue-100 via-white to-rose-100", ground: "bg-slate-200", objects: [{ emoji: "🚒", label: "Пожарные · 101" }, { emoji: "🚓", label: "Полиция · 102" }, { emoji: "🚑", label: "Скорая · 103" }, { emoji: "🦊", label: "Скажи взрослому" }] },
};

const optionArt: Record<string, [string, string]> = {
  "traffic-light": ["🛑", "🏃"], zebra: ["🚗", "🚸"], ball: ["⚽", "🧑"], reflector: ["✨", "🌑"],
  socket: ["🛑", "⚡"], "hot-kettle": ["✋", "♨️"], sharp: ["🧸", "🔪"], chemicals: ["💊", "🚫"],
  stranger: ["🚶", "✋"], lost: ["🚪", "🧑‍💼"], fire: ["🙈", "🛟"], numbers: ["🧑‍🚒", "📱"],
};

export function SafetyScene({ questionId, className = "" }: { questionId: string; className?: string }) {
  const scene = useMemo(() => scenes[questionId] ?? scenes.zebra, [questionId]);
  return (
    <section aria-label={scene.title} className={`relative isolate overflow-hidden rounded-[2rem] border border-white/80 bg-gradient-to-br ${scene.sky} p-4 shadow-lg sm:p-5 ${className}`}>
      <style>{`
        @keyframes safetyDrive { 0%,100% { transform:translateX(-5px) } 50% { transform:translateX(9px) } }
        @keyframes safetyBall { 0%,100% { transform:translate(0,0) rotate(0) } 50% { transform:translate(12px,-7px) rotate(20deg) } }
        @keyframes safetyGlow { 0%,100% { opacity:.65; filter:drop-shadow(0 0 0px #fde68a) } 50% { opacity:1; filter:drop-shadow(0 0 9px #fde68a) } }
        @keyframes safetyReveal { 0% { opacity:0; transform:translateY(12px) scale(.94) } 100% { opacity:1; transform:translateY(0) scale(1) } }
        @keyframes safetyArrow { 0%,100% { opacity:.45; transform:translateX(-2px) } 50% { opacity:1; transform:translateX(3px) } }
        @media (prefers-reduced-motion: reduce) { .safety-motion { animation:none !important } }
      `}</style>
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/50 blur-2xl" />
      <div className="relative">
        <div className="mx-auto flex max-w-xl items-center justify-center gap-2 rounded-full bg-white/80 px-4 py-2 text-center shadow-sm">
          <span className="text-2xl" aria-hidden="true">🦊</span>
          <h2 className="text-base font-black text-slate-800 sm:text-lg">{scene.title}</h2>
        </div>
        <div className="relative mt-4 overflow-hidden rounded-3xl border border-white/70 bg-white/55 px-3 py-5 shadow-inner sm:px-4">
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-6 bg-emerald-300/50" />
          <div className="relative grid grid-cols-2 gap-3 sm:grid-cols-4">
            {scene.objects.map((item, index) => (
              <div key={item.label} className="relative flex min-h-32 flex-col items-center justify-center rounded-2xl border border-white/90 bg-white/85 px-2 py-3 shadow-md" style={{ animation: "safetyReveal 550ms both", animationDelay: `${index * 160}ms` }}>
                <span aria-hidden="true" className={`text-5xl leading-none drop-shadow-sm sm:text-6xl ${item.motion ?? ""}`}>{item.emoji}</span>
                <span className="mt-3 text-center text-xs font-extrabold leading-tight text-slate-700 sm:text-sm">{item.label}</span>
                {index < scene.objects.length - 1 && <span aria-hidden="true" className="absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-white px-1 text-lg font-black text-sky-600 shadow sm:block" style={{ animation: "safetyArrow 1.2s ease-in-out infinite", animationDelay: `${index * 180}ms` }}>›</span>}
              </div>
            ))}
          </div>
          <div className="relative mt-4 flex items-center justify-center gap-2">
            <span className="h-2 w-2 rounded-full bg-sky-500" />
            <span className="h-2 w-2 rounded-full bg-sky-300" />
            <span className="h-2 w-2 rounded-full bg-sky-200" />
            <span className="ml-1 text-xs font-bold text-slate-600">Смотри, слушай и выбирай</span>
          </div>
        </div>
        <p className="mt-3 rounded-2xl border border-white/70 bg-white/85 px-4 py-3 text-center text-sm font-semibold leading-relaxed text-slate-700">{scene.hint}</p>
      </div>
    </section>
  );
}

export function SafetyOptionArt({ questionId, index }: { questionId: string; index: number }) {
  const art = optionArt[questionId] ?? ["🦊", "🛡️"];
  return <span aria-hidden="true" className="mr-3 inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-3xl shadow-inner">{art[index] ?? "🦊"}</span>;
}
