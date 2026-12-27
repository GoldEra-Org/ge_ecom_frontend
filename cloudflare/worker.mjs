// The Worker's entry (wrangler.jsonc "main"): OpenNext's own Worker, with Cloudflare's edge cache in
// front of /_next/image. Everything else goes straight through. See image-cache.mjs for why.
import openNext from "../.open-next/worker.js";
import { imageCacheKey } from "./image-cache.mjs";

// The Durable Objects OpenNext's Worker declares must be exported from the entry Wrangler is given.
export { BucketCachePurge, DOQueueHandler, DOShardedTagCache } from "../.open-next/worker.js";

export default {
  async fetch(request, env, ctx) {
    const key = request.method === "GET" ? imageCacheKey(request.url, request.headers.get("Accept")) : null;
    if (key === null) return openNext.fetch(request, env, ctx);

    const cache = caches.default;
    const hit = await cache.match(key);
    if (hit) {
      const response = new Response(hit.body, hit);
      response.headers.set("X-GG-Image-Cache", "HIT");
      return response;
    }

    const response = await openNext.fetch(request, env, ctx);
    // Only a finished picture is kept: never an error, never a redirect.
    if (response.status === 200 && (response.headers.get("Content-Type") ?? "").startsWith("image/")) {
      ctx.waitUntil(cache.put(key, response.clone()));
    }
    const answered = new Response(response.body, response);
    answered.headers.set("X-GG-Image-Cache", "MISS");
    return answered;
  },
};
