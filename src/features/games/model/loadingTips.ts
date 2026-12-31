import { loadingTips } from "../data/loadingTips";

const key = "seoul404:loading-tips:v1";
const indices = loadingTips.map((_, i) => i);
let fallback: number[] | undefined;

function history(): number[] {
  if (fallback) return fallback;
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (Array.isArray(saved) && saved.length <= indices.length && new Set(saved).size === saved.length &&
        saved.every(i => indices.includes(i))) return saved;
  } catch { /* 저장이 차단됐거나 손상된 경우 새 순서로 시작한다. */ }
  return [];
}

export function drawLoadingTip() {
  const shown = history();
  const last = loadingTips[shown[shown.length - 1]]?.pose;
  const used = shown.length === indices.length ? [] : shown;
  const remaining = indices.filter(i => !used.includes(i));
  const different = remaining.filter(i => loadingTips[i].pose !== last);
  // 한 자세가 절반을 넘으면 먼저 써야 마지막까지 같은 자세가 연달아 나오지 않는다.
  const majority = different.filter(i =>
    remaining.filter(j => loadingTips[j].pose === loadingTips[i].pose).length > remaining.length / 2,
  );
  const pool = majority.length ? majority : different.length ? different : remaining;
  const next = pool[Math.floor(Math.random() * pool.length)];
  const updated = [...used, next];
  try {
    localStorage.setItem(key, JSON.stringify(updated));
    fallback = undefined;
  } catch { fallback = updated; }
  return loadingTips[next];
}
