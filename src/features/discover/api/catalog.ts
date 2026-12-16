export type Summary = { id: string; title: string };
export type Spot = Summary & { category: string };
export type Area = Summary & { places: Spot[] };
export type Guide = Summary & { body: string };
export type Catalog = {
  districts: Area[];
  courses: Area[];
  places: Spot[];
  guides: Guide[];
};
export interface CatalogApi {
  // 잠긴 장소의 title은 공개용 힌트만 포함해야 합니다.
  catalog(signal: AbortSignal): Promise<Catalog>;
}
