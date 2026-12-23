import { groupOf, groups, mediaStore, slices } from "../media/store.mjs";

export const config = { path: [
  "/media/versions", "/media/hero/:id", "/media/sheet/:id",
  "/media/photos/:id/:tag", "/media/pack/:key/:digest",
] };

function headers(key, immutable = false) {
  const ttl = immutable ? 86400 : key === "catalog" ? 60 : 300;
  return {
    "Cache-Control": immutable ? "public, max-age=86400, immutable" : "no-cache, must-revalidate",
    "Netlify-CDN-Cache-Control": "public, durable, s-maxage=" + ttl,
    "Netlify-Cache-Tag": "gallery-" + key,
    "X-Media-Region": process.env.AWS_REGION ?? "unknown",
  };
}

const error = (status) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function serve(request, store) {
  if (request.method !== "GET") return error(405);
  const { pathname } = new URL(request.url);
  if (pathname === "/media/versions") {
    const catalog = await store.get("catalog", { type: "json" });
    return catalog ? Response.json(catalog, { headers: headers("catalog") }) : error(503);
  }
  const match = /^\/media\/(hero|sheet|photos|pack)\/([a-z0-9-]+)(?:\/([a-f0-9]{24,32}(?:-\d+)?))?$/.exec(pathname);
  if (!match) return error(404);
  const [, kind, id, tag] = match;
  const key = kind === "pack" ? id : groupOf.get(id);
  if (!groups.has(key) || Boolean(tag) !== (kind === "photos" || kind === "pack")) return error(404);
  const group = await store.getWithMetadata(key, { type: "arrayBuffer" });
  if (!group) return error(503);
  if (kind === "pack") {
    if (group.metadata.digest !== tag) return error(404);
    const pack = key.startsWith("covers-")
      ? new Uint8Array(group.data, 0, group.metadata.bytes)
      : new Uint8Array(group.data, group.metadata.bytes);
    return new Response(pack, {
      headers: { ...headers(key, true), "Content-Type": "application/octet-stream" },
    });
  }
  const image = slices(group).get(id);
  if (!image || (tag && image.tag !== tag)) return error(404);
  return new Response(kind === "sheet" ? image.sheet : image.hero, { headers: {
    ...headers(key, Boolean(tag)), "X-Photo-Tag": image.tag, "Content-Type": "image/webp",
  } });
}

export default async function handler(request, context) {
  try {
    return await serve(request, mediaStore(context.deploy.context));
  } catch {
    return error(503);
  }
}
