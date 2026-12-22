// 남산 하루 일정에 그려진 경유지 순서다. 다른 동네의 좌표로 사용하지 않는다.
export const namsanCoursePins = [
  [318, 42],
  [112, 46],
  [138, 74],
  [204, 104],
  [46, 86],
];

export const courses = {
  namsan: {
    name: "남산 하루 코스",
    ids: ["hanok", "tonkatsu", "cable", "tower", "piknic"],
    near: "jamdubong",
  },
  mangwon: { name: "망원동 반나절 코스", ids: ["market", "street", "river"], near: "riverside" },
  // 을지로4가역 인근의 세 장소를 게임 해금 순서로 보여준다.
  hidden: { name: "한 블록 옆 숨은 명소", ids: ["euljiro-32", "euljiro-31", "euljiro-30"] },
  rain: {
    name: "비 오는 날 가기 좋은 곳",
    ids: ["coex", "starfield"],
  },
};
