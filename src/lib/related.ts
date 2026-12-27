import { isSilver } from "./kinds";
import { isWearable, type Product } from "./types";

/**
 * What a guide points the reader to (PG-12): the pieces people start with, as on the price page: a
 * 24K bar of 1, 5 and 10 g and the 8 g gold pound: the cheapest of each that is in stock, else the
 * cheapest there is (the page still exists and is worth the link; the card says it is out of stock).
 */
export function relatedPieces(products: Product[]): Product[] {
  const gold = products.filter((p) => !isSilver(p));
  const cheapest = (match: (p: Product) => boolean) => {
    const found = gold.filter(match).sort((a, b) => Number(a.inStock === false) - Number(b.inStock === false) || a.pricePiastres - b.pricePiastres);
    return found[0];
  };
  const bar = (grams: number) => cheapest((p) => p.karat === 24 && p.weightGrams === grams && p.category !== "coin" && !isWearable(p.category));
  const pound = cheapest((p) => p.category === "coin" && p.weightGrams === 8);
  return [bar(1), bar(5), bar(10), pound].filter((p): p is Product => Boolean(p));
}
