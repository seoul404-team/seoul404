import { common, languageKey, languages } from "../../../shared/i18n";

// 한국어, 영어, 일본어, 중국어 순서. {0}, {1} 자리에 값을 넣는다.
const text = {
  // 엔딩
  film: ["우주선에 돌아온 포포", "Popo back on the spaceship", "宇宙船に戻ったポポ", "回到飞船的波波"],
  farewell: ["포포의 여행은 끝났지만,\n당신의 서울은 이제 시작이에요", "Popo’s journey is over,\nbut your Seoul is just beginning", "ポポの旅は終わったけれど、\nあなたのソウルはこれからです", "波波的旅行结束了，\n而你的首尔之旅才刚刚开始"],
  look: ["내 서울 여행 기록 보기", "See my Seoul trip", "ソウル旅の記録を見る", "查看我的首尔旅行记录"],
  toMap: ["맵으로", "To the map", "マップへ", "前往地图"],
  toDiscover: ["서울 명소 보러 가기", "Explore places in Seoul", "ソウルの名所を見に行く", "去看看首尔景点"],
  // 리캡 제목과 설명
  day: ["하루", "1 day", "1日", "1 天"],
  days: ["{0}일", "{0} days", "{0}日", "{0} 天"],
  boxTitle: ["포포가 상자 하나를\n남기고 갔어요", "Popo left\na box behind", "ポポが箱をひとつ\n残していきました", "波波留下了\n一个箱子"],
  boxText: ["{0} 동안 모은 서울이 들어 있어요", "Inside is the Seoul you collected in {0}", "{0}間で集めたソウルが入っています", "里面装着你 {0}里收集的首尔"],
  ticketsTitle: ["처음 받은 승차권으로\n서울을 {0} 여행했어요", "Your first ticket gave you\n{0} in Seoul", "最初の切符で\nソウルを{0}間旅しました", "凭着第一张车票\n你在首尔玩了 {0}"],
  ticketsHome: ["이번엔 집에 가는 승차권을 받았어요", "This time, you got a ticket home", "今度は家に帰る切符をもらいました", "这次你收到了回家的车票"],
  ticketsLeft: ["집에 가는 승차권은 아직 남아 있어요", "Your ticket home is still waiting", "家に帰る切符はまだ残っています", "回家的车票还留着"],
  passportAll: ["동네 다섯 곳을\n모두 다녀왔어요", "You visited all\n5 neighborhoods", "5つの街を\nすべて巡りました", "五个街区\n你全都去过了"],
  passportSome: ["동네 {0} 곳을\n다녀왔어요", "Neighborhoods\nvisited: {0}", "{0}つの街を\n巡りました", "你去过了\n{0} 个街区"],
  passportNone: ["포포 여권이\n아직 비어 있어요", "Popo’s passport\nis still empty", "ポポのパスポートは\nまだ空白です", "波波的护照\n还是空的"],
  passportAllText: ["포포 여권에 스탬프 5개가 찍혔어요", "Popo’s passport has all 5 stamps", "ポポのパスポートにスタンプが5個そろいました", "波波的护照上盖满了 5 个印章"],
  passportSomeText: ["아직 안 간 동네는 회색이에요", "Places you haven’t visited are gray", "まだ行っていない街は灰色です", "还没去过的街区是灰色的"],
  passportNoneText: ["동네 게임을 다 깨면 스탬프가 찍혀요", "Clear a neighborhood’s games to get its stamp", "街のゲームを全部クリアするとスタンプがもらえます", "通关一个街区的所有游戏即可获得印章"],
  receiptTitle: ["제일 많이 한 건\n{0}", "Your most played:\n{0}", "いちばん遊んだのは\n{0}", "你玩得最多的是\n{0}"],
  receiptText: ["{0}판이나 했어요", "Times played: {0}", "{0}回も遊びました", "足足玩了 {0} 次"],
  emptyReceipt: ["게임 영수증", "Game receipt", "ゲームのレシート", "游戏小票"],
  sampleType: ["여행자 유형 예시", "Sample traveler type", "旅行者タイプの例", "旅行者类型示例"],
  preview: ["게임을 하면 내 기록이 표시돼요", "Play to see your own results", "遊ぶと自分の記録が表示されます", "玩游戏后会显示你的记录"],
  typeTitle: ["당신은\n{0}", "You’re the\n{0}", "あなたは\n{0}", "你是\n{0}"],
  typeText: ["{0}에서 {1} {2}", "{0} · {1}: {2}", "{0}・{1} {2}", "{0} · {1} {2}"],
  photos: ["포포네컷", "Popo 4-Cut", "ポポ4カット", "波波四格照"],
  plays: ["게임을 한 횟수", "Times played", "プレイ回数", "游戏次数"],
  playUnit: ["판", "", "回", "次"],
  // 그림 속 글자
  arrived: ["{0} 서울 도착", "{0} Arrived in Seoul", "{0} ソウル到着", "{0} 抵达首尔"],
  leaving: ["{0} 고향으로 출발", "{0} Heading home", "{0} 故郷へ出発", "{0} 启程回家"],
  leavingNone: ["출발하는 날은 아직 비어 있어요", "No departure date yet", "出発日はまだ空いています", "出发日期还空着"],
  passport: ["여권 PASSPORT", "PASSPORT", "旅券 PASSPORT", "护照 PASSPORT"],
  name: ["이름 Name", "Name", "氏名 Name", "姓名 Name"],
  popoName: ["포포 / FOFO", "Popo / FOFO", "ポポ / FOFO", "波波 / FOFO"],
  nation: ["국적 Nationality", "Nationality", "国籍 Nationality", "国籍 Nationality"],
  planet: ["포포네 별", "Popo’s Star", "ポポの星", "波波星"],
  number: ["여권 번호 No.", "Passport No.", "旅券番号 No.", "护照号码 No."],
  entry: ["입국 Entry", "Entry", "入国 Entry", "入境 Entry"],
  exit: ["출국 Exit", "Exit", "出国 Exit", "出境 Exit"],
  visas: ["사증 VISAS", "VISAS", "査証 VISAS", "签证 VISAS"],
  others: ["다른 게임 {0}개", "Other games: {0}", "ほかのゲーム {0} 個", "其他游戏 {0} 个"],
  total: ["모두", "Total", "合計", "合计"],
  refund: ["태운 건 환불 안 돼요", "No refunds on burned food", "焦がした分は返金できません", "炸糊的概不退款"],
  // 화면 읽기용 이름
  recap: ["리캡", "Recap", "振り返り", "旅行回顾"],
  boxArt: ["상자에서 나온 포포와 서울 물건들", "Popo and Seoul keepsakes from the box", "箱から出てきたポポとソウルの品々", "从箱子里出来的波波和首尔物品"],
  ticketsArt: ["서울행 승차권과 고향행 승차권", "A ticket to Seoul and a ticket home", "ソウル行きと故郷行きの切符", "开往首尔的车票和回家的车票"],
  passportArt: ["포포 여권, 스탬프 {0}개", "Popo’s passport, stamps: {0}", "ポポのパスポート、スタンプ {0} 個", "波波的护照，{0} 个印章"],
  receiptArt: ["영수증: {0}, 모두 {1}", "Receipt: {0}. Total {1}", "レシート：{0}、合計 {1}", "小票：{0}，合计 {1}"],
  typeArt: ["여행자 유형 카드: {0}", "Traveler type card: {0}", "旅行者タイプカード：{0}", "旅行者类型卡：{0}"],
  photosArt: ["서울에서 찍은 포포 사진 네 장", "Four photos of Popo in Seoul", "ソウルで撮ったポポの写真4枚", "波波在首尔拍的四张照片"],
  // 버튼과 안내
  close: ["닫기", "Close", "閉じる", "关闭"],
  previous: ["이전", "Previous", "前へ", "上一张"],
  next: ["다음", "Next", "次へ", "下一张"],
  boxHint: ["눌러서 하나씩 꺼내 보기", "Tap to take things out", "タップしてひとつずつ取り出そう", "点击逐一取出"],
  friend: ["잘 맞는 여행자 · {0}", "Best match · {0}", "相性のいい旅行者・{0}", "合拍的旅行者 · {0}"],
  hiddenGot: ["포포 히든 컬러를 받았어요", "You got Popo’s hidden color", "ポポの隠しカラーをもらいました", "已获得波波的隐藏颜色"],
  hiddenOffer: ["공유하면 포포 히든 컬러를 줘요", "Share to get Popo’s hidden color", "シェアするとポポの隠しカラーがもらえます", "分享即可获得波波的隐藏颜色"],
  save: ["저장", "Save", "保存", "保存"],
  share: ["공유", "Share", "シェア", "分享"],
  back: ["기지로 돌아가기", "Back to the base", "基地に戻る", "返回基地"],
  saveCard: ["이 카드 저장", "Save this card", "このカードを保存", "保存这张卡片"],
  saved: ["이미지를 저장했어요", "Image saved", "画像を保存しました", "图片已保存"],
  saveFailed: ["이미지를 만들지 못했어요. 다시 눌러 주세요", "Couldn’t make the image. Please try again", "画像を作成できませんでした。もう一度お試しください", "图片生成失败，请再试一次"],
  copied: ["서울404 링크를 복사했어요", "SEOUL404 link copied", "SEOUL404のリンクをコピーしました", "已复制 SEOUL404 链接"],
  shareFailed: ["공유하지 못했어요. 다시 눌러 주세요", "Couldn’t share. Please try again", "シェアできませんでした。もう一度お試しください", "分享失败，请再试一次"],
  // 히든 컬러
  capsuleTitle: ["공유 보상으로\n??? 캡슐이 나왔어요", "Your sharing reward:\na ??? capsule", "シェアのお礼に\n??? カプセルが出ました", "分享奖励\n掉出了 ??? 胶囊"],
  capsuleText: ["눌러서 열어 보세요", "Tap to open it", "タップして開けてみよう", "点击打开看看"],
  newTitle: ["처음 보는 색이에요", "You’ve never seen this color", "初めて見る色です", "从没见过的颜色"],
  newText: ["포포한테 입혀 볼까요?", "Shall we try it on Popo?", "ポポに着せてみる？", "给波波换上试试？"],
  hiddenTitle: ["포포 히든 컬러를\n받았어요", "You got Popo’s\nhidden color", "ポポの隠しカラーを\nもらいました", "获得了波波的\n隐藏颜色"],
  hiddenText: ["포포네컷을 공유한 사람만 받는 색이에요", "Only for people who share their Popo 4-Cut", "ポポ4カットをシェアした人だけの色です", "只有分享波波四格照的人才能获得"],
  wear: ["지금 바꾸기", "Change now", "今すぐ変える", "立即更换"],
  later: ["나중에", "Later", "あとで", "以后再说"],
  open: ["캡슐 열기", "Open the capsule", "カプセルを開ける", "打开胶囊"],
  check: ["확인하기", "Take a look", "確認する", "查看"],
  openHint: ["캡슐을 눌러 보세요", "Tap the capsule", "カプセルをタップしてみよう", "点击胶囊"],
  checkHint: ["눌러서 확인하기", "Tap to take a look", "タップして確認", "点击查看"],
} as const;

export type EndingText = keyof typeof text;
// 캔버스에는 화면의 글꼴 규칙이 닿지 않아 언어마다 직접 정한다.
const canvasFonts = ["Paperlogy", "Paperlogy", 'Paperlogy, "Noto Sans SC"', '"Noto Sans SC", "Noto Sans SC Variable", Paperlogy'];

export function endingCopy(stored: string) {
  const language = languageKey(stored);
  const index = languages.indexOf(language);
  return {
    index,
    lang: common[language].lang,
    font: canvasFonts[index],
    t: (id: EndingText, ...values: (string | number)[]) =>
      text[id][index].replace(/\{(\d)\}/g, (_, n) => String(values[n] ?? "")),
  };
}
