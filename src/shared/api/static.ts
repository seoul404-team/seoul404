type StaticData = {
  rules: { id: string; tags: string[]; min_stars: number }[];
  points: { id: string; lat: number; lng: number }[];
  phones: Record<string, string>;
};

declare const __STATIC_DATA__: StaticData | null;

// 정적 빌드에서만 고정된 공개 데이터를 주입한다.
export const staticData = __STATIC_DATA__;
