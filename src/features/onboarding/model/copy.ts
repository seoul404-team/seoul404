import { languages, languageKey } from "../../../shared/i18n";
import type { TourCopy } from "./tour";

export { languages };

type Copy = {
  lang: string;
  language: string;
  question: string;
  change: string;
  confirm: string;
  arrival: string;
  welcome: string;
  transfer: string;
  guest: string;
  or: string;
  providers: [string, string, string];
  gift: string;
  from: string;
  ticket: string;
  receive: string;
  guide: string;
  popo: string;
  tour: TourCopy;
  tabs: { discover: string; guides: string; base: string; collection: string; my: string };
};

const copy: Record<(typeof languages)[number], Copy> = {
  한국어: {
    lang: "ko",
    language: "언어",
    question: "어느 별에서\n왔냥?",
    change: "설정에서 언제든 바꿀 수 있어요",
    confirm: "이 언어로 할래요",
    arrival: "서울에 도착한 포포",
    welcome: "가입 없이\n바로 시작할까냥?",
    transfer: "기록은 나중에 마이 › 계정 연결에서 옮길 수 있어요",
    guest: "게스트로 시작하기",
    or: "또는",
    providers: ["카카오로 계속하기", "구글로 계속하기", "애플로 계속하기"],
    gift: "첫번째 아이템이 생겼어요",
    from: "외계냥이 포포에게 첫 환영 선물을 받았어요",
    ticket: "서울행 승차권",
    receive: "선물 받기",
    guide: "포포의 첫 안내",
    popo: "포포",
    tour: {
      discover: "지도에서 가고 싶은 곳과 추천 코스를 찾아봐!",
      guides: "교통카드 사는 법부터 음식 주문까지 알려줄게!",
      base: "여기서 게임을 시작하고 서울 데이터를 복구해 봐!",
      my: "저장한 곳과 긴급 연락처를 여기서 확인해!",
    },
    tabs: { discover: "발견", guides: "가이드", base: "기지", collection: "도감", my: "MY" },
  },
  English: {
    lang: "en",
    language: "Language",
    question: "Which planet\nare you from?",
    change: "You can change this in Settings.",
    confirm: "Use English",
    arrival: "Popo arrives in Seoul",
    welcome: "Ready to play\nas a guest?",
    transfer: "You can transfer your progress later in MY › Link account.",
    guest: "Continue as guest",
    or: "or",
    providers: ["Continue with Kakao", "Continue with Google", "Continue with Apple"],
    gift: "Your first item!",
    from: "A welcome gift from Popo, the space cat.",
    ticket: "Seoul ticket",
    receive: "Claim gift",
    guide: "Popo’s tour",
    popo: "Popo",
    tour: {
      discover: "Find places on the map and explore suggested routes.",
      guides: "Get step-by-step help with transit cards, ordering food and more.",
      base: "Start a game here to restore Seoul’s data!",
      my: "Find your saved places and emergency contacts here.",
    },
    tabs: { discover: "Find", guides: "Guide", base: "Base", collection: "Collection", my: "MY" },
  },
  日本語: {
    lang: "ja",
    language: "言語",
    question: "どの星から\n来たのかにゃ？",
    change: "設定からいつでも変更できます",
    confirm: "日本語で始める",
    arrival: "ソウルに着いたポポ",
    welcome: "登録なしで\n始めるかにゃ？",
    transfer: "記録はあとでマイ › アカウント連携から移行できます",
    guest: "ゲストで始める",
    or: "または",
    providers: ["カカオで続ける", "Googleで続ける", "Appleで続ける"],
    gift: "初めてのアイテム！",
    from: "宇宙ねこポポからのプレゼントです",
    ticket: "ソウル行き切符",
    receive: "受け取る",
    guide: "ポポのガイド",
    popo: "ポポ",
    tour: {
      discover: "地図で行きたい場所やおすすめコースを探そう！",
      guides: "交通カードの買い方やお店での注文方法を順番に紹介するよ！",
      base: "ここでゲームを始めて、ソウルのデータを復旧しよう！",
      my: "保存した場所や緊急連絡先はここで確認できるよ！",
    },
    tabs: { discover: "Find", guides: "Guide", base: "Base", collection: "図鑑", my: "MY" },
  },
  中文: {
    lang: "zh-Hans",
    language: "语言",
    question: "你来自\n哪颗星球喵？",
    change: "随时可以在设置中更改",
    confirm: "使用中文",
    arrival: "波波抵达首尔",
    welcome: "无需注册，\n现在开始喵？",
    transfer: "稍后可在「我的 › 关联账号」中转移记录",
    guest: "以游客身份开始",
    or: "或",
    providers: ["使用 Kakao 继续", "使用 Google 继续", "使用 Apple 继续"],
    gift: "获得了第一件物品！",
    from: "来自外星猫波波的欢迎礼物",
    ticket: "首尔车票",
    receive: "领取礼物",
    guide: "波波的向导",
    popo: "波波",
    tour: {
      discover: "在地图上找找想去的地方，看看推荐路线吧！",
      guides: "从购买交通卡到餐厅点餐，我一步步教你！",
      base: "从这里开始游戏，恢复首尔的数据吧！",
      my: "在这里查看收藏的地点和紧急联系方式！",
    },
    tabs: { discover: "Find", guides: "Guide", base: "Base", collection: "图鉴", my: "MY" },
  },
};

export function welcomeCopy(language: string) {
  return copy[languageKey(language)];
}
