import { describe, expect, it } from "vitest";
import { cachedImageResponse, imageCacheKey } from "../../scripts/cf-image-cache.mjs";

// Cloudflare's cache, in memory: match/put by URL, like caches.default.
function memoryCache() {
  const store = new Map<string, Response>();
  return {
    store,
    async match(req: Request) {
      return store.get(req.url)?.clone();
    },
    async put(req: Request, res: Response) {
      store.set(req.url, new Response(await res.arrayBuffer(), res));
    },
  };
}

function setup(answer: () => Response) {
  const cache = memoryCache();
  const pending: Promise<unknown>[] = [];
  const ctx = { waitUntil: (p: Promise<unknown>) => pending.push(p) };
  let resized = 0;
  const handler = async () => {
    resized++;
    return answer();
  };
  const get = async (path: string, accept = "image/avif,image/webp,*/*", method = "GET") => {
    const url = new URL(`https://goldgram.eg${path}`);
    const res = await cachedImageResponse(url, new Request(url, { method, headers: { Accept: accept } }), {}, ctx, handler, cache);
    await Promise.all(pending);
    return res;
  };
  return { cache, get, resized: () => resized };
}

const photo = "/_next/image?url=%2Fimages%2Fproducts%2Fbar-18.png&w=384&q=75";
const avif = (cacheControl?: string) => () =>
  new Response("AVIF-BYTES", {
    headers: { "Content-Type": "image/avif", ...(cacheControl ? { "Cache-Control": cacheControl } : {}) },
  });

describe("resized pictures are kept in Cloudflare's cache (/_next/image, LCP)", () => {
  it("the second visitor gets the stored picture: it is resized once", async () => {
    const t = setup(avif("public, max-age=315360000, immutable"));
    const first = await t.get(photo);
    const second = await t.get(photo);
    expect(await first.text()).toBe("AVIF-BYTES");
    expect(await second.text()).toBe("AVIF-BYTES");
    expect(second.headers.get("Cache-Control")).toBe("public, max-age=315360000, immutable");
    expect(t.resized()).toBe(1);
  });

  it("a picture without a cache header (the logo) gets 4 hours, like Next on Vercel", async () => {
    const t = setup(avif());
    const res = await t.get("/_next/image?url=%2Flogo.png&w=128&q=75");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=14400");
  });

  it("an AVIF browser and a WebP-only browser never get each other's picture", async () => {
    const t = setup(avif());
    await t.get(photo, "image/avif,image/webp");
    await t.get(photo, "image/webp");
    await t.get(photo, "image/png");
    expect(t.resized()).toBe(3);
    expect([...t.cache.store.keys()].map((k) => new URL(k).searchParams.get("format"))).toEqual([
      "image/avif",
      "image/webp",
      "original",
    ]);
  });

  it("another width or quality is another picture", async () => {
    const t = setup(avif());
    await t.get(photo);
    await t.get(photo.replace("w=384", "w=640"));
    await t.get(photo.replace("q=75", "q=90"));
    expect(t.resized()).toBe(3);
  });

  it("an error answer is never stored (a missing picture can appear later)", async () => {
    const t = setup(() => new Response('"url" parameter is not allowed', { status: 400 }));
    expect((await t.get(photo)).status).toBe(400);
    expect((await t.get(photo)).status).toBe(400);
    expect(t.cache.store.size).toBe(0);
    expect(t.resized()).toBe(2);
  });

  it("only GET is cached", async () => {
    const t = setup(avif());
    await t.get(photo, "image/avif", "HEAD");
    expect(t.cache.store.size).toBe(0);
  });

  it("the key keeps only url, w and q, so junk parameters cannot fill the cache", () => {
    const key = imageCacheKey(new URL(`https://goldgram.eg${photo}&x=1&y=2`), new Headers({ Accept: "image/webp" }));
    expect(key).toBe("https://goldgram.eg/_next/image?url=%2Fimages%2Fproducts%2Fbar-18.png&w=384&q=75&format=image%2Fwebp");
  });
});
