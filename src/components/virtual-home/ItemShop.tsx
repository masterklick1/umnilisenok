import { useLanguage } from "@/contexts/LanguageContext";
import { useState } from "react";
import { useVirtualHome, Pet, RoomItem } from "@/hooks/useVirtualHome";
import { useUserProgress } from "@/hooks/useUserProgress";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Star, ShoppingBag, Heart, Check, Trophy } from "lucide-react";
import { RewardItems } from "./RewardItems";
import { AchievementRewards } from "./AchievementRewards";

export const ItemShop = () => {
  const { t, label } = useLanguage();
  const { roomItems, pets, userRoomItems, userPets, buyItem, adoptPet, claimReward, refetch } = useVirtualHome();
  const { progress, refetch: refetchProgress } = useUserProgress();
  const rewardItems = roomItems.filter((i) => i.unlock_subject);
  const achievementItems = roomItems.filter((i) => i.unlock_achievement_id);
  const achievementPets = pets.filter((p) => p.unlock_achievement_id);
  const shopItems = roomItems.filter((i) => !i.unlock_subject && !i.unlock_achievement_id);
  const shopPets = pets.filter((p) => !p.unlock_achievement_id);

  // Состояния для модального окна приюта/покупки питомца
  const [selectedPet, setSelectedPet] = useState<Pet | null>(null);
  const [petName, setPetName] = useState("");
  const [isPetModalOpen, setIsPetModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Проверка: куплена ли уже меблировка
  const isItemPurchased = (itemId: string) => {
    return userRoomItems.some((item) => item.item_id === itemId);
  };

  // Покупка предмета интерьера
  const handleBuyItem = async (item: RoomItem) => {
    setIsSubmitting(true);
    const success = await buyItem(item);
    if (success) await refetchProgress();
    setIsSubmitting(false);
  };

  // Открытие диалога для покупки питомца
  const handleOpenPetModal = (pet: Pet) => {
    setSelectedPet(pet);
    setPetName("");
    setIsPetModalOpen(true);
  };

  // Подтверждение покупки питомца
  const handleConfirmAdopt = async () => {
    if (!selectedPet || !petName.trim()) return;

    setIsSubmitting(true);
    const success = await adoptPet(selectedPet, petName.trim());
    setIsSubmitting(false);

    if (success) {
      await refetchProgress();
      setIsPetModalOpen(false);
      setSelectedPet(null);
      setPetName("");
    }
  };

  const userStars = (progress as any)?.stars ?? 0;

  return (
    <div className="space-y-6">
      {/* Шапка магазина с балансом звёзд */}
      <div className="flex items-center justify-between bg-gradient-to-r from-amber-100 to-yellow-100 p-4 rounded-xl border border-yellow-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-amber-900">{t("Магазин товаров", "Shop")}</h2>
          <p className="text-sm text-amber-700">{t("Украшай комнату и заводи новых питомцев", "Decorate your room and adopt pets")}</p>
        </div>
        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-sm border border-yellow-300">
          <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
          <span className="font-bold text-amber-900">{userStars}</span>
        </div>
      </div>

      {/* Вкладки: Предметы / Питомцы */}
      <Tabs defaultValue="items" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="items" className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4" />
            {t("Мебель", "Furniture")}
          </TabsTrigger>
          <TabsTrigger value="pets" className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-rose-500" />
            {t("Питомцы", "Pets")}
          </TabsTrigger>
          <TabsTrigger value="rewards" className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            {t("Награды", "Rewards")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="rewards" className="mt-4">
          <AchievementRewards items={achievementItems} pets={achievementPets} owned={userRoomItems} ownedPets={userPets} onClaim={claimReward} onPetClaimed={refetch} />
          <div className="h-6" />
          <RewardItems items={rewardItems} owned={userRoomItems} onClaim={claimReward} />
        </TabsContent>

        {/* Вкладка 1: Предметы интерьера */}
        <TabsContent value="items" className="mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {shopItems.map((item: RoomItem) => {
              const purchased = isItemPurchased(item.id);
              const canAfford = userStars >= item.price_stars;

              return (
                <Card key={item.id} className="flex flex-col justify-between">
                  <CardHeader className="pb-2">
                    <div className="text-4xl text-center my-2">{item.icon}</div>
                    <CardTitle className="text-base text-center">{label(item.name)}</CardTitle>
                    {item.description && (
                      <CardDescription className="text-xs text-center">
                        {label(item.description)}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="pt-0 flex flex-col gap-3">
                    <div className="flex items-center justify-center gap-1 text-sm font-semibold text-amber-600">
                      <Star className="w-4 h-4 fill-amber-500" />
                      {item.price_stars}
                    </div>

                    {purchased ? (
                      <Button variant="secondary" disabled className="w-full gap-1">
                        <Check className="w-4 h-4 text-green-600" />{t("Куплено", "Owned")}
                      </Button>
                    ) : (
                      <Button
                        onClick={() => handleBuyItem(item)}
                        disabled={!canAfford || isSubmitting}
                        className="w-full"
                      >
                        {t("Купить", "Buy")}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* Вкладка 2: Питомцы */}
        <TabsContent value="pets" className="mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {shopPets.map((pet: Pet) => {
              const canAfford = userStars >= pet.price_stars;
              const countOwned = userPets.filter((p) => p.pet_id === pet.id).length;

              return (
                <Card key={pet.id} className="flex flex-col justify-between border-rose-100">
                  <CardHeader className="pb-2">
                    <div className="text-5xl text-center my-2">{pet.icon}</div>
                    <CardTitle className="text-base text-center">{label(pet.species || pet.name)}</CardTitle>
                    {countOwned > 0 && (
                      <CardDescription className="text-xs text-center text-rose-500 font-medium">
                        {t("У вас уже есть (", "Already adopted (")}{countOwned})
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="pt-0 flex flex-col gap-3">
                    <div className="flex items-center justify-center gap-1 text-sm font-semibold text-amber-600">
                      <Star className="w-4 h-4 fill-amber-500" />
                      {pet.price_stars}
                    </div>

                    <Button
                      onClick={() => handleOpenPetModal(pet)}
                      disabled={!canAfford || isSubmitting}
                      className="w-full bg-rose-500 hover:bg-rose-600 text-white"
                    >
                      {t("Завести питомца", "Adopt a pet")}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* Диалог выбора имени питомца */}
      <Dialog open={isPetModalOpen} onOpenChange={setIsPetModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span>{selectedPet?.icon}</span> {t("Новый питомец!", "A new pet!")}
            </DialogTitle>
            <DialogDescription>
              {t("Придумай имя для своего нового друга (", "Name your new friend (")}{label(selectedPet?.species || selectedPet?.name)}).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="pet-name">{t("Кличка питомца", "Pet’s name")}</Label>
              <Input
                id="pet-name"
                placeholder={t("Например: Барсик, Дружок...", "For example, Biscuit or Buddy…")}
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                maxLength={20}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsPetModalOpen(false)}
              disabled={isSubmitting}
            >
              {t("Отмена", "Cancel")}
            </Button>
            <Button
              onClick={handleConfirmAdopt}
              disabled={!petName.trim() || isSubmitting}
              className="bg-rose-500 hover:bg-rose-600 text-white"
            >
              {t("Подтвердить (", "Confirm (")}{selectedPet?.price_stars} ⭐)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
