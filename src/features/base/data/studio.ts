import { extraFurniture, extraWalls, furnitureArtIds } from "./catalog";
import { furnitureSprite, wallpaperArt } from "./catalogArt";
import { extraProps } from "./cozyProps";
import { illustratedProp } from "./interiorArt";

// 기존 배치 키는 그대로 사용하고 표시 이름만 언어에 맞춘다.
const entries = [
  `갓|Gat|カッ|黑笠
노리개|Pendant|ノリゲ|佩饰
선글라스|Shades|サングラス|墨镜
한복|Hanbok|韓服|韩服
딸기 리본|Berry bow|苺リボン|草莓结
탐사 모자|Scout cap|探検帽|探险帽
민트 헤드폰|Headphones|ヘッドホン|耳机
노란 목도리|Scarf|マフラー|黄围巾
별 왕관|Star crown|星の王冠|星冠
벚꽃 핀|Blossom|桜ピン|樱花夹
빨간 베레모|Red beret|ベレー帽|贝雷帽
우주 헬멧|Space suit|宇宙服|宇航服
토끼 귀|Bunny ears|うさ耳|兔耳
새싹|Sprout|若葉|嫩芽
나비넥타이|Bow tie|蝶ネクタイ|领结
하트 안경|Heart specs|ハート眼鏡|爱心眼镜
비니|Beanie|ニット帽|针织帽
산타 모자|Santa hat|サンタ帽|圣诞帽
구름 머리띠|Cloud band|雲バンド|云发带
안테나|Antenna|アンテナ|天线`,
  "",
  `망원경|Telescope|望遠鏡|望远镜
민트 소파|Mint sofa|ミントソファ|薄荷沙发
가죽 소파|Leather sofa|革ソファ|皮沙发
빈백|Beanbag|ビーズソファ|懒人椅
흔들의자|Rocker|揺り椅子|摇椅
포포 방석|Cat bed|猫ベッド|猫垫
싱글 침대|Single bed|ベッド|单人床
수면 캡슐|Sleep pod|睡眠ポッド|睡眠舱
원형 테이블|Café table|丸テーブル|圆桌
소반|Low table|ちゃぶ台|小饭桌
원목 책상|Oak desk|木の机|木桌
철제 작업대|Workbench|作業台|工作台
3단 책장|Bookshelf|本棚|三层书架
LP 수납장|LP cabinet|レコード棚|唱片柜
미니 냉장고|Mini fridge|小型冷蔵庫|小冰箱
협탁|Nightstand|サイド台|床头柜
장스탠드|Floor lamp|フロアライト|落地灯
버섯 조명|Mushroom|きのこ灯|蘑菇灯
한지등|Paper lamp|韓紙灯|韩纸灯
네온 조명|Neon lamp|ネオン灯|霓虹灯
별 무드등|Star light|星ライト|星灯
오락기|Arcade|ゲーム機|街机
조종석|Cockpit|操縦席|驾驶舱
홀로그램|Hologram|ホログラム|全息屏
충전기|Charger|充電器|充电站`,
  `은색|Silver|シルバー|银色
하늘색|Sky blue|水色|天蓝
보라색|Lilac|紫|紫色
크림 벽지|Cream|クリーム|奶油
세이지 그린|Sage|セージ|鼠尾草绿
빈티지 꽃|Floral|花柄|碎花
스트라이프|Stripes|縦縞|条纹
우드 패널|Oak panels|木の壁|木板
몰딩 벽지|Moulding|腰壁|护墙板
레드 브릭|Red brick|赤レンガ|红砖
화이트 브릭|White brick|白レンガ|白砖
노출 콘크리트|Concrete|コンクリート|清水墙
한옥 한지|Hanji|韓紙|韩纸
레트로 타일|Retro tiles|レトロタイル|复古砖
별빛 우주|Cosmos|星空|星空
화이트 메탈|White metal|白い金属|白金属
다크 메탈|Dark metal|黒い金属|黑金属
밤의 대리석|Dark marble|黒大理石|黑大理石`,
  `은색 바닥|Silver deck|銀の床|银色地板
연두 바닥|Lime deck|黄緑の床|浅绿地板
분홍 바닥|Pink deck|ピンクの床|粉色地板
오크 마루|Oak|オーク|橡木
월넛 마루|Walnut|ウォルナット|胡桃木
헤링본|Herringbone|ヘリンボーン|人字拼
한옥 마루|Hanok|韓屋の床|韩屋地板
체크 타일|Checker|市松模様|棋盘砖
테라조|Terrazzo|テラゾー|水磨石
흰 대리석|Marble|大理石|白大理石
시멘트|Cement|セメント|水泥
한강 잔디|Grass|芝生|草地
하늘 타일|Sky tiles|空色タイル|蓝色瓷砖
철판|Steel|鉄板|钢板
살구 카펫|Apricot carpet|杏色カーペット|杏色地毯
바닐라 원목 마루|Vanilla planks|バニラの床板|香草木地板
쪽매 모자이크 마루|Basketweave parquet|市松寄木|拼花木地板
딸기 크림 체크|Strawberry checks|いちごチェック|草莓方格砖
민트 꽃 타일|Mint flower tile|ミント花タイル|薄荷花砖
테라코타 벽돌길|Terracotta paving|テラコッタ敷石|赤陶地砖
은하수 카펫|Galaxy carpet|銀河絨毯|银河地毯
오트밀 체크 러그|Oat plaid carpet|オーツ格子絨毯|燕麦格纹地毯
연두 왕골 돗자리|Woven rush mat|若草ござ|灯芯草席
고양이 발자국 카펫|Paw print carpet|肉球カーペット|猫爪地毯`,
  `몬스테라|Monstera|モンステラ|龟背竹
선인장|Cactus|サボテン|仙人掌
토분|Planter|植木鉢|小盆栽
행잉 플랜트|Hanging ivy|吊り鉢|吊盆
벚꽃 화병|Blossoms|桜の花瓶|樱花瓶
머그컵|Mug|マグカップ|马克杯
책 더미|Books|本の山|一摞书
카메라|Camera|カメラ|相机
알람시계|Alarm|目覚まし|闹钟
슬리퍼|Slippers|スリッパ|拖鞋
브라운관 TV|Retro TV|ブラウン管|老电视
턴테이블|Turntable|レコード|唱机
카세트|Cassette|カセット|磁带机
노트북|Laptop|パソコン|笔记本电脑
필름 카메라|Film camera|フィルム|胶片机
빵 바구니|Bakery|パンかご|面包篮
밀크티|Milk tea|ミルクティー|奶茶
딸기 케이크|Berry cake|苺ケーキ|草莓蛋糕
라면 한 그릇|Noodles|ラーメン|拉面
아메리카노|Coffee|コーヒー|美式咖啡
원형 러그|Round rug|丸ラグ|圆毯
체크 러그|Plaid rug|格子ラグ|格纹毯
발매트|Door mat|マット|地垫
별 쿠션|Star pillow|星クッション|星星抱枕
담요|Blanket|毛布|毛毯
서울 지도|Seoul map|ソウル地図|首尔地图
폴라로이드|Polaroid|写真|拍立得
달력|Calendar|カレンダー|日历
포스터|Poster|ポスター|海报
벽시계|Clock|掛け時計|挂钟
서울타워|Tower|タワー|首尔塔
한강 다리|Bridge|漢江の橋|汉江桥
노선도|Metro map|路線図|线路图
서울 네온|Seoul sign|ネオン看板|首尔灯牌
기와집|Hanok house|韓屋|瓦房
행성|Planet|惑星|行星
UFO 모형|Mini UFO|UFO模型|飞碟模型
헬멧 모형|Helmet|ヘルメット|头盔模型
데이터 칩|Data chip|データチップ|芯片
미니 로봇|Robot|ロボット|机器人`,
  `한강|Han River|漢江|汉江
남산|Namsan|南山|南山
망원동|Mangwon|望遠洞|望远洞
강남|Gangnam|江南|江南
성수|Seongsu|聖水|圣水
을지로|Euljiro|乙支路|乙支路
지구|Earth|地球|地球`,
  `양쪽 진열장|Pair|両側|两侧
왼쪽만|Left|左側|左侧
오른쪽만|Right|右側|右侧
진열장 없음|None|なし|无`,
  `실버 선반|Silver shelf|銀の棚|银架
원목 선반|Wood shelf|木の棚|木架
유리 선반|Glass shelf|ガラス棚|玻璃架
철제 선반|Iron shelf|鉄の棚|铁架`,
  `실시간|Live|現在|实时
새벽|Dawn|明け方|黎明
아침|Morning|朝|早晨
낮|Day|昼|白天
저녁|Dusk|夕方|傍晚
밤|Night|夜|夜晚`,
  `세일러복|Sailor|セーラー服|水手服
노란 우비|Raincoat|雨合羽|雨衣
체크 셔츠|Check shirt|チェックシャツ|格子衬衫
멜빵바지|Overalls|オーバーオール|背带裤
크림 니트|Sweater|ニット|毛衣
우주복|Spacesuit|宇宙服|太空服`,
  `기본 실버|Silver|シルバー|银色
월넛 우드|Walnut|ウォールナット|胡桃木
황동|Brass|真鍮|黄铜
미드나잇|Midnight|ミッドナイト|午夜蓝
민트|Mint|ミント|薄荷绿
벚꽃 핑크|Blossom pink|桜色|樱花粉
라일락|Lilac|ライラック|丁香紫
아이보리|Ivory|アイボリー|象牙白`,
];

const labels = new Map<string, string[]>();
export const sets = entries.map(block => block ? block.split("\n").map(row => {
  const parts = row.split("|");
  labels.set(parts[0], parts);
  return parts[0];
}) : []);
for(const [group,items] of [[2,extraFurniture],[3,extraWalls]] as const){
  for(const item of items){sets[group].push(item.name);labels.set(item.name,item.labels)}
}
for(const item of extraProps){sets[5].push(item.name);labels.set(item.name,item.labels)}
// Display text is kept separate from persisted room keys.
const roomNames:Record<string,string[]> = {
  "망원경": ["별밤 천체망원경"],
  "민트 소파": ["민트 1인 소파"],
  "가죽 소파": ["캐러멜 가죽 소파"],
  "흔들의자": ["체크 흔들의자"],
  "포포 방석": ["복숭아 포포 방석"],
  "싱글 침대": ["별 이불 싱글 침대"],
  "수면 캡슐": ["달걀 수면 캡슐"],
  "원형 테이블": ["꿀빛 카페 테이블"],
  "소반": ["둥근 나무 소반"],
  "원목 책상": ["새싹 공부 책상"],
  "철제 작업대": ["정비공 작업대"],
  "3단 책장": ["작은 숲 책장"],
  "LP 수납장": ["턴테이블 수납장"],
  "미니 냉장고": ["민트 미니 냉장고"],
  "협탁": ["화분 두 칸 협탁"],
  "장스탠드": ["크림 갓 스탠드"],
  "버섯 조명": ["빨간 버섯등"],
  "한지등": ["초록 캠핑 랜턴","Green camp lantern","緑のランタン","绿色露营灯"],
  "네온 조명": ["분홍 하트 네온"],
  "별 무드등": ["별꽃 무드등"],
  "오락기": ["우주 슈팅 오락기"],
  "조종석": ["포포의 조종석"],
  "홀로그램": ["궤도 홀로그램"],
  "충전기": ["탐사선 충전대"],
  "자작나무 침대": ["민트 꽃이불 침대"],
  "캐노피 침대": ["보랏빛 캐노피 침대"],
  "낮은 플랫폼 침대": ["별빛 낮은 침대"],
  "2층 침대": ["사다리 이층 침대"],
  "분홍 데이베드": ["장밋빛 데이베드"],
  "접이식 이불 침대": ["귤꽃 요이불"],
  "벨벳 소파": ["청록 벨벳 소파"],
  "코너 모듈 소파": ["시나몬 코너 소파"],
  "크림 카우치": ["바닐라 카우치"],
  "테라코타 소파": ["살구빛 패브릭 소파"],
  "딸기 캐노피 침대": ["딸기 캐노피 침대"],
  "모찌 둥근 소파": ["말랑 모찌 소파"],
  "라일락 회전 의자": ["하트 회전 의자"],
  "버터 스툴": ["버터 원형 스툴"],
  "월넛 흔들의자": ["월넛 흔들의자"],
  "코너 책상": ["오크 ㄱ자 책상"],
  "제도 책상": ["설계도 제도대"],
  "원형 화장대": ["장밋빛 거울 화장대"],
  "별빛 접이식 작업대": ["별자리 제도대"],
  "접이식 테이블": ["민트 접이식 탁자"],
  "낮은 서랍장": ["꿀빛 3단 서랍장"],
  "옷장": ["살구빛 양문 옷장"],
  "접이식 파티션": ["꽃자수 병풍"],
  "목재 이젤": ["노을 그림 이젤"],
  "대형 수족관": ["열대어 수족관"],
  "화분 받침대": ["꽃집 선반"],
  "튤립 페데스털 테이블": ["튤립 원형 테이블"],
  "몬스테라": ["창가 몬스테라"],
  "선인장": ["꽃 핀 선인장"],
  "토분": ["분홍 꽃 토분","Terracotta bloom","花の素焼き鉢","粉花陶盆"],
  "행잉 플랜트": ["늘어진 담쟁이"],
  "머그컵": ["말차 머그컵"],
  "책 더미": ["무지개 책 더미"],
  "카메라": ["크림색 카메라"],
  "알람시계": ["빨간 자명종"],
  "슬리퍼": ["토끼 슬리퍼"],
  "브라운관 TV": ["체리 브라운관 TV"],
  "카세트": ["휴대용 카세트"],
  "노트북": ["하트 노트북"],
  "필름 카메라": ["남색 필름 카메라"],
  "빵 바구니": ["바게트 바구니"],
  "밀크티": ["펄 밀크티"],
  "아메리카노": ["아이스 아메리카노"],
  "원형 러그": ["꽃무늬 원형 러그"],
  "체크 러그": ["민트 체크 러그"],
  "발매트": ["발바닥 매트"],
  "별 쿠션": ["졸린 별 쿠션"],
  "담요": ["분홍 누빔 담요"],
  "폴라로이드": ["산책길 즉석사진"],
  "달력": ["빨간 벽걸이 달력"],
  "포스터": ["노을 풍경화"],
  "벽시계": ["월넛 벽시계"],
  "서울타워": ["남산 타워 모형"],
  "한강 다리": ["한강 다리 모형"],
  "노선도": ["지하철 노선도"],
  "서울 네온": ["서울 네온 간판"],
  "기와집": ["기와집 모형"],
  "행성": ["토성 모형"],
  "데이터 칩": ["탐사 데이터 칩"],
  "고래 안고 자는 인형": ["아기 고래 인형"],
  "딸기 우유 방석": ["딸기 자수 방석"],
  "별 모양 펜꽂이": ["별무늬 펜꽂이"],
  "리본 편지 묶음": ["리본 편지 다발"],
  "서울 야경 엽서줄": ["서울 야경 엽서 줄"],
  "별빛 조개 오르골": ["별 조개 오르골"],
  "은색": ["은빛 기지 패널"],
  "하늘색": ["하늘빛 금속판"],
  "보라색": ["연보라 금속판"],
  "크림 벽지": ["바닐라 우드 벽지"],
  "세이지 그린": ["세이지 우드 벽지"],
  "빈티지 꽃": ["빈티지 잔꽃"],
  "스트라이프": ["크림 줄무늬 벽지"],
  "우드 패널": ["소나무 세로 패널"],
  "몰딩 벽지": ["청록 반벽 몰딩"],
  "레트로 타일": ["청록 목욕탕 타일"],
  "한옥 한지": ["한옥 창살 한지"],
  "물결 민트": ["민트 잔물결"],
  "밤하늘 별무늬": ["초승달과 별"],
  "분홍 리본 다마스크": ["장밋빛 리본"],
  "아이보리 세로결": ["아이보리 줄무늬"],
  "연보라 육각": ["라일락 벌집 타일"],
  "버터 옥타곤": ["버터 팔각 타일"],
  "벚꽃 핑크 패널": ["벚꽃 몰딩 패널"],
  "딸기 우유 꽃벽지": ["딸기 우유 벽지"],
  "연두 바닥": ["연두 기지 바닥"],
  "분홍 바닥": ["분홍 기지 바닥"],
  "은색 바닥": ["은빛 기지 바닥"],
  "체크 타일": ["블루 체크 타일"],
  "테라조": ["밀크티 테라조"],
  "시멘트": ["안개빛 시멘트"],
  "한강 잔디": ["한강 꽃잔디"],
  "하늘 타일": ["물빛 모자이크"],
  "철판": ["남색 철판"],
  "헤링본": ["자작나무 헤링본"],
  "살구 카펫": ["살구 꽃 카펫"],
  "오트밀 체크 러그": ["오트밀 체크 카펫"],
};
for (const [id,names] of Object.entries(roomNames)) {
  const localized=labels.get(id);
  if(localized)names.forEach((name,i)=>{localized[i]=name});
}
export const studioLabel = (name: string, index: number) => labels.get(name)?.[index];
export const art = (group: number, position: number) => {
  const index = group===2 ? furnitureArtIds[position] : position;
  return group===5&&index>=40?illustratedProp(index-40).src:
  group===2&&index>=30?furnitureSprite(index-30).src:
  group===3&&index>=18?wallpaperArt(index-18):"/v8/studio/" + group + "-" + index + ".png";
};

export const shipArt = "/v8/confirmed/room.webp";
export const skyArt = "/v8/confirmed/window.webp";
