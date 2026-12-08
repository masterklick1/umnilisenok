import { useLanguage } from "@/contexts/LanguageContext";
import { ENGLISH_VOCABULARY } from "@/lib/english-vocabulary";
import { ENGLISH_ANIMALS } from "@/lib/english-animals";
import { recordLearned } from "@/lib/learning-progress";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { speakEnglish } from "@/lib/sound";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AnimalListeningGame } from "@/components/english/AnimalListeningGame";
import { ArrowLeft, Volume2, Dog, Palette, Hash, Utensils, Car, Users, Shirt, TreePine, Hand, Smile, Home, Sun, Apple } from "lucide-react";

interface WordItem {
  word: string;
  translation: string;
  emoji: string;
}

interface Category {
  id: string;
  name: string;
  icon: JSX.Element;
  items: WordItem[];
}

const CATEGORIES: Category[] = [
  {
    id: "animals",
    name: "Животные",
    icon: <Dog className="w-5 h-5" />,
    items: ENGLISH_ANIMALS,
  },
  {
    id: "colors",
    name: "Цвета",
    icon: <Palette className="w-5 h-5" />,
    items: ENGLISH_VOCABULARY.colors,
  },
  {
    id: "numbers",
    name: "Цифры",
    icon: <Hash className="w-5 h-5" />,
    items: ENGLISH_VOCABULARY.numbers,
  },
  {
    id: "food",
    name: "Еда",
    icon: <Utensils className="w-5 h-5" />,
    items: ENGLISH_VOCABULARY.food,
  },
  {
    id: "transport", name: "Транспорт", icon: <Car className="w-5 h-5" />,
    items: ENGLISH_VOCABULARY.transport,
  },
  {
    id: "family", name: "Семья", icon: <Users className="w-5 h-5" />,
    items: ENGLISH_VOCABULARY.family,
  },
  {
    id: "clothes", name: "Одежда", icon: <Shirt className="w-5 h-5" />,
    items: ENGLISH_VOCABULARY.clothes,
  },
  {
    id: "nature", name: "Природа", icon: <TreePine className="w-5 h-5" />,
    items: ENGLISH_VOCABULARY.nature,
  },
  {
    id: "body", name: "Тело", icon: <Hand className="w-5 h-5" />,
    items: ENGLISH_VOCABULARY.body,
  },
  {
    id: "emotions", name: "Эмоции", icon: <Smile className="w-5 h-5" />,
    items: ENGLISH_VOCABULARY.emotions,
  },
  {
    id: "home", name: "Дом", icon: <Home className="w-5 h-5" />,
    items: ENGLISH_VOCABULARY.home,
  },
  {
    id: "weather", name: "Погода", icon: <Sun className="w-5 h-5" />,
    items: ENGLISH_VOCABULARY.weather,
  },
  {
    id: "fruits", name: "Фрукты", icon: <Apple className="w-5 h-5" />,
    items: ENGLISH_VOCABULARY.fruits,
  },
];

export default function EnglishWordsPage() {
  const { t, label, language } = useLanguage();
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState<Category>(CATEGORIES[0]);
  const [listening, setListening] = useState(false);

  const speak = (text: string) => {
    void speakEnglish(text, 0.8);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50 p-4 pb-20">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Шапка */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/english")}
            className="rounded-full bg-white shadow-sm"
          >
            <ArrowLeft className="w-6 h-6" />
          </Button>
          <div>
            <h1 className="text-3xl font-black text-amber-600">First Words</h1>
            <p className="text-sm text-muted-foreground">{t("Первые английские слова", "First English words")}</p>
          </div>
        </div>

        {/* Переключатель категорий */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          {CATEGORIES.map((cat) => (
            <Button
              key={cat.id}
              onClick={() => {
                setActiveCategory(cat);
                setListening(false);
              }}
              className={`rounded-2xl px-4 py-2 flex items-center gap-2 whitespace-nowrap transition-all ${
                activeCategory.id === cat.id
                  ? "bg-amber-500 text-white shadow-md scale-105"
                  : "bg-white text-slate-700 hover:bg-amber-100"
              }`}
            >
              {cat.icon}
              <span className="font-bold">{label(cat.name)}</span>
            </Button>
          ))}
        </div>

        {listening ? (
          <AnimalListeningGame animals={activeCategory.items} onBack={() => setListening(false)} />
        ) : (
          <>
            {activeCategory.id === "animals" && (
              <Button className="w-full gap-2 rounded-2xl" size="lg" onClick={() => setListening(true)}>
                <Volume2 className="h-5 w-5" /> {t("Послушай и выбери", "Listen and choose")}
              </Button>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {activeCategory.items.map((item) => (
                <Card
                  key={item.word}
                  onClick={() => {
                    speak(item.word);
                    void recordLearned("english", item.word);
                  }}
                  className="p-5 bg-white border-2 border-amber-200 rounded-3xl text-center cursor-pointer hover:scale-105 transition-all shadow-sm flex flex-col items-center justify-between min-h-[150px]"
                >
                  <div className="text-5xl my-2">{item.emoji}</div>
                  <div>
                    <div className="text-xl font-bold text-slate-800">{item.word}</div>
                    {language === "ru" && <div className="text-xs text-slate-500">{item.translation}</div>}
                  </div>
                  <div className="mt-3 text-amber-500 p-2 bg-amber-50 rounded-full">
                    <Volume2 className="w-4 h-4" />
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
