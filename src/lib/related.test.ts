import { describe, expect, it } from "vitest";
import { relatedPieces } from "./related";
import type { Product } from "./types";

const piece = (id: number, over: Partial<Product>): Product => ({ id, category: "bar", karat: 24, weightGrams: 1, pricePiastres: 650000, inStock: true, ...over }) as Product;

describe("the pieces a guide points to", () => {
  it("takes the cheapest in-stock 24K bar of 1, 5 and 10 g and the 8 g pound, in that order", () => {
    const list = [
      piece(1, { weightGrams: 10, pricePiastres: 6600000 }),
      piece(2, { weightGrams: 10, pricePiastres: 6560000 }),
      piece(3, { weightGrams: 1, pricePiastres: 670000 }),
      piece(4, { weightGrams: 5, pricePiastres: 3290000 }),
      piece(5, { category: "coin", karat: 21, weightGrams: 8, pricePiastres: 4610000 }),
      piece(6, { weightGrams: 2.5, pricePiastres: 1652000 }),
    ];
    expect(relatedPieces(list).map((p) => p.id)).toEqual([3, 4, 2, 5]);
  });

  it("prefers a piece in stock, even a dearer one, and falls back to one that is not", () => {
    const list = [piece(1, { weightGrams: 1, inStock: false, pricePiastres: 600000 }), piece(2, { weightGrams: 1, pricePiastres: 700000 }), piece(3, { weightGrams: 5, inStock: false })];
    expect(relatedPieces(list).map((p) => p.id)).toEqual([2, 3]);
  });

  it("leaves out silver and pieces worn as jewellery", () => {
    const list = [
      piece(2, { weightGrams: 5, karat: 999 as Product["karat"] }),
      piece(3, { weightGrams: 10, category: "pendants" }),
      piece(4, { weightGrams: 10 }),
    ];
    expect(relatedPieces(list).map((p) => p.id)).toEqual([4]);
  });

  it("is empty with no catalogue", () => {
    expect(relatedPieces([])).toEqual([]);
  });
});
