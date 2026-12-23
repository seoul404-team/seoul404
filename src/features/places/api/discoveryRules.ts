export type DiscoveryRule = { tags: string[]; min_stars: number };

export async function fetchDiscoveryRules() {
  const { getSupabase } = await import("../../../shared/api/supabase");
  const { data, error } = await getSupabase().client.rpc("seoul404_discovery_rules");
  if (error) throw error;
  if (!Array.isArray(data) || !data.length) throw new Error("Empty discovery rules");
  const rules = new Map<string, DiscoveryRule>();
  for (const row of data) {
    if (typeof row?.id !== "string" || !row.id || rules.has(row.id) ||
        !Array.isArray(row.tags) || !row.tags.length || !row.tags.every((tag: unknown) => typeof tag === "string") ||
        ![1, 2, 3].includes(row.min_stars)) throw new Error("Invalid discovery rule");
    rules.set(row.id, { tags: row.tags, min_stars: row.min_stars });
  }
  return rules;
}
