import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";

interface ColorPaletteProps {
  selectedColor: string;
  onColorSelect: (color: string) => void;
}

const COLORS = [
  "#111827", "#6B7280", "#FFFFFF", "#8B4513", "#D97706",
  "#F97316", "#FACC15", "#84CC16", "#22C55E", "#14B8A6",
  "#06B6D4", "#3B82F6", "#6366F1", "#8B5CF6", "#A855F7",
  "#D946EF", "#EC4899", "#F43F5E", "#FCA5A5", "#A3E635",
  "#BAE6FD", "#C4B5FD", "#FDE68A", "#FED7AA",
];

export const ColorPalette = ({ selectedColor, onColorSelect }: ColorPaletteProps) => {
  const { t } = useLanguage();
  return (
    <div className="flex gap-2 flex-wrap justify-center">
      {COLORS.map((color) => (
        <button
          key={color}
          onClick={() => onColorSelect(color)}
          className={cn(
            "w-10 h-10 rounded-full border-2 transition-all duration-200 hover:scale-110",
            selectedColor === color ? "border-foreground scale-110 shadow-lg" : "border-border"
          )}
          style={{ backgroundColor: color }}
          aria-label={t(`Выбрать цвет ${color}`, `Choose color ${color}`)}
        />
      ))}
    </div>
  );
};
