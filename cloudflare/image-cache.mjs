// The edge cache of /_next/image (PRF-01). OpenNext's image handler caches nothing: every view of a
// picture fetches the original from the backend and re-encodes it, 0.5 to 3 s a time, which is most of
// a product page's LCP. cloudflare/worker.mjs keeps each result in Cloudflare's cache; this file is the
// pure part, the cache key, so it can be tested without a Worker.

/** The formats images.formats offers, in the order OpenNext prefers them (next.config.ts). */
export const IMAGE_FORMATS = ["image/avif", "image/webp"];

/** The format OpenNext will answer in: the first of the formats the browser's Accept names, else none. */
export function imageVariant(accept) {
  const header = accept ?? "";
  return IMAGE_FORMATS.find((format) => header.includes(format)) ?? "original";
}

/**
 * The cache key of a /_next/image request: its own address plus the format it will get, since the
 * answer differs by Accept (the response says `Vary: Accept`). null for any other request.
 */
export function imageCacheKey(requestUrl, accept) {
  const url = new URL(requestUrl);
  if (url.pathname !== "/_next/image") return null;
  url.searchParams.set("__format", imageVariant(accept));
  return url.toString();
}
