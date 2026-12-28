// After `opennextjs-cloudflare build`: product pictures live on the backend (/images/* is proxied to
// API_URL/api/images/*), not in the static assets, so the image optimizer must fetch them from there.
// OpenNext fetches every relative source from env.ASSETS; this patch sends the backend's picture
// addresses to the backend instead: /images/* and the id addresses /api/products/<id>/images/<n>
// and /api/articles/<id>/images/<n> (the cart and checkout still use these; next.config.ts allows them).
// Without it those come back 404 from ASSETS and /_next/image answers "upstream response is invalid".
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";

const file = ".open-next/cloudflare/images.js";
const before = "imageResponse = await env.ASSETS.fetch(absoluteURL);";
const after =
  'imageResponse = parseResult.url.startsWith("/images/") ? await fetch(new URL("/api/images" + parseResult.url.slice("/images".length), env.API_URL)) : /^\\/api\\/(products|articles)\\/\\d+\\/images\\/\\d+$/.test(parseResult.url) ? await fetch(new URL(parseResult.url, env.API_URL)) : await env.ASSETS.fetch(absoluteURL);';
const source = readFileSync(file, "utf8");
const count = source.split(before).length - 1;
if (count === 0) throw new Error(`cf-patch-images: pattern not found in ${file} (OpenNext changed?)`);
// Cloudflare's AVIF/WebP encoder is much harsher than sharp (what Next uses on Vercel) at the same
// number: q=75 turned the gold product shots soft. Floor the output quality at 90.
const qBefore = "quality: parseResult.quality,";
const qAfter = "quality: Math.max(parseResult.quality, 90),";
const qCount = source.split(qBefore).length - 1;
if (qCount === 0) throw new Error(`cf-patch-images: quality pattern not found in ${file} (OpenNext changed?)`);
writeFileSync(file, source.replaceAll(before, after).replaceAll(qBefore, qAfter));
console.log(`cf-patch-images: patched ${count} source fetch(es) and ${qCount} quality setting(s) in ${file}`);

// Resized pictures are kept in Cloudflare's cache (scripts/cf-image-cache.mjs).
const worker = ".open-next/worker.js";
const callBefore = "return await handleImageRequest(url, request.headers, env);";
const callAfter = "return await cachedImageResponse(url, request, env, ctx, handleImageRequest);";
const workerSource = readFileSync(worker, "utf8");
if (workerSource.split(callBefore).length !== 2) throw new Error(`cf-patch-images: image call not found once in ${worker} (OpenNext changed?)`);
copyFileSync("scripts/cf-image-cache.mjs", ".open-next/cloudflare/image-cache.js");
writeFileSync(
  worker,
  'import { cachedImageResponse } from "./cloudflare/image-cache.js";\n' + workerSource.replace(callBefore, callAfter),
);
console.log(`cf-patch-images: /_next/image goes through Cloudflare's cache in ${worker}`);
