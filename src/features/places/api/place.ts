type Locked = { kind: "locked"; id: string; hint: string; gameId: string };
type Visible = {
  kind: "public" | "unlocked";
  id: string;
  name: string;
  description: string;
};
export type Place = Locked | Visible;
export interface PlaceApi {
  getPlace(id: string, signal: AbortSignal): Promise<Place | null>;
}
