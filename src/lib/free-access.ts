export const FULLY_FREE_ROUTES = ["/", "/settings", "/alphabet", "/russian/toys"] as const;
export const PARTIAL_FREE_ROUTES = [
  "/math", "/reading", "/tales", "/english", "/english/course",
  "/english/alphabet", "/world", "/creativity", "/intellect", "/safety",
] as const;

export function isFreeRoute(pathname: string): boolean {
  return FULLY_FREE_ROUTES.includes(pathname as (typeof FULLY_FREE_ROUTES)[number]) ||
    PARTIAL_FREE_ROUTES.includes(pathname as (typeof PARTIAL_FREE_ROUTES)[number]);
}

export function isFreeItem(section: string, item: string | number): boolean {
  const value = String(item).trim().toLowerCase();
  switch (section) {
    case "math":
    case "reading":
      return value === "1";
    case "tales":
      return value === "0" || value === "1" || value === "story-1" || value === "story-2" || value === "riddle-1" || value === "riddle-2";
    case "english-course":
      return value === "0" || value === "1" || value === "2" || value === "1" || value === "2" || value === "3";
    case "world":
      return value === "animals" || value === "животные";
    case "creativity":
      return value === "draw" || value === "рисовать" || value === "0" || value === "1";
    case "intellect":
      return value === "odd-one-out" || value === "найди лишнее" || value === "0";
    case "safety":
      return value === "traffic" || value === "0";
    default:
      return false;
  }
}
