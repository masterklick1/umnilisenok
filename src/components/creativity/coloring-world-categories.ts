import type { ColoringImage } from "./coloring-scenes";

export const COLORING_WORLD_CATEGORIES = [
 { id: "animals", title: "Животные", imageIds: ["cat","bear","fox-home","dinosaur","turtle-beach","lion-cub","elephant","rabbit","hedgehog","panda"] },
 { id: "nature", title: "Цветы и природа", imageIds: ["butterfly","flower","sun","tree","mushroom","cloud","butterfly-garden","reef","tulip","sunflower"] },
 { id: "transport", title: "Транспорт", imageIds: ["car","rocket","train","airship","sailboat","rocket-moon","bus","helicopter","tractor","submarine"] },
 { id: "fairy", title: "Сказочные сюжеты", imageIds: ["house","star","heart","balloon","castle","gift","birthday","magic-castle","dragon","kite"] },
 { id: "food", title: "Фрукты и овощи", imageIds: ["apple","icecream","carrot","strawberry","pear","banana","grapes","orange","watermelon","pumpkin"] },
 { id: "learning", title: "Обучение и творчество", imageIds: ["space","ball","parrot","ladybug","cactus","rainbow","schoolbag","alphabet-a","numbers-123","giraffe"] },
] as const;

export function categoryForColoring(image: ColoringImage) {
 return COLORING_WORLD_CATEGORIES.find((category) => (category.imageIds as readonly string[]).includes(image.id));
}
