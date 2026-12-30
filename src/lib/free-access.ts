export const FULLY_FREE_ROUTES = ["/", "/settings", "/alphabet", "/russian/toys"] as const;
export const PARTIAL_FREE_ROUTES = [
  "/math", "/reading", "/tales", "/english", "/english/course",
  "/english/alphabet", "/world", "/creativity", "/intellect", "/safety",
] as const;

export function isFreeRoute(pathname: string): boolean {
  return FULLY_FREE_ROUTES.includes(pathname as (typeof FULLY_FREE_ROUTES)[number]) ||
    PARTIAL_FREE_ROUTES.includes(pathname as (typeof PARTIAL_FREE_ROUTES)[number]);
}
