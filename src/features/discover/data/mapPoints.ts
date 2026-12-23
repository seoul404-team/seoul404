import { validCoordinates, type Coordinates } from "../model/streetMap";

export type MapPoints = ReadonlyMap<string, Coordinates>;

export async function fetchMapPoints(signal: AbortSignal): Promise<MapPoints> {
  const { getSupabase } = await import("../../../shared/api/supabase");
  const { data, error } = await getSupabase().client.rpc("seoul404_map_points").abortSignal(signal);
  if (error) throw error;
  if (!Array.isArray(data) || !data.length) throw new Error("Empty place map");

  const points = new Map<string, Coordinates>();
  for (const row of data) {
    if (typeof row?.id !== "string" || !row.id || !validCoordinates(row) || points.has(row.id))
      throw new Error("Invalid place map");
    points.set(row.id, { lat: row.lat, lng: row.lng });
  }
  return points;
}
