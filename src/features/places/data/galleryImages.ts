import { getSupabase } from "../../../shared/api/supabase";

export type GalleryImage = { path: string; url: string };
const cached = new Map<string, { until: number; images: GalleryImage[] }>();
const pending = new Map<string, Promise<GalleryImage[]>>();

async function readImages(id: string) {
  const { client } = getSupabase();
  const { data } = await client.from("place_images").select("object_path,sort_order")
    .eq("place_id", id).gt("sort_order", 0).order("sort_order").throwOnError();
  const paths = data.map(row => row.object_path as string);
  let images: GalleryImage[] = [];
  if (paths.length) {
    const { data: signed, error } = await client.storage.from("place-images").createSignedUrls(paths, 3600);
    if (error) throw error;
    const urls = new Map(signed.map(row => [row.path, row.signedUrl]));
    images = paths.flatMap(path => {
      const url = urls.get(path);
      return url ? [{ path, url }] : [];
    });
  }
  if (images.length === paths.length) cached.set(id, { until: Date.now() + 300000, images });
  return images;
}

export function galleryImages(id: string, renew = false) {
  if (renew) cached.delete(id);
  const entry = cached.get(id);
  if (entry && entry.until > Date.now()) return Promise.resolve(entry.images);
  const loading = pending.get(id);
  if (loading) return loading;
  const request = readImages(id).finally(() => pending.delete(id));
  pending.set(id, request);
  return request;
}
