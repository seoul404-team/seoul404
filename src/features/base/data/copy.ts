import { studioLabel } from "./studio";
import { common, languageKey, languages } from "../../../shared/i18n";

import { catalogLabel, type Labels } from "../../../shared/i18n/catalog";

const text = {
  complete: ["서울 탐사 완료", "Seoul explored", "ソウル探査完了", "首尔探索完成"],
  decorate: ["꾸미기", "Decorate", "模様替え", "装饰"],
  chat: ["뭐하냥?", "Meow?", "何してるニャ？", "在干嘛喵？"],
  hello: ["기다렸다냥!", "You're back!", "待ってたニャ！", "等到你啦！"],
  stroll: ["한강 갈까냥?", "To the river?", "漢江に行く？", "去汉江吗？"],
  purr: ["골골골…", "Purrr…", "ゴロゴロ…", "呼噜噜…"],
  cheer: ["신난다냥!", "Yippee!", "やったニャ！", "好开心喵！"],
  peek: ["저기 봐냥!", "Look over there!", "あっち見て！", "快看那边！"],
  talk: ["포포와 대화", "Talk to Popo", "ポポと話す", "和波波聊天"],
  all: ["착용 아이템 모두 획득", "All outfits unlocked", "着せ替え全種獲得", "已获得全部装扮"],
  next: ["다음 아이템까지 #개", "Next item in # ★", "次のアイテムまであと★#", "再集 # 颗星解锁下一件"],
  rate: ["서울 데이터 복구율", "Seoul data recovery", "ソウルデータ復旧率", "首尔数据恢复进度"],
  chapters: ["챕터 완료", "Chapters complete", "クリア済みチャプター", "已完成章节"],
  done: ["완료", "Complete", "完了", "已完成"],
  todo: ["미완료", "Incomplete", "未完了", "未完成"],
  play: ["게임하기", "Play", "ゲーム開始", "开始游戏"],
  map: ["탐사 맵", "Exploration map", "探査マップ", "探索地图"],
  restored: ["서울 데이터 복구 완료!", "Seoul data restored!", "ソウルデータ復旧完了！", "首尔数据已恢复！"],
  ending: ["엔딩 보기", "View ending", "エンディングを見る", "观看结局"],
  areaDone: ["# 탐사 완료", "# explored", "#の探査完了", "#探索完成"],
  unlock: ["새 이야기가 도착했어요", "A new story has arrived.", "新しい物語が届きました。", "新的故事到了。"],
  story: ["다음 이야기 보기", "Next story", "次の物語へ", "下一段故事"],
  remaining: ["다음 큰 별까지 게임 #개", "Games until the next big star: #", "次の大きな星まであと # ゲーム", "再完成 # 个游戏即可获得下一颗大星星"],
  restore: ["서울 데이터 복구", "Restore Seoul data", "ソウルデータ復旧", "恢复首尔数据"],
  cleared: ["게임 {total}개 중 #개를 깼어요", "Games cleared: # / {total}", "全 {total} ゲーム中 # ゲームをクリア", "已通关 # 个游戏，共 {total} 个"],
  final: ["여행의 마지막 이야기를 만나 보세요", "See how your journey ends.", "旅の最後の物語を見てみよう。", "看看这段旅程的结局吧。"],
  circuit: ["이 게임을 깨면 별이 켜지고 회로가 이어져요", "Clear this game to light up a star and connect the circuit.", "ゲームをクリアすると星が光り、回路がつながります。", "通关后星星会亮起，电路也会接通。"],
  go: ["게임하러 가기", "Go to game", "ゲームへ", "前往游戏"],
  board: ["서울 데이터 복구 회로", "Seoul data recovery circuit", "ソウルデータ復旧回路", "首尔数据恢复电路"],
  games: ["게임", "games", "ゲーム", "游戏"],
  cancel: ["취소", "Cancel", "キャンセル", "取消"],
  ok: ["확인", "OK", "確認", "确定"],
  first: ["포포가 처음 받은 선물이에요.", "Popo’s first gift.", "ポポが初めてもらったプレゼントです。", "这是波波收到的第一份礼物。"],
  reward: ["#에서 받은 서울템이에요.", "A souvenir from #.", "#でもらったお土産です。", "这是在#获得的纪念品。"],
  earn: ["#에서 별을 받으면 열려요.", "Earn a star in # to unlock this.", "#で星を獲得すると開放されます。", "在#中获得星星即可解锁。"],
  worn: ["별 #개를 모아 받은 착용 아이템이에요.", "You earned this outfit with # stars.", "星を # 個集めてもらった衣装です。", "这是集齐 # 颗星获得的装扮。"],
  need: ["별 #개를 모으면 열려요.", "Collect # stars to unlock this.", "星を # 個集めると開放されます。", "集齐 # 颗星即可解锁。"],
  furniture: ["기본 가구예요. 원하는 곳으로 끌어서 놓을 수 있어요.", "Drag this furniture anywhere in your room.", "基本の家具です。好きな場所へドラッグできます。", "这是基础家具，可以拖到喜欢的位置。"],
  free: ["포포의 기지에서 자유롭게 사용할 수 있어요.", "Use this anywhere in Popo’s base.", "ポポの基地で自由に使えます。", "可在波波的基地中自由使用。"],
  rotate: ["돌리기", "Rotate", "回転", "旋转"],
  takeOff: ["벗기기", "Take off", "脱がす", "脱下"],
  remove: ["빼기", "Remove", "外す", "移除"],
  info: ["정보", "Info", "情報", "详情"],
  edit: ["# 편집", "Edit #", "#を編集", "编辑#"],
  placed: ["배치한 #", "Placed: #", "配置済み：#", "已放置：#"],
  popo: ["포포", "Popo", "ポポ", "波波"],
  turn: ["포포 돌리기", "Rotate Popo", "ポポを回転", "旋转波波"],
  count: ["꾸민 물건 #개", "Items placed: #", "配置したアイテム：# 個", "已布置 # 件物品"],
  tabs: ["착용/기념품/가구/벽지/바닥", "Outfits/Souvenirs/Furniture/Walls/Floor", "着せ替え/お土産/家具/壁紙/床", "装扮/纪念品/家具/壁纸/地板"],
  tips: ["별을 4개 모을 때마다 하나씩 열려요/기념품은 게임을 깨면 하나씩 받아요/가구를 원하는 곳에 놓아 보세요/벽지를 누르면 바로 미리 보여요/바닥을 누르면 바로 미리 보여요", "Unlock an outfit every 4 stars./Clear a game to earn a souvenir./Drag furniture to place it./Tap a wallpaper to preview it./Tap a floor to preview it.", "星を 4 個集めるごとに衣装が開放されます。/ゲームをクリアするとお土産がもらえます。/家具を好きな場所に置いてみよう。/壁紙をタップしてプレビュー。/床をタップしてプレビュー。", "每集齐 4 颗星解锁一件装扮。/每通关一个游戏就能获得一件纪念品。/把家具拖到喜欢的位置。/点击壁纸即可预览。/点击地板即可预览。"],
  kit: ["# 게임을 모두 깨면 세트가 열려요.", "Clear all games in # to unlock the set.", "#の全ゲームをクリアして開放。", "通关#的全部游戏即可解锁。"],
  finale: ["16개 게임을 모두 깨면 열려요.", "Clear all 16 games to unlock.", "全16ゲームクリアで開放。", "通关全部16个游戏即可解锁。"],
  collapse: ["접기","Collapse","閉じる","收起"],
  expand: ["펼치기","Expand","開く","展开"],
  undo: ["되돌리기","Undo","元に戻す","撤销"],
  redo: ["다시 실행","Redo","やり直す","重做"],
  placedOnly: ["배치됨","Placed","配置中","已放置"],
  owned: ["보유만","Owned","所持のみ","已拥有"],
  more: ["소품/창밖/진열장/소재/시간/의상/창틀","Decor/View/Shelves/Finish/Time/Clothes/Frame","雑貨/景色/棚/素材/時間/衣装/窓枠","摆件/窗景/展柜/材质/时间/服装/窗框"],
  details: ["소품을 드래그해 원하는 곳에 놓으세요/창밖 풍경을 골라 보세요/진열장 위치와 소재를 골라 보세요/진열장 소재/서울 시각/의상/창틀을 골라 보세요","Drag to place/Choose the view/Choose shelves/Finish/Seoul time/Clothes/Choose a frame","ドラッグして配置/窓の景色/棚を選択/素材/ソウル時間/衣装/窓枠","拖放物品/选择窗景/展柜位置和材质/材质/首尔时间/服装/窗框"],
  closet: ["포포 옷장","Wardrobe","ポポの服","波波衣橱"],
  roomMode: ["방 꾸미기","Room","部屋","房间装饰"],
  accessories: ["액세서리","Accessories","小物","配饰"],
  seoulTime: ["서울 시각","Seoul time","ソウル時間","首尔时间"],
  central: ["포포 가운데로","Center Popo","ポポを中央へ","波波居中"],
  bare: ["벗기기","Clear","外す","脱下"],
  directions: ["정면/왼쪽 앞/왼쪽/왼쪽 뒤/뒷면/오른쪽 뒤/오른쪽/오른쪽 앞", "Front/Front left/Left/Back left/Back/Back right/Right/Front right", "正面/左前/左/左後ろ/背面/右後ろ/右/右前", "正面/左前/左侧/左后/背面/右后/右侧/右前"],
} satisfies Record<string, Labels>;

const copies = languages.map((key, index) => {
  const t = (id: keyof typeof text, value: string | number = "") => text[id][index].replace("#", String(value));
  return {
    ...common[key], t,
    label: (id: string) => studioLabel(id, index) ?? catalogLabel(id, index),
    tabs: (t("tabs")+"/"+t("more")).split("/"),
    tips: (t("tips")+"/"+t("details")).split("/"),
    directions: t("directions").split("/"),
  };
});

export function baseCopy(language: string) {
  return copies[languages.indexOf(languageKey(language))];
}
