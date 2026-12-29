import type { State } from "./types";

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

type LocalName = readonly [ko: string, en: string, ja: string, zh: string];

const memes: LocalName[] = [
  ["무념무냥", "No Thoughts Cat", "虚無ねこ", "放空小猫"],
  ["눕기 장인", "CEO of Naps", "おふとん警備員", "躺平小猫"],
  ["월급루팡냥", "AFK on Payroll", "サボりのプロ", "摸鱼小猫"],
  ["카페인 수혈냥", "Powered by Coffee", "カフェインで生きる猫", "咖啡续命喵"],
  ["완벽하냥", "Purrfect", "完璧だにゃん", "完美喵"],
  ["지금 당장 해달라냥", "Right Meow", "今すぐだにゃ", "现在就要喵"],
  ["내가 주인공이냥", "Main Character Cat", "主人公はボクにゃ", "主角喵"],
  ["길치 만렙", "GPS Is Lying", "方向音痴ガチ勢", "路痴天花板"],
  ["간식에 진심인 냥", "Snack Goblin", "おやつガチ勢", "干饭喵"],
];

const lore: LocalName[] = [
  ["와이파이 잃은 포포", "Popo Offline", "圏外のポポ", "断网波波"],
  ["서울에 불시착한 고양이", "Crash-Landed in Seoul", "ソウルに不時着した猫", "迫降首尔的猫"],
  ["데이터 먹는 외계냥", "Data Muncher", "データもぐもぐ猫", "吃数据的喵星人"],
  ["지구인인 척하는 냥", "Totally Human", "人間のふりをする猫", "假装地球人的喵星人"],
];

export function guestName() {
  // 기존 조합 60%, 언어별 밈 30%, 서울404 세계관 10%
  const roll = Math.random();
  if (roll >= 0.9) return lore[Math.floor((roll - 0.9) * 10 * lore.length)][0];
  if (roll >= 0.6) return memes[Math.floor((roll - 0.6) / 0.3 * memes.length)][0];
  const index = Math.floor(roll / 0.6 * adjectives.length * cats.length);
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

type Translation = [en: string, ja: string, zh: string];
const adjectivesByLanguage: Record<(typeof adjectives)[number], Translation> = {
  "치즈 먹는": ["Cheese-loving","チーズを食べる","爱吃奶酪的"],
  "지도 보는": ["Map-reading","地図を見る","看地图的"],
  "창밖 보는": ["Window-gazing","窓の外を見る","望着窗外的"],
  "느긋한": ["Chill","のんびりした","悠闲的"],
  "햇볕 쬐는": ["Sunbathing","日向ぼっこする","晒太阳的"],
  "콧노래 부르는": ["Humming","鼻歌を歌う","哼歌的"],
  "사진 찍는": ["Photo-loving","写真を撮る","拍照的"],
  "캐리어 끄는": ["Jet-setting","スーツケースを引く","拉着行李箱的"],
  "길을 잃은": ["Lost","迷子の","迷路的"],
  "낮잠 자는": ["Napping","昼寝する","午睡的"],
  "커피 내리는": ["Coffee-brewing","コーヒーを淹れる","煮咖啡的"],
  "라멘 먹는": ["Ramen-loving","ラーメンを食べる","吃拉面的"],
  "녹차 마시는": ["Tea-sipping","緑茶を飲む","喝绿茶的"],
  "빵 굽는": ["Baking","パンを焼く","烤面包的"],
  "우동 건지는": ["Udon-loving","うどんをすくう","捞乌冬面的"],
  "귤 까먹는": ["Tangerine-loving","みかんをむく","剥橘子的"],
  "엽서 쓰는": ["Postcard-writing","絵はがきを書く","写明信片的"],
  "짐 싸는": ["Bag-packing","荷造りする","收拾行李的"],
  "골목 걷는": ["Alley-roaming","路地を歩く","逛小巷的"],
  "기차 타는": ["Train-riding","電車に乗る","坐火车的"],
  "노을 쫓는": ["Sunset-chasing","夕日を追う","追夕阳的"],
  "별 헤는": ["Star-counting","星を数える","数星星的"],
  "구름 찍는": ["Cloud-chasing","雲を撮る","拍云朵的"],
  "산책하는": ["Strolling","散歩する","散步的"],
  "멍때리는": ["Daydreaming","ぼんやりした","发呆的"],
  "서핑하는": ["Surfing","波に乗る","冲浪的"],
  "계단 오르는": ["Stair-climbing","階段を上る","爬楼梯的"],
  "호떡 뒤집는": ["Hotteok-flipping","ホットクを焼く","翻烤糖饼的"],
};

const catsByLanguage: Record<(typeof cats)[number], Translation> = {
  "고양이": ["Cat","猫","猫"],
  "별고양이": ["Star Cat","星猫","星星猫"],
  "달고양이": ["Moon Cat","月猫","月亮猫"],
  "밤고양이": ["Night Cat","夜猫","夜猫"],
  "봄고양이": ["Spring Cat","春猫","春日猫"],
  "눈고양이": ["Snow Cat","雪猫","雪猫"],
  "꿈고양이": ["Dream Cat","夢猫","梦境猫"],
  "빛고양이": ["Light Cat","光猫","光之猫"],
  "숲고양이": ["Forest Cat","森猫","森林猫"],
  "꽃고양이": ["Flower Cat","花猫","花朵猫"],
  "솜고양이": ["Cotton Cat","わた猫","棉花猫"],
  "콩고양이": ["Bean Cat","豆猫","豆豆猫"],
  "꿀고양이": ["Honey Cat","はちみつ猫","蜂蜜猫"],
  "귤고양이": ["Citrus Cat","みかん猫","橘子猫"],
  "빵고양이": ["Bread Cat","パン猫","面包猫"],
  "집고양이": ["House Cat","家猫","家猫"],
  "산고양이": ["Mountain Cat","山猫","山猫"],
  "길고양이": ["Street Cat","野良猫","流浪猫"],
  "꼬마고양이": ["Little Cat","ちび猫","小猫"],
  "아기고양이": ["Kitten","子猫","小奶猫"],
  "우주고양이": ["Space Cat","宇宙猫","太空猫"],
  "외계고양이": ["Alien Cat","宇宙人猫","外星猫"],
  "서울고양이": ["Seoul Cat","ソウル猫","首尔猫"],
  "달빛고양이": ["Moonlit Cat","月光猫","月光猫"],
  "별빛고양이": ["Starlit Cat","星明かりの猫","星光猫"],
};

// 저장된 원래 조합을 유지하고 자동 닉네임만 표시 언어에 맞춘다.
export function displayNickname({ nickname, nicknameEdited, language }: Pick<State, "nickname" | "nicknameEdited" | "language">) {
  const index = language === "English" ? 0 : language === "日本語" ? 1 : language === "中文" ? 2 : undefined;
  if (nicknameEdited || index === undefined) return nickname;
  const special = memes.find(([ko]) => ko === nickname) ?? lore.find(([ko]) => ko === nickname);
  if (special) return special[index + 1];
  const split = nickname.lastIndexOf(" ");
  const prefix = nickname.slice(0, split);
  const adjective = adjectives.find(value => value === (prefix === "흥얼대는" ? "콧노래 부르는" : prefix));
  const cat = cats.find(value => value === nickname.slice(split + 1));
  if (!adjective || !cat) return nickname;
  return adjectivesByLanguage[adjective][index] + (index === 0 ? " " : "") + catsByLanguage[cat][index];
}
