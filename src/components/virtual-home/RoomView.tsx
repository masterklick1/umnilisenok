import { useLanguage } from "@/contexts/LanguageContext";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { useVirtualHome, UserRoomItem } from "@/hooks/useVirtualHome";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles, Heart } from "lucide-react";
import { listDrawings, useGalleryOwner, type Drawing } from "@/lib/drawing-gallery";
import { getPetStage } from "@/lib/pet-growth";
import { playCarHorn } from "@/lib/sound";

const FRAME_COLORS = ["border-amber-700", "border-rose-400", "border-emerald-500"];
const GOLD = ["border-yellow-400", "border-amber-400", "border-yellow-500"];
const RAINBOW = ["border-red-400", "border-sky-400", "border-violet-400"];

export const RoomView = () => {
  const { t, label } = useLanguage();
  const { userPet, userRoomItems, loading } = useVirtualHome();
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [zoom, setZoom] = useState<Drawing | null>(null);
  const [trafficLightColor, setTrafficLightColor] = useState(0);

  const owner = useGalleryOwner();
  const ownerId = owner?.id;
  const local = owner?.local;
  useEffect(() => {
    let active = true;
    setDrawings([]);
    setZoom(null);
    if (ownerId) {
      listDrawings({ id: ownerId, local: !!local }, 3)
        .then((items) => { if (active) setDrawings(items); })
        .catch((error) => console.warn("Could not load drawings", error));
    }
    return () => { active = false; };
  }, [ownerId, local]);

  const frameIcons = userRoomItems.filter((i) => i.room_items?.category === "frame").map((i) => i.room_items?.icon);
  const frames = frameIcons.includes("🌈") ? RAINBOW : frameIcons.includes("🖼️") ? GOLD : FRAME_COLORS;
  const furniture = userRoomItems.filter((i) => i.room_items?.category !== "frame");
  const trafficLightColors = [
    { color: "bg-red-500", label: t("Красный — стой", "Red — stop") },
    { color: "bg-yellow-400", label: t("Жёлтый — внимание", "Yellow — caution") },
    { color: "bg-green-500", label: t("Зелёный — можно идти", "Green — go") },
  ];

  if (loading) {
    return <Skeleton className="h-96 w-full rounded-2xl" />;
  }

  return (
    <div className="relative w-full min-h-[420px] rounded-3xl p-6 bg-gradient-to-b from-sky-100 via-indigo-50 to-amber-50 border-4 border-indigo-100/80 shadow-inner flex flex-col justify-between overflow-hidden">
      {/* Обои/Узоры на заднем фоне */}
      <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(#4f46e5_1px,transparent_1px)] [background-size:16px_16px]" />

      {/* Верхняя панель: Статус питомца */}
      <div className="relative z-10 flex items-center justify-between">
        {userPet ? (
          <div className="flex items-center gap-3 bg-white/80 backdrop-blur-md px-4 py-2 rounded-full border border-white shadow-sm">
            <span className="text-2xl">{userPet.pets?.icon || "🐾"}</span>
            <div>
              <p className="font-bold text-xs sm:text-sm text-gray-800">{userPet.pet_name}</p>
              <div className="flex items-center gap-1 text-[10px] text-rose-500 font-semibold">
                <Heart className="w-3 h-3 fill-rose-500" />
                <span>{userPet.happiness}{t("% счастья", "% happiness")}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-amber-100/80 text-amber-800 text-xs font-medium px-3 py-1.5 rounded-full border border-amber-200">
            {t("Заведите питомца в магазине! 🐾", "Adopt a pet in the shop! 🐾")}
          </div>
        )}

        <div className="flex items-center gap-1 text-xs text-indigo-600 bg-indigo-100/80 px-3 py-1.5 rounded-full font-medium">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{t("Предметов:", "Items:")} {userRoomItems.length}</span>
        </div>
      </div>

      {/* Рисунки ребёнка в рамках на стене */}
      <div className="relative z-10 flex justify-center gap-4 mt-4">
        {drawings.length > 0 ? (
          drawings.map((d, i) => (
            <button
              key={d.id}
              onClick={() => setZoom(zoom?.id === d.id ? null : d)}
              className={`bg-white p-1 border-[6px] ${frames[i % 3]} ${frames !== FRAME_COLORS ? "border-8 shadow-lg" : ""} rounded-sm shadow-md transition-transform hover:scale-105 ${i % 2 ? "rotate-2" : "-rotate-2"}`}
              aria-label={d.title || t("Рисунок", "Drawing")}
            >
              <img src={d.image_data} alt={d.title || t("Рисунок", "Drawing")} className="w-16 h-16 sm:w-20 sm:h-20 object-contain" />
            </button>
          ))
        ) : (
          <div className="border-4 border-dashed border-amber-300 rounded-sm px-3 py-2 text-[11px] text-amber-700 bg-white/50">
            {t("🖼️ Нарисуй картину в «Творчестве» — она повиснет здесь!", "🖼️ Save a picture in Arts and crafts to hang it here!")}
          </div>
        )}
      </div>
      {zoom && (
        <button onClick={() => setZoom(null)} className="relative z-20 mx-auto mt-3 block bg-white p-2 border-8 border-amber-700 rounded shadow-xl">
          <img src={zoom.image_data} alt={zoom.title || t("Рисунок", "Drawing")} className="max-h-64 object-contain" />
        </button>
      )}

      {/* Центр комнаты: Питомец */}
      <div className="relative z-10 flex flex-col items-center justify-center my-8">
        {userPet ? (
          <div className="group relative cursor-pointer">
            <div className={`${getPetStage(userPet.adopted_at).scale}`}><div className="text-8xl sm:text-9xl filter drop-shadow-xl transition-transform hover:scale-110 duration-300 animate-bounce-gentle">
              {userPet.pets?.icon || "🐾"}
            </div></div>
            <p className="text-center text-xs font-bold text-indigo-700 mt-1">{label(getPetStage(userPet.adopted_at).label)}</p>
            <div className="w-24 h-4 bg-black/10 rounded-full blur-sm mx-auto mt-2" />
          </div>
        ) : (
          <div className="text-center py-10">
            <p className="text-4xl mb-2">🏠</p>
            <p className="text-gray-500 text-sm">{t("Ваша комната пока пуста", "Your room is empty")}</p>
          </div>
        )}
      </div>

      {/* Нижняя часть комнаты: Мебель и предметы */}
      <div className="relative z-10 border-t border-indigo-100/60 pt-4">
        <p className="text-xs font-semibold text-gray-500 mb-2">{t("Мебель в комнате:", "Furniture in the room:")}</p>
        {furniture.length > 0 ? (
          <div className="flex items-center gap-3 overflow-x-auto pb-2">
            {furniture.map((item: UserRoomItem, idx: number) => (
              {item.room_items?.name === "Интерактивный светофор" ? (
                <button
                  key={item.id || idx}
                  type="button"
                  onClick={() => {
                    setTrafficLightColor((current) => (current + 1) % trafficLightColors.length);
                    playCarHorn();
                  }}
                  aria-label={t("Переключить цвет светофора", "Change traffic light")}
                  className="p-3 min-w-[112px] flex flex-col items-center justify-center gap-2 rounded-xl bg-white/95 border-2 border-emerald-200 shadow-md hover:shadow-lg active:scale-95 transition-all"
                >
                  <span className="flex flex-col items-center gap-1 rounded-2xl bg-slate-800 p-2.5 shadow-inner">
                    {trafficLightColors.map((light, lightIndex) => (
                      <span
                        key={light.color}
                        className={`h-5 w-5 rounded-full border border-white/30 ${lightIndex === trafficLightColor ? light.color : "bg-slate-600"}`}
                      />
                    ))}
                  </span>
                  <span className="text-[10px] font-bold text-gray-700">{label(item.room_items?.name)}</span>
                  <span className="text-[10px] font-semibold text-emerald-700">{trafficLightColors[trafficLightColor].label}</span>
                  <span className="text-[9px] text-gray-500">{t("Нажми и переключи", "Tap to change")}</span>
                </button>
              ) : (
                <Card
                  key={item.id || idx}
                  className="p-3 min-w-[70px] flex flex-col items-center justify-center bg-white/90 backdrop-blur-sm border-indigo-100 shadow-sm hover:shadow-md transition-shadow"
                >
                  <span className="text-3xl">{item.room_items?.icon || "📦"}</span>
                  <span className="text-[10px] font-medium text-gray-600 mt-1 truncate max-w-[60px]">
                    {label(item.room_items?.name)}
                  </span>
                </Card>
              )}
            ))}
          </div>
        ) : (
          <div className="text-xs text-gray-400 italic bg-white/40 p-3 rounded-xl border border-dashed border-gray-300 text-center">
            {t("Купите мебель в магазине, чтобы украсить комнату! ✨", "Get furniture from the shop to decorate your room! ✨")}
          </div>
        )}
      </div>
    </div>
  );
};
