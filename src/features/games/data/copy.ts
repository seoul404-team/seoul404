import { common, languageKey, languages } from "../../../shared/i18n";
import { catalogLabel, type Labels } from "../../../shared/i18n/catalog";
import { chapters, type Game, type GameCode } from "./games";
import { resultTips } from "./resultTips";

// 한국어, 영어, 일본어, 중국어 순서. {0}, {1} 자리에 값을 넣는다.
const text = {
  // 탐사 맵과 게임 목록
  list: ["게임 목록", "Games", "ゲーム一覧", "游戏列表"],
  openList: ["목록", "Game list", "一覧", "列表"],
  star: ["별", "Stars", "星", "星星"],
  stars: ["별 {0}개", "Stars: {0}", "星 {0} 個", "{0} 颗星"],
  now: ["지금 할 차례", "Up next", "次はこれ", "轮到这关"],
  try: ["해 보기", "Try it", "遊ぶ", "去玩"],
  locked: ["잠김", "Locked", "ロック中", "未解锁"],
  nextArea: ["다음 동네", "Next areas", "次のエリア", "下一个地区"],
  howOpen: ["{0} 잠금 해제 방법", "How to unlock {0}", "{0}の開放方法", "{0}的解锁方法"],
  ending: ["엔딩 보기", "View ending", "エンディングを見る", "观看结局"],
  story: ["다음 이야기 보기", "Next story", "次の物語へ", "下一段故事"],
  resume: ["이어서 하기 · {0}", "Continue · {0}", "続ける · {0}", "继续 · {0}"],
  fogPlace: [
    "이 장소는 {0}에서 별 1개 이상을 받으면 열려요.",
    "Earn at least 1 star in {0} to unlock this place.",
    "{0}で星を 1 個以上獲得すると、この場所が開放されます。",
    "在{0}中获得至少 1 颗星，即可解锁此地点。",
  ],
  fog: ["{0} 단계는 안개에 덮여 있어요.", "{0} is covered in fog.", "{0}は霧に包まれています。", "{0}还笼罩在迷雾中。"],
  fogLift: [
    "{0}까지 모두 깨면 안개가 걷혀요.",
    "Clear every game through {0} to lift the fog.",
    "{0}までの全ゲームをクリアすると霧が晴れます。",
    "通关到{0}为止的所有游戏，迷雾就会散去。",
  ],
  talk: ["{0} 대사 보기", "{0}: watch the chat", "{0}の会話を見る", "查看{0}的对话"],
  comic: ["{0} 컷씬 보기", "{0}: watch the comic", "{0}のマンガを見る", "查看{0}的漫画"],
  goUp: ["위로 올라가 보세요", "Keep going up", "上へ進んでみよう", "往上走走看"],
  intro: ["인트로 보기", "Watch intro", "オープニングを見る", "观看开场"],
  toEnding: ["엔딩까지 {0}개", "Games until the ending: {0}", "エンディングまであと {0} ゲーム", "距离结局还有 {0} 个游戏"],
  left: ["{0}개 남음", "{0} left", "あと{0}個", "还剩{0}个"],
  backToRoom: ["꾸미기로 돌아가기", "Back to decorating", "模様替えに戻る", "返回装饰"],
  toDiscover: ["발견으로", "To Find", "Findへ", "前往 Find"],
  toBase: ["기지로", "To the base", "基地へ", "前往基地"],
  time: ["맵 시간: {0}", "Map time: {0}", "マップの時間：{0}", "地图时间：{0}"],
  times: ["자동/낮/밤", "Auto/Day/Night", "自動/昼/夜", "自动/白天/夜晚"],
  endingLocked: [
    "게임 {0}개를 모두 깨면 엔딩을 볼 수 있어요.",
    "Clear all {0} games to see the ending.",
    "全 {0} ゲームをクリアするとエンディングが見られます。",
    "通关全部 {0} 个游戏后即可观看结局。",
  ],
  current: ["지금 할 게임 보기", "Show my next game", "次のゲームを見る", "查看当前游戏"],
  book: ["도감", "Collection", "図鑑", "图鉴"],
  go: ["게임하러 가기", "Play game", "ゲームへ", "前往游戏"],
  // 게임 소개와 불러오기
  secrets: ["이 게임을 깨면 숨은 명소가 열려요", "Clear this game to unlock hidden gems", "クリアすると穴場スポットが開放されます", "通关后解锁隐藏景点"],
  secretLocked: ["잠긴 명소, 별 {0}개를 받으면 열려요", "Locked spot. Stars needed: {0}", "未開放のスポット。星 {0} 個で開放", "未解锁景点，获得 {0} 颗星即可解锁"],
  secretOpen: ["{0}, 이미 열었어요", "{0}, already unlocked", "{0}、開放済み", "{0}，已解锁"],
  start: ["시작하기", "Start", "スタート", "开始"],
  frame: ["{0} 미니게임", "{0} minigame", "{0} ミニゲーム", "{0} 小游戏"],
  offline: ["신호가 끊겼냥", "Signal lost, meow", "電波が切れたニャ", "信号断了喵"],
  offlineHint: ["연결되면 바로 이어서 할 수 있어요", "You can continue once you’re back online", "接続が戻ればすぐに続けられます", "恢复连接后即可继续"],
  retry: ["다시 시도", "Try again", "再試行", "重试"],
  failed: ["게임을 불러오지 못했어요.", "Couldn’t load the game.", "ゲームを読み込めませんでした。", "无法加载游戏。"],
  toMap: ["탐사 맵으로", "To the exploration map", "探査マップへ", "前往探索地图"],
  didYouKnow: ["알고 있었냥?", "Did you know, meow?", "知ってたかニャ？", "你知道吗喵？"],
  // PC 키보드 안내
  keys: ["키보드 안내", "Keyboard guide", "キーボード操作", "键盘说明"],
  keysTitle: ["키보드로 해요", "Play with your keyboard", "キーボードで遊ぼう", "用键盘玩"],
  // 결과
  result: ["{0} 결과", "{0} result", "{0}の結果", "{0}结果"],
  myScore: ["내 점수", "My score", "自分のスコア", "我的得分"],
  share: ["공유하기", "Share", "シェア", "分享"],
  copied: ["복사했어요", "Copied", "コピーしました", "已复制"],
  manualCopy: ["아래 기록을 선택해 복사해 주세요.", "Select and copy your score below.", "下の記録を選んでコピーしてください。", "请选择并复制下方的成绩。"],
  record: ["이번 기록 {0}", "This run: {0}", "今回の記録 {0}", "本次成绩 {0}"],
  perfect: ["별을 다 모았어요!", "You got all 3 stars!", "星をすべて集めました！", "星星全部集齐了！"],
  needGo: ["{0} 더 가면 별 {1}개!", "{0} more for star {1}!", "あと{0}で星 {1} 個！", "还差{0}就能得到 {1} 颗星！"],
  needGet: ["{0} 더 모으면 별 {1}개!", "{0} more for star {1}!", "あと{0}で星 {1} 個！", "还差{0}就能得到 {1} 颗星！"],
  best: ["최고 {0}", "Best {0}", "ベスト {0}", "最佳 {0}"],
  onMap: ["지도에서 보기", "View on map", "地図で見る", "在地图上查看"],
  opened: ["{0} 열림", "{0} unlocked", "{0} 開放", "{0} 已解锁"],
  getCards: ["카드 받기", "Get cards", "カードをもらう", "领取卡片"],
  viewCards: ["카드 보기", "View cards", "カードを見る", "查看卡片"],
  rewardCards: ["보상 카드 {0}장", "Reward cards ({0})", "報酬カード {0} 枚", "奖励卡片 {0} 张"],
  backToDiscover: ["발견으로 돌아가기", "Back to Find", "Findに戻る", "返回 Find"],
  sadPopo: ["속상한 포포", "Sad Popo", "しょんぼりポポ", "难过的波波"],
  nearby: ["{0} 근처 여행지", "{0} Nearby places", "{0} 近くのスポット", "{0} 附近景点"],
  replay: ["다시 플레이", "Play again", "もう一度", "再玩一次"],
  exit: ["나가기", "Exit", "退出", "退出"],
  again: ["다시 하기", "Try again", "もう一度挑戦", "再试一次"],
  viewEnding: ["엔딩 보기", "View ending", "エンディングを見る", "观看结局"],
  nextGame: ["다음 게임 {0}", "Next game: {0}", "次のゲーム {0}", "下一个游戏 {0}"],
  // 카드와 스탬프
  gotCards: ["카드 {0}장을 받았어요", "New cards: {0}", "カードを {0} 枚もらいました", "获得了 {0} 张卡片"],
  placeCard: ["{0} 장소 카드 도감에서 보기", "View the {0} place card in the collection", "{0}の場所カードを図鑑で見る", "在图鉴中查看{0}地点卡"],
  itemCard: ["{0} 물건 카드 도감에서 보기", "View the {0} item card in the collection", "{0}の物品カードを図鑑で見る", "在图鉴中查看{0}物品卡"],
  secretFound: ["숨은 명소가 열렸어요!", "Hidden gem unlocked!", "穴場スポットが開放されました！", "隐藏景点已解锁！"],
  putInRoom: ["방에 놓기", "Place in room", "部屋に置く", "放入房间"],
  nextChapter: ["다음 챕터 {0}", "Next chapter: {0}", "次のチャプター {0}", "下一章节 {0}"],
  restoreSeoul: ["서울 데이터 복구하기", "Restore Seoul data", "ソウルデータを復旧する", "恢复首尔数据"],
  checkAtBase: ["기지에서 기념품 확인하기", "Souvenirs at the base", "基地でお土産を見る", "在基地查看纪念品"],
  stamp: ["{0} 스탬프", "{0} stamp", "{0}のスタンプ", "{0}印章"],
  gotStamp: ["{0} 스탬프를 받았어요!", "You got the {0} stamp!", "{0}のスタンプをゲット！", "获得了{0}印章！"],
  stamped: ["마이에 찍혔어요", "Added to MY", "MYに押されました", "已盖在 MY 页面"],
  stampHow: ["이 동네의 모든 게임을 클리어하세요", "Clear every game in this area", "このエリアの全ゲームをクリアしよう", "通关该地区的所有游戏"],
  recovery: ["서울 데이터 복구율", "Seoul data recovery", "ソウルデータ復旧率", "首尔数据恢复进度"],
  stampCount: ["챕터 스탬프 {0} / {1}", "Chapter stamps {0} / {1}", "チャプタースタンプ {0} / {1}", "章节印章 {0} / {1}"],
  restored: ["서울 데이터 복구 완료!", "Seoul data restored!", "ソウルデータ復旧完了！", "首尔数据恢复完成！"],
  restoring: ["{0} 데이터 복구 중…", "Restoring {0} data…", "{0}データを復旧中…", "正在恢复{0}数据…"],
  seeMy: ["마이에서 보기", "View in MY", "MYで見る", "在 MY 中查看"],
  seeList: ["게임 목록 보기", "View games", "ゲーム一覧を見る", "查看游戏列表"],
  // 착용 아이템
  itemLabel: ["아이템 열림", "Item unlocked", "アイテム開放", "物品已解锁"],
  itemOpen: ["{0} 열렸어요!", "{0} unlocked!", "{0}が開放されました！", "{0}已解锁！"],
  itemStars: ["별 {0}개를 모았어요", "Stars collected: {0}", "星を {0} 個集めました", "已集齐 {0} 颗星"],
  itemNext: ["다음은 ★ {0}", "Next at ★ {0}", "次は ★ {0}", "集齐 {0} 颗星解锁下一件"],
  keepItem: ["옷장에 넣고 게임 이어가기", "Keep it and play on", "しまってゲームを続ける", "放进衣橱，继续游戏"],
  wear: ["지금 포포에게 입혀 보기", "Try it on Popo now", "今すぐポポに着せてみる", "现在给波波穿上看看"],
} satisfies Record<string, Labels>;

type Translated = readonly [string, string, string];

const tips: Record<GameCode, Translated> = {
  "1-1": ["Jump from step to step up Namsan", "足場を踏んで南山を登ろう", "踩着踏板登上南山"],
  "1-2": ["Take the cutlet out when it turns golden", "きつね色に揚がったら取り出そう", "炸到金黄时捞出来"],
  "1-3": ["Dodge obstacles as the cable car goes down", "障害物を避けてロープウェイを下ろそう", "避开障碍物，让缆车下山"],
  "2-1": ["Find two matching pictures", "同じ絵を 2 枚見つけよう", "找出两张相同的图片"],
  "2-2": ["Add the ramen toppings as ordered", "注文どおりにラーメンの具を入れよう", "按订单加入拉面配料"],
  "2-3": ["Tap to keep the drone in the air", "タップしてドローンを飛ばそう", "点击屏幕让无人机飞起来"],
  "3-1": ["Dodge the cars and move forward", "車を避けて前へ進もう", "避开车辆向前走"],
  "3-2": ["Line up the books and stack them high", "本をそろえて高く積もう", "对齐书本，越叠越高"],
  "3-3": ["Change subway trains and race to Seongsu", "地下鉄を乗り換えて聖水まで走ろう", "换乘地铁，一路赶往圣水"],
  "4-1": ["Ride your bike around the people", "人を避けて自転車に乗ろう", "骑车避开行人"],
  "4-2": ["Pick O for true, X for false", "正しければ○、違えば×を選ぼう", "正确选 O，错误选 X"],
  "4-3": ["Stop line cutters and get inside", "割り込みを防いで入場しよう", "拦住插队的人，顺利入场"],
  "5-1": ["Dodge the pigeons and climb the steps", "ハトの群れを避けて階段を上ろう", "避开鸽群爬上台阶"],
  "5-2": ["Follow the line to cut out the shape", "線に沿って型を抜こう", "沿着线条抠出图案"],
  "5-3": ["Catch the food and dodge the trash", "食べ物を取ってごみを避けよう", "接住食物，避开垃圾"],
  "5-4": ["Toss coins at the wish target", "願いの的にコインを投げよう", "把硬币投向心愿靶"],
};

const travelTips: Record<GameCode, Translated> = {
  "1-1": ["On buses, tap your transit card when you get off too.", "バスでは降りるときも交通カードをタッチします。", "乘公交车时，下车也要刷交通卡。"],
  "1-2": ["Namsan pork cutlets are famous for being as big as the plate.", "南山のとんかつは、お皿ほどの大きさで有名です。", "南山炸猪排以和盘子一样大而闻名。"],
  "1-3": ["The Namsan cable car needs its own ticket, not a transit card.", "南山ロープウェイは交通カードではなく、専用の切符を買います。", "乘坐南山缆车不能刷交通卡，需要另外购票。"],
  "2-1": ["At markets, “deom” means a little extra for free.", "市場の「トム」は、少しおまけしてくれることです。", "在市场里，“deom”是指老板多送你一点。"],
  "2-2": ["Koreans love to argue: soup powder first or noodles first? There’s no right answer!", "韓国ではラーメンの粉が先か麺が先かでよくもめます。正解はありません！", "韩国人常争论煮拉面该先放调料还是先放面。没有标准答案！"],
  "2-3": ["Drone light shows are sometimes held at the Han River at night.", "漢江では夜にドローンライトショーが開かれることもあります。", "汉江的夜晚有时会举办无人机灯光秀。"],
  "3-1": ["Cars drive on the right in Korea. Look left first, then right after the yellow center line.", "韓国の車は右側通行です。まず左を見て、中央の黄色い線を越えたら右を見ましょう。", "韩国车辆靠右行驶。先看左边，过了中间的黄线再看右边。"],
  "3-2": ["Starfield Library is inside COEX and free for everyone.", "ピョルマダン図書館はCOEXの中にあり、誰でも無料です。", "星空图书馆位于COEX内，所有人都可以免费进入。"],
  "3-3": ["When changing subway lines, follow the line colors on the floors and walls.", "地下鉄の乗り換えは、床や壁の路線カラーをたどりましょう。", "换乘地铁时，跟着地面和墙上的线路颜色走。"],
  "4-1": ["Ttareungyi is Seoul’s public bike, rented through an app.", "タルンイはアプリで借りるソウルの公共自転車です。", "“叮铃铃（Ttareungyi）”是用手机应用租借的首尔公共自行车。"],
  "4-2": ["Call 119 in an emergency, or 1330 for travel help.", "緊急時は119、旅行で困ったときは1330へ。", "紧急情况请拨打119，旅行遇到困难请拨打1330。"],
  "4-3": ["Popular pop-up stores may take bookings through an app.", "人気のポップアップストアは、アプリで事前予約することもあります。", "热门快闪店有时需要提前用应用预约。"],
  "5-1": ["Haebangchon really has 108 steps, with a lift beside them.", "解放村には本当に108段の階段があり、横に昇降機もあります。", "解放村真的有108级台阶，旁边还有升降机。"],
  "5-2": ["Dalgona is an old-time street snack made from melted sugar.", "ダルゴナは砂糖を溶かして作る昔ながらの屋台のおやつです。", "椪糖是用融化的砂糖做成的传统街头零食。"],
  "5-3": ["Euljiro has a nogari (dried pollack) alley. Tables line the street at night.", "乙支路にはノガリ（干しダラ）横丁があります。夜は路上にテーブルが並びます。", "乙支路有一条明太鱼干巷，到了晚上路边会摆满桌子。"],
  "5-4": ["At Palseokdam in Cheonggyecheon, people toss coins and make wishes.", "清渓川の八石潭は、コインを投げて願い事をする場所です。", "清溪川的八石潭是投币许愿的地方。"],
};

// 게임 엔진은 단위를 한국어로 보낸다. 저장 값은 그대로 두고 보여 줄 때만 바꾼다.
export const units: Record<string, Labels> = {
  "점": ["점", " pts", "点", "分"],
  "권": ["권", " books", "冊", "本"],
  "칸": ["칸", " steps", "歩", "步"],
};

export function gameCopy(language: string) {
  const key = languageKey(language);
  const index = languages.indexOf(key);
  const local = (name: string) => catalogLabel(name, index);
  const { lang } = common[key];
  return {
    ...common[key],
    local,
    t: (id: keyof typeof text, ...values: (string | number)[]) =>
      text[id][index].replace(/\{(\d)\}/g, (_, n) => String(values[n] ?? "")),
    title: (game: Game) => game.code + " " + local(game.name),
    area: (chapter: number) => local(chapters[chapter - 1]),
    tip: (game: Game) => index ? tips[game.code][index - 1] : game.tip,
    travelTip: (code: GameCode) => index ? travelTips[code][index - 1] : resultTips[code],
    points: (score: number, unit: string) => score.toLocaleString(lang) + (units[unit]?.[index] ?? unit),
  };
}
