const strokes: Record<string, string> = {
  restroom: "M6 6a2 2 0 1 0 0-4 2 2 0 1 0 0 4M3 15V9h6v6M6 10v12M18 6a2 2 0 1 0 0-4 2 2 0 1 0 0 4M18 22v-5m-4 0 3-8h2l3 8Z",
  topup: "M3 5h18v14H3ZM3 10h18M7 15h4",
  lost: "M15 20H4V6h15v4M9 6V3h5v3M18 18a3 3 0 1 0 0-6 3 3 0 1 0 0 6Zm2-1 3 4",
  pharmacy: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z",
  교통: "M5 3h14v14H5ZM5 11h14M9 14h.1m6 0h.1M8 17l-3 4m11-4 3 4",
  식당: "M4 3v6q0 3 4 3t4-3V3M8 3v18M19 21V3q-4 3-4 10h4",
  "쇼핑·결제": "M4 8h16l1 13H3ZM8 10V6a4 4 0 0 1 8 0v4",
  생활: "M2 11 12 3l10 8M5 9v12h5v-7h4v7h5V9",
  긴급: "M12 2 2 6v5q0 7 10 11 10-4 10-11V6ZM12 7v5m0 4v.1",
};

export function GuideIcon({ id, type }: { id: string; type?: string }) {
  return <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={strokes[id] ?? strokes[type ?? "생활"]} />
  </svg>;
}
