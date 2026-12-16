export type Card = { id: string; kind: "place" | "item"; title: string };
export interface CardsApi {
  cards(signal: AbortSignal): Promise<Card[]>;
}
