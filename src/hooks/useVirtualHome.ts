import { useLanguage } from "@/contexts/LanguageContext";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface Pet {
  id: string;
  name?: string;
  species?: string;
  icon: string;
  price_stars: number;
  unlock_achievement_id?: string | null;
}

export interface UserPet {
  id: string;
  user_id: string;
  pet_id: string;
  pet_name: string;
  happiness: number;
  hunger: number;
  energy: number;
  adopted_at?: string | null;
  pets?: Pet;
}

export interface RoomItem {
  id: string;
  name: string;
  icon: string;
  price_stars: number;
  description?: string;
  category?: string;
  unlock_subject?: string | null;
  unlock_count?: number | null;
  unlock_achievement_id?: string | null;
}

export interface UserRoomItem {
  id: string;
  user_id: string;
  item_id: string;
  room_items?: RoomItem;
}

export const useVirtualHome = () => {
  const { t } = useLanguage();
  const [pets, setPets] = useState<Pet[]>([]);
  const [roomItems, setRoomItems] = useState<RoomItem[]>([]);
  const [userPets, setUserPets] = useState<UserPet[]>([]);
  const [userPet, setUserPet] = useState<UserPet | null>(null);
  const [userRoomItems, setUserRoomItems] = useState<UserRoomItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const { toast } = useToast();

  // Загрузка данных
  const fetchData = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      // 1. Получаем каталоги
      const { data: petsData } = await supabase.from("pets").select("*");
      const { data: itemsData } = await supabase.from("room_items").select("*");

      if (petsData) setPets(petsData as Pet[]);
      if (itemsData) setRoomItems(itemsData as RoomItem[]);

      if (user) {
        // 2. Получаем питомцев пользователя
        const { data: myPets } = await supabase
          .from("user_pets")
          .select("*, pets(*)")
          .eq("user_id", user.id);

        if (myPets && myPets.length > 0) {
          const formattedPets = myPets as UserPet[];
          setUserPets(formattedPets);
          setUserPet(formattedPets[0]);
        } else {
          setUserPets([]);
          setUserPet(null);
        }

        // 3. Получаем мебель пользователя
        const { data: myItems } = await supabase
          .from("user_room_items")
          .select("*, room_items(*)")
          .eq("user_id", user.id);

        if (myItems) {
          setUserRoomItems(myItems as UserRoomItem[]);
        }
      }
    } catch (error) {
      console.error("Ошибка при загрузке данных виртуального дома:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Выбор активного питомца
  const selectPet = (pet: UserPet) => {
    setUserPet(pet);
  };

  // Списание билета выполняется атомарно на сервере.
  const useGameTicket = async (): Promise<boolean> => {
    try {
      const { data, error } = await (supabase as any).rpc("consume_game_ticket");
      if (error) throw error;
      if (data === true) return true;
      toast({
        title: t("Нет билетов! 🎟️", "No tickets left! 🎟️"),
        description: t("Выполняйте задания, чтобы получить билеты на игры.", "Finish activities to earn tickets for games."),
        variant: "destructive",
      });
      return false;
    } catch (err) {
      console.error("Ошибка при списании билета:", err);
      toast({ title: t("Ошибка", "Error"), description: t("Не удалось списать билет. Попробуйте ещё раз.", "Could not use the ticket. Please try again."), variant: "destructive" });
      return false;
    }
  };

  // Покупка питомца и списание звёзд — одна транзакция на сервере.
  const adoptPet = async (pet: Pet, name: string): Promise<boolean> => {
    try {
      const cleanName = name.trim().slice(0, 20);
      if (!cleanName) return false;
      const { data, error } = await (supabase as any).rpc("adopt_virtual_pet", {
        p_pet_id: pet.id,
        p_pet_name: cleanName,
      });
      if (error) throw error;
      if (data !== true) {
        toast({
          title: t("Недостаточно звёзд ⭐", "Not enough stars ⭐"),
          description: t(`Нужно ${pet.price_stars} звёзд для покупки!`, `You need ${pet.price_stars} stars to adopt this pet.`),
          variant: "destructive",
        });
        return false;
      }
      toast({ title: t("Поздравляем! 🎉", "Congratulations! 🎉"), description: t(`Вы завели питомца по имени ${cleanName}!`, `You adopted ${cleanName}!`) });
      await fetchData();
      return true;
    } catch (error) {
      console.error("Ошибка при адаптации питомца:", error);
      toast({ title: t("Ошибка", "Error"), description: t("Не удалось завести питомца.", "Couldn’t adopt the pet."), variant: "destructive" });
      return false;
    }
  };

  // Кормление и списание одной звезды выполняются атомарно.
  const feedPet = async () => {
    if (!userPet) return;
    try {
      const { data, error } = await (supabase as any).rpc("feed_virtual_pet", { p_user_pet_id: userPet.id });
      if (error) throw error;
      if (data !== true) {
        toast({ title: t("Недостаточно звёзд или питомец уже сыт ⭐", "Not enough stars or your pet is already full ⭐"), variant: "destructive" });
        return;
      }
      await fetchData();
      toast({ title: t("Вкусно! 🥣", "Yummy! 🥣"), description: t(`${userPet.pet_name} покушал и рад!`, `${userPet.pet_name} enjoyed the meal!`) });
    } catch (error) {
      console.error("Ошибка при кормлении:", error);
      toast({ title: t("Ошибка", "Error"), description: t("Не удалось покормить питомца.", "Couldn’t feed the pet."), variant: "destructive" });
    }
  };

  // Отдых питомца
  const restPet = async () => {
    if (!userPet) return;

    try {
      const newEnergy = 100;
      const { error } = await supabase
        .from("user_pets")
        .update({ energy: newEnergy })
        .eq("id", userPet.id);
      if (error) throw error;

      setUserPet((prev) => (prev ? { ...prev, energy: newEnergy } : null));

      toast({
        title: t("Сладкие сны! 😴", "Sweet dreams! 😴"),
        description: t(`${userPet.pet_name} отдохнул и полон сил!`, `${userPet.pet_name} is rested and full of energy!`),
      });
    } catch (error) {
      console.error("Ошибка при отдыхе:", error);
      toast({ title: t("Ошибка", "Error"), description: t("Не удалось сохранить отдых питомца.", "Could not save your pet's rest."), variant: "destructive" });
    }
  };

  // Покупка мебели и списание звёзд — одна транзакция на сервере.
  const buyItem = async (item: RoomItem): Promise<boolean> => {
    try {
      const { data, error } = await (supabase as any).rpc("buy_virtual_home_item", { p_item_id: item.id });
      if (error) throw error;
      if (data !== true) {
        toast({ title: t("Недостаточно звёзд или предмет уже куплен ⭐", "Not enough stars or item already owned ⭐"), variant: "destructive" });
        return false;
      }
      toast({ title: t("Успешно! 🛒", "Purchased! 🛒"), description: t(`Вы купили ${item.name}!`, `You bought ${item.name}!`) });
      await fetchData();
      return true;
    } catch (error) {
      console.error("Ошибка при покупке предмета:", error);
      toast({ title: t("Ошибка", "Error"), description: t("Не удалось купить предмет.", "Couldn’t buy the item."), variant: "destructive" });
      return false;
    }
  };

  // Получение награды за учёбу (проверка на сервере)
  const claimReward = async (item: RoomItem): Promise<boolean> => {
    const { data, error } = await supabase.rpc("claim_reward_item", { _item_id: item.id });
    if (error || !data) {
      toast({
        title: t("Пока рано 🦊", "Keep going 🦊"),
        description: t("Позанимайся ещё немного, и награда откроется!", "Keep practicing to unlock the reward!"),
        variant: "destructive",
      });
      return false;
    }
    toast({ title: t("Награда получена! 🎉", "Reward claimed! 🎉"), description: t(`${item.name} теперь в твоей комнате!`, `${item.name} is now in your room!`) });
    await fetchData();
    return true;
  };

  // Игра с питомцем (повышение счастья)
  const playWithPet = async () => {
    if (!userPet) return;
    try {
      const newHappiness = Math.min(100, userPet.happiness + 25);
      const { error } = await supabase
        .from("user_pets")
        .update({ happiness: newHappiness })
        .eq("id", userPet.id);
      if (error) throw error;

      setUserPet((prev) => (prev ? { ...prev, happiness: newHappiness } : null));
      toast({ title: t("Здорово поиграли! 🎉", "Great playtime! 🎉") });
    } catch (error) {
      console.error("Ошибка игры с питомцем:", error);
      toast({ title: t("Ошибка", "Error"), description: t("Не удалось сохранить игру с питомцем.", "Could not save playtime."), variant: "destructive" });
    }
  };

  return {
    pets,
    roomItems,
    userPets,
    userPet,
    userRoomItems,
    loading,
    selectPet,
    adoptPet,
    feedPet,
    restPet,
    buyItem,
    claimReward,
    useGameTicket,
    playWithPet,
    refetch: fetchData,
  };
};
