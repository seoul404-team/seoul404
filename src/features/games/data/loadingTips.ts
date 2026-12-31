import type { Labels } from "../../../shared/i18n/catalog";

type Pose = "basic" | "search" | "leap" | "stretch" | "wink" | "sparkle" | "peek" | "tilt" | "unimpressed" | "rest" | "wave";
export type LoadingTip = { pose: Pose; color: 0 | 1 | 2 | 3 | 4 | 5; text: Labels };

// Figma 5201:26328 순서. 한국어, 영어, 일본어, 중국어 모두 같은 자세와 색을 사용한다.
export const loadingTips: readonly LoadingTip[] = [
  { pose: "search", color: 0, text: ["지구 사용 설명서 읽는 중…", "Reading Earth’s user manual…", "地球のトリセツを読んでるよ…", "正在读《地球使用说明书》…"] },
  { pose: "tilt", color: 1, text: ["서울의 신호를 잡는 중…", "Picking up Seoul’s signal…", "ソウルの電波をキャッチ中…", "正在接收首尔的信号…"] },
  { pose: "leap", color: 2, text: ["2호선에서 빙글빙글 도는 중…", "Round and round on Line 2…", "2号線でぐるぐる…", "坐着2号线兜圈圈…"] },
  { pose: "sparkle", color: 3, text: ["다음 탐험 장소를 고르는 중…", "Picking my next adventure…", "次はどこを探検しようかな…", "下一站去哪儿探险呢…"] },
  { pose: "rest", color: 4, text: ["지구 중력에 익숙해지는 중…", "Getting used to Earth’s gravity…", "地球の重力に慣れてきたかも…", "慢慢适应地球的重力…"] },
  { pose: "search", color: 5, text: ["우주선 어디 뒀더라…", "Where’d I park my spaceship…?", "宇宙船、どこに停めたっけ…", "飞船停哪儿来着…"] },

  { pose: "basic", color: 3, text: ["지구인인 척 연습하는 중…", "Practicing my Earthling act…", "地球人のふりを練習中…", "正在练习假扮地球人…"] },
  { pose: "sparkle", color: 4, text: ["츄르로 우주선 충전 중…", "Powering my ship with cat treats…", "ちゅ〜るで宇宙船を充電中…", "正在用猫条给飞船充电…"] },
  { pose: "wink", color: 5, text: ["고양이인 척하는 중…", "Pretending to be a cat…", "猫のふりしてるよ…", "正在假装自己是只猫…"] },
  { pose: "peek", color: 0, text: ["편의점 꿀조합을 찾는 중…", "Finding the best convenience store combo…", "コンビニで神コンボ探し中…", "正在找便利店的神仙搭配…"] },
  { pose: "basic", color: 2, text: ["지구식 인사를 배우는 중…", "Learning to say hi on Earth…", "地球式のあいさつを勉強中…", "正在学地球人的打招呼方式…"] },
  { pose: "unimpressed", color: 1, text: ["한겨울에 아이스 아메리카노 마시는 중…", "Sipping an iced Americano in winter…", "真冬にアイスアメリカーノをゴクリ…", "大冬天也要喝冰美式…"] },

  { pose: "tilt", color: 0, text: ["잠깐, 지구어로 번역 중…", "One sec, translating into Earthling…", "ちょっと待って、地球語に翻訳中…", "等一下，正在翻译成地球语…"] },
  { pose: "wave", color: 2, text: ["남산타워에 답장 보내는 중…", "Texting N Seoul Tower back…", "Nソウルタワーにお返事中…", "正在给南山首尔塔回消息…"] },
  { pose: "leap", color: 1, text: ["한강에 뜬 달에 착륙하는 중…", "Landing on the moon over the Han River…", "漢江に浮かぶ月に着陸中…", "准备在汉江的月影上着陆…"] },
  { pose: "peek", color: 5, text: ["외계인 티를 숨기는 중…", "Trying to look less alien…", "宇宙人だってバレないように…", "可别让人看出我是外星人…"] },
  { pose: "wink", color: 4, text: ["을지로에서 힙해지는 중…", "Getting hip in Euljiro…", "乙支路でおしゃれ度アップ中…", "在乙支路变身潮猫…"] },
  { pose: "rest", color: 3, text: ["지구 생활에 적응하는 중…", "Getting the hang of life on Earth…", "地球暮らしに慣れてきたよ…", "慢慢习惯地球生活啦…"] },

  { pose: "stretch", color: 1, text: ["우주복 신발을 벗는 중…", "Kicking off my space boots…", "宇宙服のブーツを脱いでるよ…", "正在脱太空靴…"] },
  { pose: "stretch", color: 2, text: ["앞발 모아 인사하는 중…", "Paws together for a little bow…", "前足をそろえてぺこり…", "两只小爪一合，给你行个礼…"] },
  { pose: "search", color: 3, text: ["숨겨진 수저를 찾는 중…", "Hunting for the hidden spoon and chopsticks…", "お箸とスプーン、どこに隠れたの…", "正在找藏起来的勺子和筷子…"] },
  { pose: "tilt", color: 4, text: ["우주보다 빠른 와이파이 찾는 중…", "Hunting for the fastest Wi-Fi in the galaxy…", "宇宙一速いWi-Fiを探してるよ…", "正在找全宇宙最快的 Wi-Fi…"] },
  { pose: "wave", color: 5, text: ["서울 고양이 말투 배우는 중…", "Learning to meow like a Seoul cat…", "ソウルの猫の鳴き方を練習中…", "正在学首尔猫怎么喵…"] },
  { pose: "unimpressed", color: 0, text: ["한 입만이 얼만큼인지 재는 중…", "Measuring how big “just one bite” is…", "「ひと口だけ」ってどのくらいかな…", "正在量「就一口」到底有多大…"] },
];
