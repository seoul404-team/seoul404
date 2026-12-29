const strokes: Record<string, string> = {
  metro: "M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18M7 15h4",
  kiosk: "M7 2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM9 6.5h6M9 10.5h6M12 16v6M7 22h10",
  cash: "M4.5 6h15A1.5 1.5 0 0 1 21 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5v-9A1.5 1.5 0 0 1 4.5 6ZM12 15a3 3 0 1 0 0-6 3 3 0 1 0 0 6M6.5 12h.01M17.5 12h.01",
  taxi: "M9.5 6V3h5v3M3 12l2.5-6h13l2.5 6v6H3ZM3 12h18M7 15h.01M17 15h.01M6 18v3M18 18v3",
  store: "M5.5 3h13L21 8.5H3ZM3 8.5a2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 0 4.5 0M4.5 10.5V21h15V10.5M9.5 21v-6h5v6",
  emergency: "M9 7V4h6v3M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM12 10.5v6M9 13.5h6",
  sim: "M7 2h7l5 5v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM10 11h4a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 14 18h-4a1.5 1.5 0 0 1-1.5-1.5v-4A1.5 1.5 0 0 1 10 11Z",
  tax: "M5 2h14v20l-2.33-2-2.33 2L12 20l-2.33 2-2.34-2L5 22ZM9 7h6M9 11h6M9 15h3",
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
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={strokes[id] ?? strokes[type ?? "생활"]} />
  </svg>;
}
