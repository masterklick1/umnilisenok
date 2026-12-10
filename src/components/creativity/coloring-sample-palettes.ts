import type { ColoringImage } from "./coloring-scenes";

// Curated color families for each illustration. Repeated vector paths keep the
// sample and outline composition identical; these palettes make the sample coherent.
const PALETTES: Record<string, string[]> = {
  cat: ["#F4B35E","#FCE5BE","#6B4938","#F2A0A0"], butterfly: ["#F4A7C5","#8BC9F0","#F7D66D","#9BD6A5","#B9A0E8"],
  house: ["#F2C078","#E9A0A0","#8CC6E8","#A6D49A","#8B6348"], car: ["#E85D5D","#F7D66D","#8BC9F0","#414B5A","#343434"],
  fish: ["#72C7E8","#F6C85F","#F29A79","#6BA7D6","#F4D7A1"], star: ["#F7D65C","#FFE9A8","#E8A7D2"],
  bear: ["#B98255","#E9C49B","#5B4033","#F1A0A0"], rocket: ["#E86F65","#8BC9F0","#F7D66D","#6D77B8","#F29A52"],
  flower: ["#F4A7C5","#F7D66D","#8BCB8A","#E98DB5"], sun: ["#F7C948","#FCE38A","#F29A52"],
  balloon: ["#EF8CA8","#8BC9F0","#F7D66D"], heart: ["#E96B78","#F3A0A8"], icecream: ["#F4A7C5","#F7D66D","#B9A0E8","#C98B62"],
  tree: ["#6DBB78","#9BD58A","#8B6348","#F7D66D"], mushroom: ["#E86F65","#F4E2C1","#B98255","#78B889"],
  apple: ["#E85D5D","#77B96B","#8B6348"], ball: ["#E96B78","#8BC9F0","#F7D66D","#83C69B"],
  cloud: ["#B9DDF2","#FFFFFF","#F7D66D"],
  space: ["#344B86","#8BC9F0","#F7D66D","#B9A0E8","#F29A52"], dinosaur: ["#78BD83","#A7D98D","#F4C56A","#E98D79"],
  turtle: ["#78BD83","#E5B96F","#8BC9F0"], lion: ["#E7A94F","#F5D49A","#B97842"],
  elephant: ["#9CAFCB","#D7DFEA","#E98D9B"], rabbit: ["#F2E4D4","#EFA8B7","#8B7770"],
  hedgehog: ["#B98255","#E9C49B","#78B889"], giraffe: ["#F1C24D","#B97842","#F9E4A8"],
  panda: ["#F7F5EF","#343434","#E98D9B"], parrot: ["#E85D5D","#F7D66D","#4DAA83","#3F91CE"],
  whale: ["#6EB7DE","#B9DDF2","#F7F5EF"], ladybug: ["#E85D5D","#343434","#78BD83"],
  tulip: ["#E96B78","#F6A7B6","#78BD83"], sunflower: ["#F7C948","#8B6348","#78BD83"],
  cactus: ["#5FAE76","#9BD58A","#F3D58A"], rainbow: ["#E96B78","#F29A52","#F7D66D","#78BD83","#6EB7DE","#9B86D5"],
  carrot: ["#F28C38","#78BD83","#F6C66A"], strawberry: ["#E85D5D","#78BD83","#F4A7C5"],
  pear: ["#A8C96A","#E3D982","#78A75A"], bus: ["#F2C34E","#E85D5D","#8BC9F0","#414B5A"],
  helicopter: ["#78BD83","#F7D66D","#E85D5D","#8BC9F0"], tractor: ["#68A96B","#F7D66D","#414B5A"],
  submarine: ["#F2C34E","#8BC9F0","#F7D66D","#414B5A"], schoolbag: ["#E85D5D","#8BC9F0","#F7D66D","#414B5A"],
  "alphabet-a": ["#E85D5D","#F7D66D","#8BC9F0"], "numbers-123": ["#E85D5D","#78BD83","#8BC9F0"],
  banana: ["#F7D34A","#E8B83D","#78A75A"], grapes: ["#8C70C7","#B59AE5","#78A75A"],
  "magic-castle": ["#9B86D5","#F7D66D","#E9A0A0","#8BC9F0"], dragon: ["#78BD83","#F7D66D","#E98D79","#8BC9F0"],
  kite: ["#E85D5D","#8BC9F0","#F7D66D","#78BD83"], orange: ["#F28C38","#F7B64A","#78A75A"],
  watermelon: ["#E96B78","#78BD83","#F3E5B5"], pumpkin: ["#F28C38","#F7B64A","#78A75A"],
  reef: ["#6EB7DE","#E98D79","#F7D66D","#78BD83"], tulip: ["#E96B78","#78BD83"],
  sunflower: ["#F7C948","#78BD83"], mushroom: ["#E86F65","#F4E2C1"],
  airship: ["#8BC9F0","#E9A0A0","#F7D66D","#78BD83"], farm: ["#E7C078","#78BD83","#8BC9F0","#B98255"],
  gift: ["#E96B78","#F7D66D","#8BC9F0","#B9A0E8"], "butterfly-garden": ["#F4A7C5","#8BC9F0","#F7D66D","#78BD83"],
  "sailboat": ["#E85D5D","#8BC9F0","#F7F5EF","#F7D66D"], "rocket-moon": ["#8BC9F0","#9B86D5","#F7D66D","#E85D5D"],
  "turtle-beach": ["#78BD83","#E5B96F","#8BC9F0","#F7D66D"], birthday: ["#E96B78","#8BC9F0","#F7D66D","#78BD83"],
  castle: ["#B9A0E8","#F7D66D","#E9A0A0","#8BC9F0"], "fox-home": ["#E98D45","#F2D1A2","#78BD83"],
  "lion-cub": ["#E7A94F","#F5D49A","#B97842"], "turtle-beach": ["#78BD83","#E5B96F","#8BC9F0"],
  "rocket-moon": ["#8BC9F0","#9B86D5","#F7D66D"], "numbers-123": ["#E85D5D","#78BD83","#8BC9F0"],
};

export function getColoringSampleColors(image: ColoringImage, numberedPalette?: string[]) {
  return Object.fromEntries(image.paths.map((_, index) => [
    index,
    numberedPalette
      ? numberedPalette[index % numberedPalette.length]
      : (PALETTES[image.id] ?? ["#F4B35E", "#8BC9F0", "#78BD83", "#E98D9B"])[index % (PALETTES[image.id] ?? ["#F4B35E", "#8BC9F0", "#78BD83", "#E98D9B"]).length],
  ]));
}
