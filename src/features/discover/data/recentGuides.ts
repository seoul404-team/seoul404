import { storageKey } from "../../progress";
import { guides } from "./guides";

// 마지막에 본 가이드부터 이 기기에만 남긴다.
const key = storageKey + ":recent-guides";
const limit = 3;

export function recentGuides() {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(ids) ? ids.flatMap(id => guides.find(g => g.id === id) ?? []).slice(0, limit) : [];
  } catch { return []; }
}

export function rememberGuide(id: string) {
  try {
    localStorage.setItem(key, JSON.stringify([id, ...recentGuides().map(g => g.id).filter(seen => seen !== id)].slice(0, limit)));
  } catch { /* 저장소가 막힌 기기에서는 추천 키워드만 보여 준다. */ }
}
