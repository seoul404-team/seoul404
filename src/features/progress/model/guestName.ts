const adjectives = [
  "치즈 먹는",
  "지도 보는",
  "창밖 보는",
  "느긋한",
  "햇볕 쬐는",
  "콧노래 부르는",
  "사진 찍는",
  "캐리어 끄는",
  "길을 잃은",
  "낮잠 자는",
  "커피 내리는",
  "라멘 먹는",
  "녹차 마시는",
  "빵 굽는",
  "우동 건지는",
  "귤 까먹는",
  "엽서 쓰는",
  "짐 싸는",
  "골목 걷는",
  "기차 타는",
  "노을 쫓는",
  "별 헤는",
  "구름 찍는",
  "산책하는",
  "멍때리는",
  "서핑하는",
  "계단 오르는",
  "호떡 뒤집는",
] as const;

const previousAnimals = [
  "고양이",
  "시바견",
  "수달",
  "펭귄",
  "알파카",
  "카피바라",
  "너구리",
  "다람쥐",
  "부엉이",
  "갈매기",
  "거북이",
  "곰돌이",
  "오리",
  "웰시코기",
  "여우",
  "토끼",
  "고슴도치",
  "래서판다",
  "하프물범",
  "미어캣",
  "쿼카",
  "햄스터",
  "고래",
  "돌고래",
  "판다",
] as const;

// 가장 긴 수식어를 붙여도 12자 안에 들어가는 25가지 이름.
const cats = [
  "고양이", "별고양이", "달고양이", "밤고양이", "봄고양이",
  "눈고양이", "꿈고양이", "빛고양이", "숲고양이", "꽃고양이",
  "솜고양이", "콩고양이", "꿀고양이", "귤고양이", "빵고양이",
  "집고양이", "산고양이", "길고양이", "꼬마고양이", "아기고양이",
  "우주고양이", "외계고양이", "서울고양이", "달빛고양이", "별빛고양이",
] as const;

export function guestName() {
  const index = Math.floor(Math.random() * adjectives.length * cats.length);
  const adjective = adjectives[Math.floor(index / cats.length)];
  const cat = cats[index % cats.length];
  const prefix = adjective === "콧노래 부르는" && cat.length === 5 ? "흥얼대는" : adjective;
  return prefix + " " + cat;
}

export function migrateGuestName(name: string) {
  const split = name.lastIndexOf(" ");
  const prefix = name.slice(0, split);
  const animal = name.slice(split + 1);
  return adjectives.some((a) => a === prefix) && previousAnimals.some((a) => a === animal)
    ? prefix + " 고양이"
    : name;
}
