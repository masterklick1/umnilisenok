import type { ReactNode } from "react";

export type BookArtworkKind = "fox" | "math" | "alphabet" | "stories" | "world" | "art" | "brain" | "safety" | "english";

const scenes: Record<BookArtworkKind, ReactNode> = {
  fox: <><path d="M24 83c-10-13-5-28 8-31 7-2 12 4 14 10 8-10 24-11 33-2 11 10 9 29-2 37H38Z" fill="#f28a42"/><path d="M30 58 27 36l18 12m21 0 17-14-2 25" fill="#f28a42" stroke="#a84e32" strokeWidth="2"/><path d="M34 72q12-17 27 0 15-17 27 0-2 23-27 23T34 72" fill="#fff0d7"/><circle cx="49" cy="68" r="3.5" fill="#39252c"/><circle cx="72" cy="68" r="3.5" fill="#39252c"/><path d="m57 78 5-3 5 3-5 5Z" fill="#39252c"/><rect x="40" y="95" width="40" height="19" rx="4" fill="#ffcf54"/><path d="M60 95v19" stroke="#fff4cf" strokeWidth="2"/><text x="49" y="109" fontSize="12" fontWeight="900" fill="#387b51">А</text><text x="67" y="109" fontSize="12" fontWeight="900" fill="#d35a62">Б</text></>,
  math: <><text x="18" y="81" fontSize="37" fontWeight="900" fill="#ffb52f">1</text><text x="48" y="70" fontSize="39" fontWeight="900" fill="#ff6f85">2</text><text x="76" y="83" fontSize="38" fontWeight="900" fill="#36c6d8">3</text><rect x="27" y="91" width="31" height="24" rx="5" fill="#54b8f1"/><rect x="61" y="87" width="39" height="28" rx="6" fill="#8874e9"/><g fill="#fff"><circle cx="72" cy="96" r="2"/><circle cx="84" cy="96" r="2"/><circle cx="72" cy="105" r="2"/><circle cx="84" cy="105" r="2"/></g></>,
  alphabet: <><text x="15" y="83" fontSize="38" fontWeight="900" fill="#ff5c63">А</text><text x="49" y="70" fontSize="40" fontWeight="900" fill="#54c9e8">Б</text><text x="79" y="84" fontSize="37" fontWeight="900" fill="#c77ce8">В</text><path d="M24 98q36-18 72 0v18H24Z" fill="#fff4d9" stroke="#f5a45a" strokeWidth="3"/><path d="M60 99v17" stroke="#e9b36e" strokeWidth="2"/><path d="M34 105h17m18 0h20" stroke="#e8c18e" strokeWidth="2"/></>,
  stories: <><path d="M20 111V78l19-36 21 28 20-32 20 40v33Z" fill="#7e72d8"/><path d="M31 111V78l8-18 9 18v33m19 0V74l12-21 11 21v37" fill="#f6a66a"/><path d="M17 112h88" stroke="#ffe39c" strokeWidth="5" strokeLinecap="round"/><path d="M60 44 64 32l4 12" fill="#ffdf72"/><circle cx="60" cy="29" r="4" fill="#ffdf72"/></>,
  world: <><circle cx="61" cy="78" r="37" fill="#45c9e0"/><path d="M37 57q13-13 22-5l-4 12-12 4Zm31-4 14 3 7 13-13 8-10-8Zm-26 34 15-5 10 12-7 17-13-5Z" fill="#5fc66d"/><path d="M59 38q-3-16 8-21m-8 22q-14-14-23-6m23 6q11-15 25-11" stroke="#4bbd67" strokeWidth="5" strokeLinecap="round"/><path d="M24 118q37-10 74 0" stroke="#f8d77b" strokeWidth="5" strokeLinecap="round"/></>,
  art: <><path d="M22 91q-8-37 32-55 39-17 55 19 12 28-19 45-23 14-41 7-20-7-27-16Z" fill="#ffcf58"/><circle cx="43" cy="71" r="8" fill="#f16d88"/><circle cx="68" cy="57" r="8" fill="#6dc9ec"/><circle cx="88" cy="75" r="8" fill="#a87be9"/><path d="m77 91 28 25 7-8-28-25Z" fill="#d68a55"/><path d="m101 115 11 7-3-13Z" fill="#f4d6a2"/></>,
  brain: <><path d="M61 49c-13-17-34-6-30 10-15 8-9 29 4 31-2 17 17 23 27 11 10 12 29 5 27-10 16-8 10-28-3-32 2-16-17-23-25-10Z" fill="#ffcf52" stroke="#f3a83e" strokeWidth="3"/><path d="M60 49v54M46 59q12 4 10 16m18-17q-13 6-9 17M42 88q12-6 18 4m20-8q-12-4-19 7" stroke="#fff4c4" strokeWidth="3" fill="none" strokeLinecap="round"/><path d="m23 110 12-12 12 12-12 12Zm55 0 12-12 12 12-12 12Z" fill="#65c9e8"/></>,
  safety: <><path d="M61 35 98 48v29q-3 29-37 43-34-14-37-43V48Z" fill="#63b8f2" stroke="#fff" strokeWidth="5"/><path d="m44 78 12 13 24-28" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/><path d="M61 42 90 52v24q-3 22-29 34-26-12-29-34V52Z" fill="none" stroke="#3289d5" strokeWidth="2"/></>,
  english: <><circle cx="61" cy="75" r="38" fill="#4e9be9"/><path d="M23 75h76M61 37q-22 38 0 76m0-76q22 38 0 76" stroke="#fff" strokeWidth="2" fill="none"/><path d="M28 56q33 15 66 0M28 94q33-15 66 0" stroke="#fff" strokeWidth="2" fill="none"/><path d="m20 38 19 0-9 12-10-12" fill="#ef596a"/><text x="61" y="126" textAnchor="middle" fontSize="18" fontWeight="900" fill="#ffe16b">ABC</text></>,
};

const palettes: Record<BookArtworkKind, [string, string, string]> = {
  fox: ["#1b9ad1", "#51d1ed", "#1558a7"],
  math: ["#7645d5", "#d66cf0", "#4c3aa5"],
  alphabet: ["#ec5e83", "#ff9db1", "#a73c87"],
  stories: ["#6654d5", "#a68bff", "#3d378d"],
  world: ["#28ad79", "#8de36c", "#168d8b"],
  art: ["#d94eb5", "#ff9ccf", "#8849cf"],
  brain: ["#347fdf", "#76c8ff", "#4656bb"],
  safety: ["#079eb9", "#6de0e7", "#1265a7"],
  english: ["#9b50dc", "#e08ce8", "#4d5bc2"],
};

export function BookCoverArt({ kind, title, children }: { kind: BookArtworkKind; title: string; children?: ReactNode }) {
  const [a, b, c] = palettes[kind];
  return (
    <div className="relative mx-auto w-full max-w-[190px] [perspective:900px]">
      <div className="absolute -left-1 top-2 bottom-2 w-3 rounded-l-xl bg-white/50 shadow-inner" />
      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.15rem] border-2 border-white/80 shadow-[0_12px_22px_rgba(24,28,80,0.28),inset_0_1px_0_rgba(255,255,255,0.9)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-[-1deg]" style={{ background: `linear-gradient(145deg,${a},${b} 58%,${c})` }}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(255,255,255,0.55),transparent_32%),linear-gradient(110deg,rgba(255,255,255,0.24),transparent_35%,rgba(255,255,255,0.12))]" />
        <div className="absolute inset-[5px] rounded-[.85rem] border border-white/35" />
        <div className="absolute -right-7 top-9 h-24 w-24 rounded-full bg-white/20 blur-2xl" />
        <div className="absolute right-3 top-0 h-9 w-5 rounded-b-md bg-gradient-to-b from-[#ffe57d] to-[#f5a52c] shadow-md" />
        <div className="absolute left-2 right-2 top-3 z-10 min-h-10 text-center text-[clamp(10px,1.2vw,15px)] font-black leading-tight text-white drop-shadow-[0_2px_3px_rgba(30,20,80,0.55)]">{title}</div>
        <svg viewBox="0 0 122 142" className="absolute inset-x-0 bottom-2 mx-auto h-[68%] w-[92%] drop-shadow-[0_7px_5px_rgba(25,20,70,0.22)]" role="img" aria-label={title}>
          <ellipse cx="61" cy="123" rx="43" ry="7" fill="#17265c" opacity=".2" />
          {scenes[kind]}
          <path d="M9 130Q61 119 113 130" fill="none" stroke="rgba(255,255,255,.65)" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/15 to-transparent" />
        <div className="absolute bottom-2 right-3 text-[9px] font-black tracking-widest text-white/85 drop-shadow">УМНЫЙ ЛИСЁНОК</div>
        {children}
      </div>
      <div className="mx-2 h-2 rounded-b-lg bg-gradient-to-b from-white/65 to-white/20 shadow-[0_5px_8px_rgba(25,25,70,0.2)]" />
    </div>
  );
}
