import type { TourCopy } from "./tour";

export const languages = ["한국어", "English", "日本語", "中文"] as const;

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
      search: ["여기는 발견이야!", "가고 싶은 곳이 있으면 여기서 검색해봐!"],
      pins: ["지도 아이콘을 눌러봐!", "동그란 아이콘은 바로 볼 수 있는 곳, 네모난 아이콘은 게임을 깨면 열리는 숨은 명소야!"],
      sheet: ["어디 갈지 고민될 땐 여기!", "‘이런 곳 어때요?’를 올려봐! 추천 코스랑 장소를 모아뒀어"],
      guides: ["여기는 가이드야!", "교통카드 사기부터 식당 주문까지 다 알려줄게!"],
      customize: ["여기가 내 기지야!", "게임을 깨고 받은 아이템으로 ‘꾸미기’에서 방을 꾸며봐!"],
      recovery: ["서울 데이터를 복구해줘!", "게임을 깰 때마다 복구율이 올라가. 동네를 다 깨면 큰 별이 켜져!"],
      stars: ["별을 모으면 선물이 있어!", "별이 5개, 10개, 15개가 될 때마다 내가 입을 아이템이 열려!"],
      play: ["이제 게임하러 가자!", "카드도 별도 복구율도 전부 게임에서 시작해. ‘게임하기’를 누르면 바로 출발!"],
      cards: ["나랑 같이 서울을 모아보자!", "탐사도감 카드는 게임에서만 나와! 깰 때마다 장소 카드랑 물건 카드를 줘"],
      achievements: ["업적도 노려봐!", "별을 모으고 게임을 깨면 업적이 하나씩 채워져. 그럼 출발해볼까?"],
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
      search: ["Discover Seoul", "Know where you want to go? Search for it here."],
      pins: ["Tap the map icons!", "Round icons are open now. Square ones are hidden spots you unlock by beating games."],
      sheet: ["Need ideas?", "Pull this up for recommended routes and places."],
      guides: ["This is the Guide!", "From buying a transit card to ordering food, I’ll show you how."],
      customize: ["This is my base!", "Beat games to earn items, then tap ‘꾸미기’ to decorate my room!"],
      recovery: ["Help restore Seoul’s data!", "Every game you beat raises this. Finish a neighborhood to light a big star!"],
      stars: ["Stars bring gifts!", "Reach 5, 10 and 15 stars to unlock items for me to wear."],
      play: ["Let’s play!", "Cards, stars and recovery all start with games. Tap ‘게임하기’ to go!"],
      cards: ["Let’s collect Seoul!", "Cards only come from games! Beat one to get place and item cards."],
      achievements: ["Go for achievements!", "Earn stars and beat games to fill these in. Ready to go?"],
    },
    tabs: { discover: "Discover", guides: "Guide", base: "Base", collection: "Collection", my: "MY" },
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
      search: ["ソウルを探そう！", "行きたい場所があれば、ここで検索してみてね！"],
      pins: ["地図のアイコンを押してみて！", "丸いアイコンはすぐ見られる場所、四角いアイコンはゲームをクリアすると開く隠れスポットだよ！"],
      sheet: ["どこに行くか迷ったら？", "ここを上げてみて！おすすめのコースと場所を集めたよ。"],
      guides: ["ここはガイドだよ！", "交通カードの買い方からお店での注文まで、全部教えるよ！"],
      customize: ["ここが私の基地！", "ゲームでもらったアイテムで、「꾸미기」から部屋を飾ってみてね！"],
      recovery: ["ソウルのデータを復旧しよう！", "ゲームをクリアするたびに復旧率が上がるよ。エリアを全部クリアすると大きな星がつくよ！"],
      stars: ["星を集めるとプレゼント！", "星が5個・10個・15個になると、私が着るアイテムが開くよ！"],
      play: ["さあ、ゲームに行こう！", "カードも星も復旧率も、全部ゲームから。「게임하기」を押して出発！"],
      cards: ["ソウルを集めよう！", "図鑑のカードはゲームだけで手に入るよ！クリアすると場所とアイテムのカードがもらえるよ。"],
      achievements: ["実績もねらおう！", "星を集めてゲームをクリアすると、実績が埋まっていくよ。出発しよう！"],
    },
    tabs: { discover: "発見", guides: "ガイド", base: "基地", collection: "図鑑", my: "MY" },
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
      search: ["发现首尔！", "有想去的地方，就在这里搜索吧！"],
      pins: ["点点地图上的图标！", "圆形图标是现在就能看的地方，方形图标是通关后才会开放的隐藏景点！"],
      sheet: ["不知道去哪儿？", "把这里往上拉，推荐路线和地点都在这儿。"],
      guides: ["这里是指南！", "从购买交通卡到餐厅点餐，我都会告诉你！"],
      customize: ["这是我的基地！", "用通关获得的物品，点「꾸미기」装饰房间吧！"],
      recovery: ["帮忙恢复首尔数据！", "每通关一个游戏，恢复率就会上升。完成一个街区，大星星就会亮起！"],
      stars: ["收集星星有礼物！", "星星达到5、10、15颗时，就会解锁我能穿的物品！"],
      play: ["现在去玩游戏吧！", "卡片、星星和恢复率都从游戏开始。点「게임하기」出发！"],
      cards: ["一起收藏首尔吧！", "图鉴卡片只能在游戏中获得！通关就能拿到地点卡和物品卡。"],
      achievements: ["也来挑战成就吧！", "收集星星、通关游戏，成就就会逐个达成。出发吧！"],
    },
    tabs: { discover: "发现", guides: "指南", base: "基地", collection: "图鉴", my: "MY" },
  },
};

export function welcomeCopy(language: string) {
  return copy[languages.find((key) => key === language) ?? "한국어"];
}
