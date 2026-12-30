import type { GameCode } from "../../games";
import type { Labels } from "../../../shared/i18n/catalog";

// 여행자 유형. 순서가 카드 번호(NO.01~16)이자 그림 파일 번호(/v8/recap/type-N.webp)다. 게임마다 하나씩이다.
// 글자는 한국어, 영어, 일본어, 중국어 순서다. 영어는 단위를 붙이지 않고 거리만 m으로 적는다.
const list: { code: GameCode; name: Labels; label: Labels; unit: Labels }[] = [
  {
    code: "1-1",
    name: ["비둘기 골목대장", "Pigeon Gang Boss", "ハトのガキ大将", "鸽子帮老大"],
    label: ["밟은 비둘기", "Pigeons stomped", "踏んだハト", "踩到的鸽子"],
    unit: ["마리", "", "羽", "只"],
  },
  {
    code: "1-2",
    name: ["돈까스 암흑요리사", "Cutlet Chef of Darkness", "とんかつ暗黒料理人", "炸猪排黑暗料理王"],
    label: ["태운 돈까스", "Cutlets burned", "焦がしたとんかつ", "炸糊的猪排"],
    unit: ["장", "", "枚", "块"],
  },
  {
    code: "1-3",
    name: ["핸들이 고장난 케이블카 기사", "Runaway Cable Car Driver", "暴走ロープウェイ運転手", "方向盘失灵的缆车司机"],
    label: ["부딪힌 횟수", "Crashes", "ぶつかった回数", "碰撞次数"],
    unit: ["번", "", "回", "次"],
  },
  {
    code: "5-1",
    name: ["해방촌 축지법사", "Haebangchon Teleporter", "解放村の縮地の達人", "解放村缩地大师"],
    label: ["점프한 횟수", "Jumps", "ジャンプした回数", "跳跃次数"],
    unit: ["번", "", "回", "次"],
  },
  {
    code: "2-1",
    name: ["시장 골목 호떡 도둑", "Market Hotteok Thief", "市場のホットク泥棒", "市场糖饼大盗"],
    label: ["뒤집은 카드", "Cards flipped", "めくったカード", "翻开的牌"],
    unit: ["장", "", "枚", "张"],
  },
  {
    code: "2-2",
    name: ["한입만 라면 귀신", "Just-One-Bite Ramen Ghost", "ひと口だけラーメンおばけ", "只吃一口的拉面鬼"],
    label: ["끓인 라면", "Ramen cooked", "作ったラーメン", "煮好的拉面"],
    unit: ["그릇", "", "杯", "碗"],
  },
  {
    code: "2-3",
    name: ["한강 하늘 야간 비행단장", "Han River Night Flight Captain", "漢江の夜間飛行隊長", "汉江夜间飞行队长"],
    label: ["띄운 드론", "Drones flown", "飛ばしたドローン", "放飞的无人机"],
    unit: ["대", "", "機", "架"],
  },
  {
    code: "3-1",
    name: ["길 건너기 만년초보", "Eternal Crosswalk Rookie", "道を渡る万年初心者", "过马路万年新手"],
    label: ["치인 횟수", "Times hit", "ひかれた回数", "被撞次数"],
    unit: ["번", "", "回", "次"],
  },
  {
    code: "3-2",
    name: ["한 권도 안 읽은 책 쌓기 장인", "Master Stacker of Unread Books", "一冊も読まない積読の達人", "一本没读的叠书大师"],
    label: ["쌓은 책", "Books stacked", "積んだ本", "叠起的书"],
    unit: ["권", "", "冊", "本"],
  },
  {
    code: "4-1",
    name: ["따릉이로 서울 일주", "Round-Seoul Bike Rider", "ソウル一周サイクリスト", "首尔单车环游家"],
    label: ["달린 거리", "Distance", "走った距離", "骑行距离"],
    unit: ["m", "m", "m", "m"],
  },
  {
    code: "4-2",
    name: ["서울 예절 N수생", "Seoul Manners Test Repeater", "ソウルマナー浪人生", "首尔礼仪复读生"],
    label: ["틀린 문제", "Wrong answers", "間違えた問題", "答错的题"],
    unit: ["개", "", "問", "道"],
  },
  {
    code: "4-3",
    name: ["성수동 새치기 사냥꾼", "Seongsu Line-Cutter Hunter", "聖水の割り込みハンター", "圣水插队猎人"],
    label: ["막아낸 새치기", "Cutters stopped", "防いだ割り込み", "拦下的插队"],
    unit: ["번", "", "回", "次"],
  },
  {
    code: "5-2",
    name: ["달고나 조각가", "Dalgona Sculptor", "ダルゴナ彫刻家", "椪糖雕刻家"],
    label: ["깨뜨린 달고나", "Dalgona broken", "割ったダルゴナ", "弄碎的椪糖"],
    unit: ["개", "", "枚", "块"],
  },
  {
    code: "5-4",
    name: ["청계천 큰손", "Cheonggyecheon Big Spender", "清渓川の大富豪", "清溪川大富豪"],
    label: ["빠뜨린 동전", "Coins dropped", "落としたコイン", "掉落的硬币"],
    unit: ["개", "", "枚", "枚"],
  },
  {
    code: "5-3",
    name: ["을지로 야장 싹쓸이 마스터", "Euljiro Night Feast Sweeper", "乙支路屋台の完食マスター", "乙支路夜市扫光大师"],
    label: ["먹은 안주", "Snacks eaten", "食べたおつまみ", "吃掉的下酒菜"],
    unit: ["개", "", "品", "份"],
  },
  {
    code: "3-3",
    name: ["매일 밤 강제 뚜벅이", "Nightly Forced Walker", "毎晩強制ウォーカー", "每晚被迫步行侠"],
    label: ["놓친 막차", "Last trains missed", "逃した終電", "错过的末班车"],
    unit: ["번", "", "本", "班"],
  },
];

export const travelerTypes = list.map((type, i) => ({
  ...type, no: i + 1,
  // 둘씩 짝을 지어 서로 잘 맞는 여행자로 소개한다.
  friend: list[i ^ 1].name,
}));
