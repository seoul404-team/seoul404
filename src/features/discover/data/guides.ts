import { transitGuides } from "./transitGuides";
import { diningGuides } from "./diningGuides";
import { shoppingGuides } from "./shoppingGuides";
import { dailyGuides } from "./dailyGuides";
import { emergencyGuides } from "./emergencyGuides";
import { phrases } from "./guidePhrases";
import type { Article, Copy, Source } from "./guideSources";
import type { GameCode } from "../../games";

type GuideData = {
  sources: Source[];
  phrase?: string;
  id: string;
  label: string;
  title: string;
  type: string;
  steps: [string, string][];
  tip: string;
  practice?: GameCode;
  images: number[];
};

const illustrated: GuideData[] = [
  {
    id: "metro",
    sources: ["rail"],
    label: "교통카드 사기",
    title: "일회용 교통카드 사기",
    type: "교통",
    steps: [
      ["발매기에서 언어 고르기", "화면에서 내 언어를 눌러요"],
      ["1회용 교통카드 누르기", "충전 말고 1회용을 골라요"],
      ["내릴 역 고르기", "역 이름이나 노선도로 찾아요"],
      ["돈 넣고 카드 받기", "운임 외에 보증금이 있어요. 나갈 때까지 카드를 보관해요"],
      ["내린 역에서 보증금 받기", "환급기에 카드를 넣어요"],
    ],
    tip: "카드는 들어갈 때와 나올 때 모두 찍어요.",
    practice: "3-3",
    images: [1, 2, 3, 4, 5],
  },
  {
    id: "kiosk",
    sources: ["food"],
    label: "키오스크 주문",
    title: "키오스크로 주문하기",
    type: "식당",
    steps: [
      ["언어 바꾸기", "모서리의 언어 버튼을 찾아요"],
      ["매장, 포장 고르기", "먹고 가면 매장이에요"],
      ["메뉴 담기", "옵션을 고르고 담기를 눌러요"],
      ["결제하기", "화면의 결제 방식을 고르고 승인 완료를 기다려요"],
      ["번호표 받기", "번호가 불리면 받으러 가요"],
    ],
    tip: "현금을 안 받는 키오스크도 있어요. 그럴 땐 직원에게 말해요.",
    practice: "2-2",
    images: [1, 2, 3, 4, 5],
  },
  {
    id: "cash",
    sources: ["money","shopping"],
    label: "계산하기",
    title: "시장에서 현금 내기",
    type: "쇼핑·결제",
    steps: [
      ["현금 찾기", "Global 표시와 내 카드 결제망 로고를 함께 확인해요"],
      ["가격표 보기", "2,000이라고 쓰여 있으면 2천 원이에요"],
      ["현금 건네기", "천 원짜리를 챙겨 가면 편해요"],
      ["거스름돈 받기", "그 자리에서 금액을 확인해요"],
    ],
    tip: "교환이나 환불이 필요할 때를 위해 영수증을 챙겨요.",
    practice: "2-1",
    images: [1, 2, 3, 4],
  },
  {
    id: "subway",
    sources: ["rail","city"],
    label: "지하철 타기",
    title: "지하철 타기",
    type: "교통",
    steps: [
      ["교통카드 찍고 들어가기", "개찰구 단말기에 교통카드 한 장만 대요"],
      ["방향 확인하기", "호선 색과 다음 역을 확인하고 내리는 사람을 먼저 보내요"],
      ["내릴 때도 찍기", "나갈 때 한 번 더 찍어야 해요"],
    ],
    tip: "교통카드는 들어갈 때와 나올 때 모두 찍어요.",
    practice: "3-3",
    images: [1, 2, 3],
  },
];

export const articleTranslations = new Map<string, string[]>();

function register([ko, ...translations]: Copy) {
  articleTranslations.set(ko, translations);
  return ko;
}

function category(type: string, articles: Article[]): GuideData[] {
  return articles.map(({ id, title, steps, tip, sources, images }) => ({
    id, type, sources, images, title: register(title), label: title[0],
    steps: steps.map(text => ["", register(text)] as [string, string]),
    tip: register(tip),
  }));
}

export const guides: GuideData[] = [
  ...illustrated,
  ...category("교통", transitGuides),
  ...category("식당", diningGuides),
  ...category("쇼핑·결제", shoppingGuides),
  ...category("생활", dailyGuides),
  ...category("긴급", emergencyGuides),
].map(guide => {
  const phrase = phrases[guide.id];
  return { ...guide, phrase: phrase && register(phrase) };
});
