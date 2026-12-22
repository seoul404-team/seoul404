// 2-12 시안 원본(430 × 932) 기준 핀의 중심점. 실제 위경도가 아닙니다.
const points: Partial<Record<string, [number, number]>> = {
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
  riverside: [328, 418],
  night: [238, 522],
};

export function mapPoint(id: string) {
  return Object.hasOwn(points, id) ? points[id] : undefined;
}

export function hasMapPoint(id: string) {
  return !!mapPoint(id);
}
