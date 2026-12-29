// 그림의 한 조각을 정해진 시간표대로 갈아 끼운다. 단위는 131 × 233 그림의 도트와 밀리초다.
type Motion = {
  panel: number;
  at: readonly [x: number, y: number, width: number, height: number];
  // 조각 그림(comic-번호-motion)에서 각 장면이 시작하는 x
  frames: readonly number[];
  // [장면, 시간]. 0은 원래 그림, 1부터 frames의 순서다.
  timeline: readonly (readonly [frame: number, ms: number])[];
};
type Crumbs = { panel: number; left: number; right: number; from: number; to: number; colors: readonly string[] };
export type ComicArt = { panels: number; alt: string; motions: readonly Motion[]; crumbs?: Crumbs };

// 그림 아래 안내와 자동 넘김 버튼. 한국어, 영어, 일본어, 중국어 순서
export const comicCopy = {
  next: ["화면을 누르면 넘어가요", "Tap to continue", "画面をタップして次へ", "点击屏幕继续"],
  map: ["화면을 누르면 맵으로 가요", "Tap to go to the map", "画面をタップしてマップへ", "点击屏幕前往地图"],
  back: ["화면을 누르면 맵으로 돌아가요", "Tap to return to the map", "画面をタップしてマップに戻る", "点击屏幕返回地图"],
  ending: ["화면을 누르면 엔딩으로 가요", "Tap to see the ending", "画面をタップしてエンディングへ", "点击屏幕观看结局"],
  auto: ["자동", "Auto", "自動", "自动"],
} as const;

// 동네의 게임을 모두 깨면 나오는 컷씬. 순서는 챕터와 같다.
export const comics: readonly ComicArt[] = [
  {
    // 남산
    panels: 4,
    alt: "돈까스를 먹고 남산 계단과 케이블카를 지나 땅에 내려온 포포",
    motions: [
      { panel: 0, at: [26, 23, 13, 14], frames: [0], timeline: [[0, 420], [1, 420]] },
      { panel: 0, at: [5, 13, 23, 20], frames: [14], timeline: [[1, 420], [0, 420]] },
      { panel: 1, at: [97, 97, 8, 12], frames: [38], timeline: [[0, 260], [1, 260]] },
      { panel: 2, at: [20, 129, 16, 21], frames: [47], timeline: [[0, 2300], [1, 140], [0, 500], [1, 120]] },
      { panel: 3, at: [40, 164, 86, 63], frames: [64, 151], timeline: [[0, 240], [2, 240], [1, 240], [2, 240]] },
    ],
    crumbs: { panel: 0, left: 10, right: 21, from: 27, to: 50, colors: ["#b8661a", "#8a4a12", "#d98a2b"] },
  },
  {
    // 망원동
    panels: 4,
    alt: "드론쇼를 보고 드론에서 데이터를 모으는 포포",
    motions: [
      { panel: 0, at: [7, 5, 119, 45], frames: [0, 120], timeline: [[0, 380], [1, 220], [0, 380], [2, 380]] },
      { panel: 0, at: [26, 32, 14, 17], frames: [240], timeline: [[0, 2100], [1, 140], [0, 400], [1, 120]] },
      { panel: 1, at: [51, 80, 14, 10], frames: [255], timeline: [[0, 350], [1, 350]] },
      { panel: 1, at: [105, 72, 16, 10], frames: [270, 287], timeline: [[1, 330], [2, 330], [0, 500]] },
      { panel: 2, at: [61, 133, 30, 24], frames: [304, 335, 366, 397], timeline: [[1, 60], [2, 60], [3, 60], [4, 60], [1, 60], [2, 60], [0, 520]] },
      { panel: 2, at: [75, 149, 29, 17], frames: [428], timeline: [[0, 450], [1, 450]] },
      { panel: 3, at: [70, 188, 13, 16], frames: [458, 472], timeline: [[1, 300], [0, 150], [2, 300], [0, 150]] },
      { panel: 3, at: [87, 198, 35, 23], frames: [486], timeline: [[0, 2600], [1, 140]] },
      { panel: 3, at: [20, 192, 32, 16], frames: [522], timeline: [[0, 500], [1, 500]] },
    ],
  },
  {
    // 강남
    panels: 4,
    alt: "자동차 경적에 놀랐다가 별마당 도서관에서 책을 읽는 포포",
    motions: [
      { panel: 0, at: [4, 3, 84, 61], frames: [0], timeline: [[0, 260], [1, 260]] },
      { panel: 0, at: [69, 42, 14, 13], frames: [85], timeline: [[0, 260], [1, 260]] },
      { panel: 1, at: [61, 58, 40, 38], frames: [100, 141, 182, 223], timeline: [[1, 60], [2, 60], [3, 60], [4, 60], [1, 60], [2, 60], [0, 700]] },
      { panel: 2, at: [39, 117, 47, 18], frames: [264], timeline: [[0, 900], [1, 160], [0, 160], [1, 160]] },
      { panel: 3, at: [72, 184, 40, 19], frames: [312], timeline: [[0, 2400], [1, 140], [0, 300], [1, 120]] },
    ],
  },
  {
    // 성수
    panels: 4,
    alt: "숲에서 흰냥이를 만나 친구가 된 포포",
    motions: [
      { panel: 0, at: [18, 9, 12, 12], frames: [0], timeline: [[0, 400], [1, 400]] },
      { panel: 0, at: [18, 25, 28, 17], frames: [13], timeline: [[0, 2300], [1, 140], [0, 350], [1, 120]] },
      { panel: 1, at: [87, 67, 28, 17], frames: [42], timeline: [[0, 2600], [1, 150]] },
      { panel: 2, at: [30, 117, 19, 18], frames: [71], timeline: [[0, 300], [1, 300]] },
      { panel: 3, at: [82, 175, 27, 27], frames: [91, 119, 147], timeline: [[2, 300], [3, 300], [1, 150], [2, 300], [3, 300], [0, 150]] },
      { panel: 3, at: [34, 196, 16, 19], frames: [175], timeline: [[0, 2900], [1, 150]] },
      { panel: 3, at: [63, 201, 14, 11], frames: [192], timeline: [[0, 420], [1, 420]] },
      { panel: 3, at: [46, 194, 13, 17], frames: [207], timeline: [[0, 350], [1, 350]] },
    ],
  },
  {
    // 을지로
    panels: 3,
    alt: "달고나와 청계천을 즐기고 흰냥이와 풀밭에서 쉬는 포포",
    motions: [
      { panel: 0, at: [19, 18, 36, 24], frames: [0], timeline: [[0, 2300], [1, 140], [0, 350], [1, 120]] },
      { panel: 1, at: [64, 56, 59, 53], frames: [37], timeline: [[0, 300], [1, 300]] },
      { panel: 1, at: [65, 78, 14, 21], frames: [97, 112, 127, 142], timeline: [[0, 260], [1, 130], [2, 130], [3, 130], [4, 320]] },
      { panel: 2, at: [4, 134, 123, 93], frames: [157, 281], timeline: [[1, 350], [0, 200], [2, 350], [0, 200]] },
      { panel: 2, at: [53, 154, 31, 29], frames: [405, 437, 469, 501], timeline: [[0, 380], [1, 380], [2, 380], [3, 380], [4, 380]] },
      { panel: 2, at: [86, 176, 10, 13], frames: [533], timeline: [[0, 420], [1, 420]] },
    ],
  },
];
