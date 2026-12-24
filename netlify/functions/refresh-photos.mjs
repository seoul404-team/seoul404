import { purgeCache } from "@netlify/cache";
import { publish } from "../media/publish.mjs";
import { publishAlbums } from "../media/albums.mjs";
import { mediaStore } from "../media/store.mjs";

export const config = { schedule: "*/5 * * * *" };

export default async function refresh(_request, context) {
  if (!context.deploy.published || context.deploy.context !== "production") return;
  const store = mediaStore();
  const deadline = Date.now() + 16000;
  const updates = await Promise.allSettled([publish(store, deadline), publishAlbums(store, deadline)]);
  const tags = updates.flatMap(result => result.status === "fulfilled" ? result.value : []);
  if (tags.length) await purgeCache({ tags });
  console.log("Photo cache tags updated", tags.length);
  for (const result of updates) {
    if (result.status === "rejected") throw result.reason;
  }
}
