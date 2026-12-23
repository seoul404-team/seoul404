import places from "../../src/features/places/data/places.snapshot.json" with { type: "json" };

// Custom function paths take precedence over the SPA fallback in public/_redirects.
export const config = { path: ["/media/versions", "/media/photos/:id/:tag"] };

const publicIds = new Set(places.filter((p) => p.unlock_game_code === null).map((p) => p.id));
const version = /^[a-f0-9]{32}(?:-[0-9]+)?$/;
const limit = 1000;

function tagOf(value) {
  if (typeof value !== "string") throw new Error("Missing ETag");
  const tag = value.replace(/^"([^"]+)"$/, "$1");
  if (!version.test(tag)) throw new Error("Invalid ETag");
  return tag;
}

function error(status) {
  return new Response(null, { status, headers: { "Cache-Control": "no-store" } });
}

async function guest(path, options = {}) {
  const origin = process.env.VITE_SUPABASE_URL?.trim().replace(/\/$/, "");
  const apikey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(origin) || !/^sb_publishable_[\w-]+$/.test(apikey))
    throw new Error("Missing guest configuration");
  return fetch(origin + path, {
    ...options, headers: { ...options.headers, apikey }, redirect: "error", signal: AbortSignal.timeout(8000),
  });
}

async function publicPlaces(id) {
  const filter = id ? "&id=eq." + id : "";
  const response = await guest("/rest/v1/places?select=id&unlock_game_code=is.null" + filter, {
    headers: { Prefer: "count=exact" },
  });
  if (response.status !== 200) throw new Error("Place lookup failed");
  const rows = await response.json();
  if (!Array.isArray(rows) || (!id && !rows.length)) throw new Error("Invalid places");
  const range = rows.length ? `0-${rows.length - 1}/${rows.length}` : "*/0";
  if (response.headers.get("content-range") !== range) throw new Error("Incomplete places");
  const ids = new Set(rows.map((row) => row.id));
  if (ids.size !== rows.length || rows.some((row) => typeof row.id !== "string" || !row.id))
    throw new Error("Invalid place ID");
  return ids;
}

async function storageVersions() {
  const response = await guest("/storage/v1/object/list/place-images", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prefix: "", limit, offset: 0, sortBy: { column: "name", order: "asc" } }),
  });
  if (response.status !== 200) throw new Error("Storage listing failed");
  const rows = await response.json();
  if (!Array.isArray(rows) || !rows.length || rows.length >= limit) throw new Error("Incomplete listing");
  const tags = new Map();
  for (const { name, metadata } of rows) {
    if (typeof name !== "string" || tags.has(name)) throw new Error("Invalid object name");
    if (!name.endsWith(".webp")) continue;
    if (metadata?.mimetype !== "image/webp") throw new Error("Invalid media type");
    tags.set(name, tagOf(metadata.eTag));
  }
  if (!places.some(({ id }) => tags.has(id + ".webp"))) throw new Error("No known photos");
  return tags;
}

async function versions() {
  const [open, tags] = await Promise.all([publicPlaces(), storageVersions()]);
  const manifest = Object.fromEntries(places.map(({ id }) => [
    id, publicIds.has(id) && !open.has(id) ? null : tags.get(id + ".webp") ?? null,
  ]));
  return Response.json(manifest, { headers: {
    "Cache-Control": "no-cache, must-revalidate",
    "Netlify-CDN-Cache-Control": "public, durable, s-maxage=15",
  } });
}

async function photo(id, tag) {
  if (!publicIds.has(id) || !version.test(tag) || !(await publicPlaces(id)).has(id)) return error(404);
  const source = await guest(`/storage/v1/object/place-images/${id}.webp?v=${tag}`);
  if (source.status === 404 || source.status === 403) return error(404);
  if (source.status !== 200 || !source.headers.get("content-type")?.startsWith("image/webp")) return error(502);
  if (tagOf(source.headers.get("etag")) !== tag) return error(404);
  const { default: sharp } = await import("sharp");
  const bytes = await sharp(new Uint8Array(await source.arrayBuffer())).autoOrient()
    .resize(720, 720, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 76, effort: 5 }).toBuffer();
  return new Response(bytes, { headers: {
    "Content-Type": "image/webp", ETag: `"${tag}"`,
    "Cache-Control": "public, max-age=86400, immutable",
    "Netlify-CDN-Cache-Control": "public, durable, s-maxage=86400",
  } });
}

export default async function handler(request) {
  if (request.method !== "GET") return error(405);
  const { pathname } = new URL(request.url);
  try {
    if (pathname === "/media/versions") return await versions();
    const match = /^\/media\/photos\/([a-z0-9-]+)\/([^/]+)$/.exec(pathname);
    return match ? await photo(match[1], match[2]) : error(404);
  } catch {
    return error(502);
  }
}
