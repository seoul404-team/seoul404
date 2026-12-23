import { purgeCache } from "@netlify/cache";
import { publish } from "../media/publish.mjs";
import { mediaStore } from "../media/store.mjs";

export const config = { schedule: "*/5 * * * *" };

export default async function refresh(_request, context) {
  if (!context.deploy.published || context.deploy.context !== "production") return;
  const tags = await publish(mediaStore("production"), Date.now() + 16000);
  if (tags.length) await purgeCache({ tags });
  console.log("Photo groups updated", Math.max(0, tags.length - 1));
}
