// 버튼 모서리에 걸치는 도트 딱지. 탐사 맵의 도감 책과 같은 보라색이다. 도트 한 칸은 2px이다.
const word = [
  "#..#.###.#...#.#",
  "##.#.#...#...#.#",
  "#.##.##..#.#.#.#",
  "#..#.#...##.##..",
  "#..#.###.#...#.#",
];
const dots = word.flatMap((row, y) => [...row].map((dot, x) => dot === "#" ? `M${x + 3} ${y + 3}h1v1h-1z` : "")).join("");

export function NewBadge({ className }: { className?: string }) {
  return (
    <svg className={className} width="44" height="22" viewBox="0 0 22 11" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M1 0h20v1h1v9h-1v1h-20v-1h-1v-9h1z" fill="#14152f" />
      <path d="M2 1h18v1h1v7h-1v1h-18v-1h-1v-7h1z" fill="#893fff" />
      <path d="M1 8h20v1h-1v1h-18v-1h-1z" fill="#6a2bd6" />
      <path d={dots} fill="#fff" />
    </svg>
  );
}
