// The original entries keep their indices so saved rooms remain compatible.
import { extraProps, propGroups, propGroupLabel } from "./cozyProps";
export const wallGroups = ["벽지","타일","패널","기타"] as const;
export const furnitureGroups = ["침대","소파","의자","책상","테이블","수납","조명","기타"] as const;
export const floorGroups = ["마루","타일","카펫·매트","석재","금속","정원"] as const;
const groupLabels: Record<string,string[]> = {
  "마루":["Wood","フローリング","木地板"],"카펫·매트":["Carpets & mats","絨毯・敷物","地毯与垫子"],
  "석재":["Stone","石材","石材"],"금속":["Metal","金属","金属"],"정원":["Garden","庭","花园"],
  "전체":["All","すべて","全部"], "벽지":["Wallpaper","壁紙","墙纸"], "타일":["Tile","タイル","瓷砖"],
  "패널":["Panels","パネル","面板"], "기타":["Other","その他","其他"], "침대":["Beds","ベッド","床"],
  "소파":["Sofas","ソファ","沙发"], "의자":["Chairs","椅子","椅子"], "책상":["Desks","デスク","书桌"],
  "테이블":["Tables","テーブル","桌子"], "수납":["Storage","収納","收纳"], "조명":["Lighting","照明","照明"],
};
export function groupLabel(name:string,index:number){return propGroups.some(n=>n===name)?propGroupLabel(name,index):index===0?name:groupLabels[name]?.[index-1]??name}
const wallRows = [
  [
    "라벤더 잔꽃|Lavender sprigs|ラベンダー小花|薰衣草碎花|sprig|0",
    "버터 데이지|Butter daisies|バターデイジー|奶油雏菊|daisy|1",
    "푸른 모눈|Blue grid|青い方眼|蓝色方格|grid|2",
    "살구 깅엄|Apricot gingham|杏ギンガム|杏色方格|gingham|3",
    "세이지 잎사귀|Sage leaves|セージの葉|鼠尾草叶|leaf|4",
    "분홍 리본 다마스크|Rose damask|ローズダマスク|玫瑰锦缎|damask|5",
    "아이보리 세로결|Ivory pinstripe|アイボリー縦縞|象牙细条纹|stripe|1",
    "밤하늘 별무늬|Night stars|夜空の星|夜空星纹|stars|6",
    "물결 민트|Mint waves|ミント波|薄荷水波|wave|4",
  ],[
    "청록 지하철 타일|Teal subway tile|青緑サブウェイ|青绿地铁砖|subway|4",
    "딸기 우유 모자이크|Strawberry mosaic|苺ミルクモザイク|草莓奶砖|mosaic|5",
    "버터 옥타곤|Butter octagon|バター八角タイル|奶油八角砖|octagon|1",
    "코발트 체크|Cobalt checks|コバルトチェック|钴蓝格砖|checktile|2",
    "연보라 육각|Lilac hexagon|薄紫六角|淡紫六角砖|hex|0",
    "살구 물결 타일|Apricot scallops|杏うろこタイル|杏色扇形砖|scallop|3",
    "화이트 직사각 타일|Porcelain subway|白長方形タイル|白色长砖|subway|7",
    "밤색 모자이크|Mocha mosaic|モカモザイク|摩卡马赛克|mosaic|8",
    "별빛 남색 타일|Midnight tile|紺タイル|午夜蓝砖|hex|6",
  ],[
    "밝은 자작나무 패널|Birch panels|白樺パネル|桦木面板|wood|1",
    "월넛 세로 패널|Walnut slats|ウォールナット縦板|胡桃木竖板|slats|8",
    "민트 웨인스코팅|Mint wainscot|ミント腰壁|薄荷护墙板|wainscot|4",
    "크림 몰딩 패널|Cream molding|クリームモール|奶油线板|molding|7",
    "차콜 리브 패널|Charcoal ribs|チャコールリブ|炭灰竖纹板|slats|9",
    "벚꽃 핑크 패널|Blossom panels|桜パネル|樱粉面板|molding|5",
    "블루그레이 하프 패널|Blue half panel|青灰腰壁|蓝灰半墙板|wainscot|2",
    "허니 오크 패널|Honey oak panels|蜂蜜オーク板|蜂蜜橡木板|wood|3",
    "라일락 격자 패널|Lilac coffer|ライラック格子板|丁香格纹板|molding|0",
  ],[
    "오트밀 석고|Oat plaster|オートミール漆喰|燕麦灰泥|plaster|1",
    "청회색 콘크리트|Slate concrete|青灰コンクリート|蓝灰混凝土|concrete|2",
    "테라코타 스톤|Terracotta stone|テラコッタ石|陶土石|stone|3",
    "민트 테라조|Mint terrazzo|ミントテラゾー|薄荷水磨石|terrazzo|4",
    "로즈 대리석|Rose marble|ローズ大理石|玫瑰大理石|marble|5",
    "모래 코르크|Sand cork|サンドコルク|沙色软木|cork|8",
    "네이비 금속판|Navy metal|紺メタル|海军蓝金属|metal|6",
    "라일락 린넨|Lilac linen|ライラック麻|丁香亚麻|linen|0",
    "진주빛 석재|Pearl stone|真珠石|珍珠石材|stone|7",
  ],
];
const furnitureRows = [
  ["자작나무 침대|Birch bed|白樺ベッド|桦木床","캐노피 침대|Canopy bed|天蓋ベッド|天篷床","낮은 플랫폼 침대|Platform bed|ローベッド|低台床","2층 침대|Bunk bed|二段ベッド|双层床","분홍 데이베드|Rose daybed|デイベッド|粉色日床","접이식 이불 침대|Floor futon|敷布団|折叠地铺"],
  ["라벤더 러브시트|Lavender loveseat|ラベンダーソファ|薰衣草双人沙发","벨벳 소파|Velvet sofa|ベルベットソファ|天鹅绒沙发","코너 모듈 소파|Corner sectional|コーナーソファ|转角沙发","크림 카우치|Cream chaise|クリームカウチ|奶油贵妃椅","민트 3인 소파|Mint sofa|ミント三人掛け|薄荷三人沙发","테라코타 소파|Terracotta sofa|テラコッタソファ|陶土沙发"],
  ["원목 식탁 의자|Oak chair|木の椅子|橡木椅","라일락 회전 의자|Lilac swivel chair|回転チェア|丁香转椅","버터 스툴|Butter stool|バタースツール|奶油凳","라탄 라운지 의자|Rattan lounge chair|ラタンチェア|藤编休闲椅","월넛 흔들의자|Walnut rocker|木の揺り椅子|胡桃木摇椅","접이식 철제 의자|Folding chair|折り畳み椅子|折叠椅"],
  ["아이보리 작업 책상|Ivory writing desk|アイボリーデスク|象牙书桌","코너 책상|Corner desk|コーナーデスク|转角书桌","높이조절 책상|Standing desk|昇降デスク|升降桌","라일락 게이밍 데스크|Gaming desk|ゲーミングデスク|丁香电竞桌","제도 책상|Drafting desk|製図机|制图桌","원형 화장대|Vanity desk|ドレッサー|梳妆台"],
  ["타원형 커피 테이블|Oval coffee table|楕円ローテーブル|椭圆茶几","원목 원형 식탁|Round dining table|丸い食卓|圆餐桌","접이식 테이블|Folding table|折り畳み机|折叠桌","대리석 사이드 테이블|Marble side table|大理石サイド台|大理石边桌","사각 좌식 테이블|Low square table|角ちゃぶ台|方形矮桌","유리 카페 테이블|Glass café table|ガラステーブル|玻璃咖啡桌"],
  ["낮은 서랍장|Low dresser|ローチェスト|矮抽屉柜","유리 진열 수납장|Glass cabinet|ガラス棚|玻璃柜","월넛 책장|Walnut bookcase|本棚|胡桃木书架","민트 철제 로커|Mint locker|ミントロッカー|薄荷储物柜","LP 레코드 선반|Record cabinet|レコード棚|唱片柜","옷장|Wardrobe|クローゼット|衣柜"],
  ["진주 구슬 조명|Pearl globe lamp|球形ライト|珍珠球灯","버섯 플로어 램프|Mushroom floor lamp|きのこランプ|蘑菇落地灯","한지 랜턴|Paper lantern|和紙ランタン|纸灯笼","아치형 스탠드|Arc floor lamp|アーチライト|弧形落地灯","별 네온 스탠드|Star neon lamp|星ネオン|星形霓虹灯","황동 랜턴|Brass lantern|真鍮ランタン|黄铜灯笼"],
  ["접이식 파티션|Folding screen|屏風|折叠屏风","빈티지 피아노|Vintage piano|ピアノ|复古钢琴","목재 이젤|Wood easel|木のイーゼル|木画架","대형 수족관|Aquarium|水槽|水族箱","원목 괘종시계|Grandfather clock|振り子時計|落地钟","화분 받침대|Plant stand|植木台|花架"],
];
export const extraWalls=wallRows.flatMap((rows,g)=>rows.map(row=>{
  const [name,en,ja,zh,pattern,palette]=row.split("|");
  return {name,labels:[name,en,ja,zh],group:wallGroups[g],pattern,palette:Number(palette)};
}));
for(const row of ["딸기 우유 꽃벽지|Strawberry milk|いちごミルク|草莓牛奶","체리 과수원|Cherry orchard|さくらんぼ畑|樱桃园","낮잠 구름|Nap clouds|お昼寝雲|午睡云朵","봄날의 튤립|Spring tulips|春のチューリップ|春日郁金香","보라 고양이|Lilac kittens|すみれ猫|紫色小猫","남산의 초승달|Crescent over Namsan|南山の三日月|南山新月"]){
  const labels=row.split("|");extraWalls.push({name:labels[0],labels,group:wallGroups[0],pattern:"murals",palette:0});
}
const initialFurniture=furnitureRows.flatMap((rows,g)=>rows.map(row=>{
  const [name,en,ja,zh]=row.split("|");
  return {name,labels:[name,en,ja,zh],group:furnitureGroups[g],variant:rows.indexOf(row)};
}));
// Append new entries so existing room saves retain their item indices.
const additions=[
 ["구름 솜이불 침대|Cloud quilt bed|雲のキルトベッド|云朵绗缝床","딸기 캐노피 침대|Strawberry canopy bed|苺キャノピーベッド|草莓帷帐床","달빛 다락 침대|Moon loft bed|月のロフトベッド|月光阁楼床"],
 ["모찌 둥근 소파|Mochi sofa|もちソファ|麻薯沙发","코듀로이 카우치|Corduroy chaise|コーデュロイカウチ|灯芯绒贵妃椅","체리 벨벳 러브시트|Cherry velvet loveseat|チェリーベルベット|樱桃丝绒双人沙发"],
 ["토끼 귀 라운지 체어|Bunny lounge chair|うさ耳チェア|兔耳休闲椅","조개껍질 암체어|Shell armchair|シェルチェア|贝壳扶手椅","버터 체크 스툴|Butter check stool|バタースツール|黄油格纹凳"],
 ["딸기우유 서랍 책상|Strawberry drawer desk|いちごミルクデスク|草莓牛奶抽屉桌","라탄 창가 책상|Rattan writing desk|ラタンデスク|藤编书桌","별빛 접이식 작업대|Starlight drafting desk|星明かり製図台|星光绘图桌"],
 ["튤립 페데스털 테이블|Tulip pedestal table|チューリップテーブル|郁金香圆桌","체리 트레이 테이블|Cherry tray table|チェリートレイテーブル|樱桃托盘桌","구름형 낮은 테이블|Cloud coffee table|雲形ローテーブル|云朵茶几"],
 ["민트 유리 책장|Mint glass bookcase|ミントガラス本棚|薄荷玻璃书柜","별자리 레코드장|Constellation record cabinet|星座レコード棚|星座唱片柜","작은 다락 서랍장|Attic dresser|屋根裏チェスト|阁楼抽屉柜"],
 ["딸기 버섯 조명|Strawberry mushroom lamp|苺きのこランプ|草莓蘑菇灯","리본 유리 스탠드|Ribbon glass lamp|リボンガラスランプ|蝴蝶结玻璃灯","달 토끼 무드등|Moon bunny light|月うさぎライト|月兔氛围灯"],
 ["고양이 발 책꽂이|Paw bookends|肉球ブックエンド|猫爪书挡","딸기 레코드 플레이어|Berry record player|苺レコードプレーヤー|莓果唱片机","유리 돔 미니 정원|Glass dome garden|ガラスドーム庭園|玻璃罩花园"],
];
export const extraFurniture=[...initialFurniture,...additions.flatMap((rows,g)=>rows.map((row,i)=>{
 const [name,en,ja,zh]=row.split("|");return {name,labels:[name,en,ja,zh],group:furnitureGroups[g],variant:i+6};
}))].map((item,i)=>({...item,artId:30+i}));
const catTreeLabels=["포포의 캣타워","Popo’s cat tree","ポポの猫タワー","泡泡猫爬架"];
extraFurniture.push({name:catTreeLabels[0],labels:catTreeLabels,group:"기타",variant:2,artId:104});

// Catalog positions can change. Preserve the original PNG numbers for room art and placement.
export const baseFurnitureIds=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,21,22,26,27,28,29];
export const furnitureArtIds=[...baseFurnitureIds,...extraFurniture.map(item=>item.artId)];
const oldWall=[3,3,3,0,0,0,0,2,2,1,1,3,0,1,0,3,3,3];
const flooring=[4,4,4,0,0,0,0,1,3,3,3,5,1,4,2,0,0,1,1,1,2,2,2,2];
const oldFurniture=[2,7,1,1,1,2,0,0,0,4,4,3,3,5,5,5,5,6,6,6,6,6,6,2,4,2,7,7,7,7];
export function catalogGroup(tab:number,index:number):string {
  if(tab===4)return floorGroups[flooring[index]];
  if(tab===3)return index<18?wallGroups[oldWall[index]??3]:extraWalls[index-18]?.group??"기타";
  if(tab===2)return index<baseFurnitureIds.length?furnitureGroups[oldFurniture[baseFurnitureIds[index]]]:extraFurniture[index-baseFurnitureIds.length]?.group??"기타";
  if(tab===5){
   const old=[1,1,1,1,1,4,3,3,3,8,3,3,3,3,3,2,2,2,2,2,8,8,8,0,8,6,6,6,6,6,7,7,6,6,7,7,7,7,7,7];
   return index<40?propGroups[old[index]??7]:extraProps[index-40]?.group??"수집품";
  }
  return "";
}
