import type { GameCode } from "../../games";

// 여행자 유형. 순서가 카드 번호(NO.01~16)이자 그림 파일 번호(/v8/recap/type-N.webp)다. 게임마다 하나씩이다.
// 네 칸짜리 글자 배열은 글꼴 도구가 네 언어 번역으로 읽으므로 이름을 붙여 적는다.
const list: { code: GameCode; name: string; label: string; unit: string }[] = [
  { code: "1-1", name: "비둘기 골목대장", label: "밟은 비둘기", unit: "마리" },
  { code: "1-2", name: "돈까스 암흑요리사", label: "태운 돈까스", unit: "장" },
  { code: "1-3", name: "핸들이 고장난 케이블카 기사", label: "부딪힌 횟수", unit: "번" },
  { code: "5-1", name: "해방촌 축지법사", label: "점프한 횟수", unit: "번" },
  { code: "2-1", name: "시장 골목 호떡 도둑", label: "뒤집은 카드", unit: "장" },
  { code: "2-2", name: "한입만 라면 귀신", label: "끓인 라면", unit: "그릇" },
  { code: "2-3", name: "한강 하늘 야간 비행단장", label: "띄운 드론", unit: "대" },
  { code: "3-1", name: "길 건너기 만년초보", label: "치인 횟수", unit: "번" },
  { code: "3-2", name: "한 권도 안 읽은 책 쌓기 장인", label: "쌓은 책", unit: "권" },
  { code: "4-1", name: "따릉이로 서울 일주", label: "달린 거리", unit: "m" },
  { code: "4-2", name: "서울 예절 N수생", label: "틀린 문제", unit: "개" },
  { code: "4-3", name: "성수동 새치기 사냥꾼", label: "막아낸 새치기", unit: "번" },
  { code: "5-2", name: "달고나 조각가", label: "깨뜨린 달고나", unit: "개" },
  { code: "5-4", name: "청계천 큰손", label: "빠뜨린 동전", unit: "개" },
  { code: "5-3", name: "을지로 야장 싹쓸이 마스터", label: "먹은 안주", unit: "개" },
  { code: "3-3", name: "매일 밤 강제 뚜벅이", label: "놓친 막차", unit: "번" },
];

export const travelerTypes = list.map((type, i) => ({
  ...type, no: i + 1,
  // 둘씩 짝을 지어 서로 잘 맞는 여행자로 소개한다.
  friend: list[i ^ 1].name,
}));
