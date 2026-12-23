import { rewardSprites } from "../../games";

const { bike, market, sweets, food, ramen } = rewardSprites;

// 아이템 전용 도형이 없는 경우 게임 스프라이트의 해당 영역을 사용합니다.
export type Tile = [
  image: string,
  width: number,
  height: number,
  col: number,
  row: number,
  w: number,
  h: number,
];

export const tiles: Record<string, Tile> = {
  "한강 라면": [ramen, 785, 58, 0, 0, 99, 58],
  따릉이: [bike, 621, 58, 489, 0, 59, 58],
  쇼핑백: [market, 849, 92, 568, 0, 25, 39],
  달고나: [sweets, 176, 120, 135, 1, 20, 26],
  포장마차: [food, 88, 120, 0, 4, 46, 37],
  "소원 동전": [bike, 621, 58, 550, 1, 15, 15],
  신호등: ["/v8/room/directions/signal.webp", 192, 24, 0, 0, 24, 24],
  도마: ["/v8/room/directions/board.webp", 192, 24, 0, 0, 24, 24],
  교통카드: ["/v8/room/directions/card.webp", 192, 24, 0, 0, 24, 24],
  벤치: [bike, 621, 58, 278, 0, 39, 26],
};

export const icons: Record<string, string> = {
  갓: "gat.svg",
  노리개: "nori.svg",
  선글라스: "glasses.svg",
  한복: "hanbok-earned.svg",
  자물쇠: "padlock.svg",
  "돈까스 접시": "cutlet.svg",
  케이블카: "cable.webp",
  "계단 블록": "../travel/stair.webp",
  "호떡 쿠션": "hotteok.svg",
  드론: "drone.svg",
  책장: "../travel/books.webp",
  망원경: "telescope.svg",
};

export const tints: Record<string, string> = {
  하늘색: "#75b7e6",
  보라색: "#c4a0e5",
  "연두 바닥": "#d4fc4f",
  "분홍 바닥": "#ff94c4",
  은색: "#bdbdbd",
  "은색 바닥": "#a4a4a4",
};
