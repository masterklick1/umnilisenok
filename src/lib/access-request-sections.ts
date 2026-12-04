export const accessSections = {
  math: { ru: "Математика", en: "Math" },
  reading: { ru: "Чтение", en: "Reading" },
  tales: { ru: "Сказки", en: "Stories" },
  english: { ru: "Английский", en: "English" },
  world: { ru: "Мир вокруг", en: "World around us" },
  creativity: { ru: "Творчество", en: "Creativity" },
  home: { ru: "Виртуальный дом", en: "Virtual home" },
  intellect: { ru: "Логика и задания", en: "Logic and puzzles" },
  games: { ru: "Игры", en: "Games" },
  voice: { ru: "Занятие с учителем", en: "Teacher lesson" },
} as const;
export type AccessSection = keyof typeof accessSections;
export function accessSectionForPath(path: string): AccessSection | null {
  const root = path.split("/")[1];
  if (root === "voice-lesson") return "voice";
  return Object.prototype.hasOwnProperty.call(accessSections, root)
    ? (root as AccessSection)
    : null;
}
