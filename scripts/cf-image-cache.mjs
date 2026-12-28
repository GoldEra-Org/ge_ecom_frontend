// /_next/image on Cloudflare Workers: keep every resized picture in Cloudflare's cache (LCP).
// The storefront Worker runs before Cloudflare's cache, so a Cache Rule never applies to /_next/image:
// without this, every new visitor waits for the picture to be fetched and resized again (~0.5 s).
// scripts/cf-patch-images.mjs copies this file next to the built worker and routes /_next/image through it.

// Same order as images.formats in next.config.ts: the format OpenNext picks from the Accept header.
const FORMATS = ["image/avif", "image/webp"];
// A picture that does not say how long it stays the same (the logo, public files) is kept 4 hours,
// Next's own minimumCacheTTL on Vercel. Product and article photos say immutable and keep their year.
const DEFAULT_CACHE_CONTROL = "public, max-age=14400";

/** One cache entry per picture, width, quality and output format (the cache does not honour Vary: Accept). */
export function imageCacheKey(url, headers) {
  const accept = headers.get("Accept") ?? "";
  const format = FORMATS.find((f) => accept.includes(f)) ?? "original";
  const params = new URLSearchParams();
  for (const name of ["url", "w", "q"]) for (const value of url.searchParams.getAll(name)) params.append(name, value);
  params.set("format", format);
  return `${url.origin}${url.pathname}?${params}`;
}

/**
 * Serves /_next/image from the cache, or resizes it with `handler` (OpenNext's handleImageRequest),
 * stores a good answer in the background and returns it.
 */
export async function cachedImageResponse(url, request, env, ctx, handler, cache = caches.default) {
  if (request.method !== "GET") return handler(url, request.headers, env);
  const key = new Request(imageCacheKey(url, request.headers));
  const hit = await cache.match(key);
  if (hit) return hit;
  const response = await handler(url, request.headers, env);
  if (response.status !== 200) return response;
  if (!response.headers.has("Cache-Control")) response.headers.set("Cache-Control", DEFAULT_CACHE_CONTROL);
  ctx.waitUntil(cache.put(key, response.clone()));
  return response;
}
