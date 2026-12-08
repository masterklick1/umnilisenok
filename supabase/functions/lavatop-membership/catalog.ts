export type LavaCatalog = {
  items?: { offers?: { id: string; prices: { currency: string; periodicity: string; amount: number }[] }[] }[];
  nextPage?: string | null;
};

// The v2 products response places offers directly on each product, not under data.
export function catalogPrice(catalog: LavaCatalog, offerId: string, periodicity: string) {
  return catalog.items?.flatMap(item => item.offers ?? [])
    .find(offer => offer.id === offerId)?.prices
    ?.find(price => price.currency === 'RUB' && price.periodicity === periodicity);
}