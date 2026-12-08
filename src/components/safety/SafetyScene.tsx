import { useMemo } from "react";

type Props = { questionId: string; className?: string };

const scenes: Record<string, { title: string; hint: string; items: { emoji: string; label: string; className: string }[] }> = {
  "traffic-light": { title: "Светофор показывает красный", hint: "Машины едут — лисёнок ждёт рядом со взрослым", items: [{ emoji: "🚦", label: "Красный", className: "text-5xl animate-pulse" }, { emoji: "🦊", label: "Ждём", className: "text-6xl animate-bounce" }, { emoji: "🚗", label: "Машины", className: "text-4xl" }] },
  zebra: { title: "Найди безопасный переход", hint: "Зебра, остановка и рука взрослого", items: [{ emoji: "🚸", label: "Знак", className: "text-4xl" }, { emoji: "🦊", label: "Лисёнок", className: "text-6xl animate-bounce" }, { emoji: "🤝", label: "Со взрослым", className: "text-5xl" }, { emoji: "🚶", label: "Зебра", className: "text-4xl" }] },
  ball: { title: "Мяч укатился к машине", hint: "Не беги за ним — остановись и позови взрослого", items: [{ emoji: "⚽", label: "Мяч", className: "text-5xl animate-bounce" }, { emoji: "🚙", label: "Машина", className: "text-5xl" }, { emoji: "🦊", label: "Стой!", className: "text-5xl" }] },
  reflector: { title: "На улице уже темно", hint: "Светоотражатель помогает водителю заметить тебя", items: [{ emoji: "🌙", label: "Темно", className: "text-5xl" }, { emoji: "🦺", label: "Светоотражатель", className: "text-5xl animate-pulse" }, { emoji: "🚘", label: "Фары", className: "text-5xl" }] },
  socket: { title: "Опасная розетка", hint: "Не трогай её — отойди и скажи взрослому", items: [{ emoji: "🔌", label: "Не трогай", className: "text-5xl animate-pulse" }, { emoji: "✋", label: "Стоп", className: "text-5xl" }, { emoji: "🦊", label: "Позови взрослого", className: "text-5xl" }] },
  "hot-kettle": { title: "Чайник горячий!", hint: "Пар может обжечь. Держись подальше", items: [{ emoji: "🫖", label: "Горячо", className: "text-6xl animate-pulse" }, { emoji: "♨️", label: "Пар", className: "text-5xl animate-bounce" }, { emoji: "🦊", label: "Не трогай", className: "text-5xl" }] },
  sharp: { title: "На столе опасный нож", hint: "Игрушка — для игры. Нож трогать нельзя", items: [{ emoji: "🧸", label: "Игрушка", className: "text-5xl" }, { emoji: "🔪", label: "Опасно", className: "text-5xl" }, { emoji: "🦊", label: "Спроси взрослого", className: "text-5xl" }] },
  chemicals: { title: "Таблетки — не конфеты", hint: "Не пробуй лекарства и бытовую химию", items: [{ emoji: "💊", label: "Лекарства", className: "text-5xl" }, { emoji: "🧴", label: "Химия", className: "text-5xl" }, { emoji: "🚫", label: "Не пробовать", className: "text-5xl animate-pulse" }] },
  stranger: { title: "Незнакомец зовёт с собой", hint: "Не уходи. Громко скажи «Нет!» и найди своего взрослого", items: [{ emoji: "🧑", label: "Незнакомец", className: "text-5xl" }, { emoji: "🦊", label: "Нет!", className: "text-6xl animate-bounce" }, { emoji: "👨‍👩‍👧", label: "Свои взрослые", className: "text-5xl" }] },
  lost: { title: "Ты потерялся в магазине", hint: "Останься внутри и попроси помощи у сотрудника", items: [{ emoji: "🏬", label: "Магазин", className: "text-5xl" }, { emoji: "🦊", label: "Не уходи", className: "text-5xl animate-bounce" }, { emoji: "🧑‍💼", label: "Сотрудник", className: "text-5xl" }] },
  fire: { title: "Ты заметил дым или огонь", hint: "Не прячься. Отойди в безопасное место и зови взрослого", items: [{ emoji: "🔥", label: "Опасность", className: "text-5xl animate-pulse" }, { emoji: "🦊", label: "Отойди", className: "text-5xl" }, { emoji: "🧑‍🚒", label: "Помощь", className: "text-5xl" }] },
  numbers: { title: "Кому нужна помощь?", hint: "Позови взрослого — он вызовет нужную службу", items: [{ emoji: "🚒", label: "Пожарные", className: "text-5xl" }, { emoji: "🚓", label: "Полиция", className: "text-5xl" }, { emoji: "🚑", label: "Скорая", className: "text-5xl" }] },
};

export function SafetyScene({ questionId, className = "" }: Props) {
  const scene = useMemo(() => scenes[questionId] ?? scenes.zebra, [questionId]);
  return (
    <section aria-label={scene.title} className={`relative isolate overflow-hidden rounded-3xl border border-sky-100 bg-gradient-to-br from-sky-100 via-white to-emerald-100 px-4 py-5 shadow-inner sm:px-6 ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-yellow-200/50 blur-2xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 -left-8 h-32 w-32 rounded-full bg-cyan-200/60 blur-2xl" />
      <div className="relative">
        <p className="text-center text-lg font-black text-slate-800 sm:text-xl">{scene.title}</p>
        <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {scene.items.map((item, index) => (
            <div key={item.label} className="flex min-h-28 flex-col items-center justify-center rounded-2xl border border-white/80 bg-white/75 px-2 py-3 shadow-sm" style={{ animationDelay: `${index * 140}ms` }}>
              <span aria-hidden="true" className={`leading-none drop-shadow-sm ${item.className}`}>{item.emoji}</span>
              <span className="mt-3 text-center text-xs font-bold text-slate-700">{item.label}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 rounded-xl bg-white/75 px-3 py-2 text-center text-sm font-semibold text-slate-700">{scene.hint}</p>
      </div>
    </section>
  );
}
