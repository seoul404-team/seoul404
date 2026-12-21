// V8 3455:49621. 물건 모양은 유지하고 실제 발견 여부로 색상과 실루엣을 고른다.
const pinVariants = {
  bench: ["bench", "bench-found"],
  ramen: ["ramen", "ramen-found"],
  telescope: ["telescope-unfound", "telescope"],
  drone: ["drone-unfound", "drone"],
} as const;

export function pinImage(icon: keyof typeof pinVariants, found: boolean) {
  return `/v8/discover/${pinVariants[icon][found ? 1 : 0]}.svg`;
}

// 2-12 시안 원본(430 × 932) 기준 핀의 중심점. 실제 위경도가 아닙니다.
const points: Record<string, [number, number]> = {
  tower: [215, 375],
  cable: [125, 215],
  hanok: [345, 230],
  park: [72, 290],
  library: [44, 345],
  "market-shinheung": [215, 480],
  tonkatsu: [168, 252],
  mokmyeok: [96, 252],
  burger: [290, 526],
  haebang: [362, 452],
  sikdang: [205, 588],
  noodles: [342, 512],
  comfortable: [66, 430],
  oit: [180, 530],
  space: [265, 590],
  piknic: [36, 236],
  typewriter: [264, 470],
  bakery: [385, 300],
  mooni: [236, 536],
  jinsoa: [82, 190],
  dasan: [300, 330],
  cliff: [140, 410],
  lp: [30, 190],
  huam: [40, 492],
  "huam-art": [95, 525],
  stair: [163, 468],
  books: [312, 470],
  ilmi: [115, 462],
  jamdubong: [178, 320],
  market: [181.5, 387],
  street: [105.5, 241],
  river: [91.5, 501],
  hotteok: [279, 315],
  riverside: [328, 418],
  night: [238, 522],
  // 전용 지도가 없는 시연용 동네는 망원동 시안의 핀 자리를 재사용합니다.
  coex: [105.5, 241],
  starfield: [181.5, 387],
  forest: [105.5, 241],
  yeonmu: [181.5, 387],
  popup: [279, 315],
  ikseon: [105.5, 241],
  nogari: [181.5, 387],
  stream: [279, 315],
  gwangjang: [91.5, 501],
};

export function mapPoint(id: string) {
  return points[id] ?? points.market;
}

export const clusters = [
  { name: "회현·명동", count: 6, x: 47, y: 231 },
  { name: "필동·장충", count: 2, x: 302, y: 243 },
  { name: "후암동", count: 3, x: 16, y: 484 },
  { name: "해방촌", count: 11, x: 217, y: 509 },
];

export const namsanFocus: Record<string, string> = {
  전체: "tower",
  먹거리: "tonkatsu",
  "카페/바": "piknic",
  볼거리: "tower",
  산책: "hanok",
  "숨은 명소": "jamdubong",
};
