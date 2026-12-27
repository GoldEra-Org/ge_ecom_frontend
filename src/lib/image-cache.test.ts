import { describe, expect, it } from "vitest";
import { imageCacheKey, imageVariant } from "../../cloudflare/image-cache.mjs";

const IMAGE = "https://goldgram.eg/_next/image?url=%2Fimages%2Fproducts%2Fa.png&w=750&q=75";

describe("the /_next/image edge cache key", () => {
  it("follows OpenNext's format choice: AVIF first, then WebP, else the original", () => {
    expect(imageVariant("image/avif,image/webp,image/*,*/*;q=0.8")).toBe("image/avif");
    expect(imageVariant("image/webp,image/*")).toBe("image/webp");
    expect(imageVariant("image/png,image/*")).toBe("original");
    expect(imageVariant(null)).toBe("original");
  });

  it("keeps the picture's own address and adds the format, so formats never share an entry", () => {
    const avif = imageCacheKey(IMAGE, "image/avif,image/webp");
    const webp = imageCacheKey(IMAGE, "image/webp");
    expect(avif).not.toBe(webp);
    expect(new URL(avif!).searchParams.get("url")).toBe("/images/products/a.png");
    expect(new URL(avif!).searchParams.get("w")).toBe("750");
    expect(new URL(avif!).searchParams.get("__format")).toBe("image/avif");
  });

  it("gives two browsers that get the same format the same key", () => {
    expect(imageCacheKey(IMAGE, "image/avif,image/webp,image/apng,*/*;q=0.8")).toBe(imageCacheKey(IMAGE, "image/avif,image/webp,image/*"));
  });

  it("keys different widths and pictures apart", () => {
    expect(imageCacheKey(IMAGE, "image/avif")).not.toBe(imageCacheKey(IMAGE.replace("w=750", "w=828"), "image/avif"));
    expect(imageCacheKey(IMAGE, "image/avif")).not.toBe(imageCacheKey(IMAGE.replace("a.png", "b.png"), "image/avif"));
  });

  it("leaves every other address alone", () => {
    expect(imageCacheKey("https://goldgram.eg/gold-bars", "image/avif")).toBeNull();
    expect(imageCacheKey("https://goldgram.eg/images/products/a.png", "image/avif")).toBeNull();
    expect(imageCacheKey("https://goldgram.eg/api/prices", null)).toBeNull();
  });
});
