export const propGroups=["인형·쿠션","식물·정원","디저트·음식","책상 소품","도자기·화병","무드 조명","벽 장식","수집품","러그·패브릭"] as const;
const translations=[
 ["Plush & cushions","ぬいぐるみ・クッション","玩偶抱枕"],["Plants & gardens","植物・庭園","植物花园"],
 ["Desserts & food","デザート・食べ物","甜点食物"],["Desk objects","デスク小物","桌面摆件"],
 ["Ceramics & vases","陶器・花瓶","陶瓷花瓶"],["Mood lights","ムードライト","氛围灯"],
 ["Wall art","壁飾り","墙饰"],["Collectibles","コレクション","收藏品"],["Rugs & textiles","ラグ・布小物","地毯布艺"],
];
export function propGroupLabel(name:string,index:number){const g=propGroups.findIndex(n=>n===name);return index===0?name:translations[g]?.[index-1]??name}
const rows=[
 ["졸린 고양이 인형|Sleepy cat plush|眠る猫ぬいぐるみ|睡猫玩偶","식빵 토끼 쿠션|Bunny bread cushion|うさぎクッション|兔子吐司抱枕","고래 안고 자는 인형|Whale plush|くじらぬいぐるみ|鲸鱼玩偶","딸기 우유 방석|Strawberry cushion|いちごクッション|草莓坐垫"],
 ["유리병 이끼 정원|Moss jar garden|苔のガラス瓶|苔藓玻璃花园","작은 분홍 난초|Pink orchid|ピンクの蘭|粉色兰花","새싹 수경 화분|Hydroponic sprout|水栽培の芽|水培嫩芽","달빛 선인장 화분|Moon cactus|月下サボテン|月光仙人掌"],
 ["딸기 타르트 접시|Strawberry tart|苺タルト|草莓挞","말차 롤케이크|Matcha roll cake|抹茶ロール|抹茶卷","마카롱 3단 트레이|Macaron stand|マカロンスタンド|马卡龙托架","김 나는 핫초코|Hot chocolate|ホットココア|热巧克力"],
 ["별 모양 펜꽂이|Star pencil cup|星のペン立て|星形笔筒","리본 편지 묶음|Ribbon letters|リボンの手紙|丝带信札","고양이 탁상 달력|Cat desk calendar|猫の卓上暦|猫咪台历","민트 유리 잉크병|Mint ink bottle|ミントインク瓶|薄荷墨水瓶"],
 ["오리 손잡이 찻잔|Duck teacup|アヒルのティーカップ|小鸭茶杯","튤립 도자기 꽃병|Tulip vase|チューリップ花瓶|郁金香花瓶","구름 모양 주전자|Cloud teapot|雲のティーポット|云朵茶壶","청화 매화 항아리|Blue plum jar|青花梅壺|青花梅瓶"],
 ["반딧불 유리등|Firefly lantern|蛍のランタン|萤火玻璃灯","조개 진주 램프|Pearl shell lamp|真珠の貝ランプ|珍珠贝壳灯","노을빛 버섯등|Sunset mushroom light|夕焼けきのこ灯|晚霞蘑菇灯","별자리 오르골등|Constellation music light|星座オルゴール灯|星座音乐灯"],
 ["창가의 고양이 액자|Window cat print|窓辺の猫額|窗边猫画框","달과 구름 벽걸이|Moon cloud hanging|月と雲の壁飾り|月亮云挂饰","딸기 자수 벽걸이|Strawberry embroidery|苺刺繍壁飾り|草莓刺绣挂饰","서울 야경 엽서줄|Seoul night garland|ソウル夜景ガーランド|首尔夜景明信片串"],
 ["태엽 토끼 장난감|Wind-up bunny|ゼンマイうさぎ|发条兔子","유리병 속 토성|Saturn in a bottle|瓶の中の土星|瓶中土星","별빛 조개 오르골|Shell music box|星空のオルゴール|星光贝壳音乐盒","미니 우주선 모형|Mini starship|ミニ宇宙船|迷你星舰"],
];
export const extraProps=rows.flatMap((group,g)=>group.map((row,v)=>{
 const [name,en,ja,zh]=row.split("|");return {name,labels:[name,en,ja,zh],group:propGroups[g],variant:v,kind:g,placement:g===6?"wall":g===0?"floor":"desk"};
}));
for(const [variant,row] of ["붕어빵 한 접시|Fish-shaped buns|たい焼きの皿|鲫鱼饼拼盘","분식집 컵떡볶이|Tteokbokki cup|カップトッポッキ|杯装炒年糕","단지 바나나 우유|Banana milk|バナナミルク|香蕉牛奶","포차 어묵 꼬치|Fish cake skewers|屋台おでん|鱼饼串","리본 도시락|Ribbon lunchbox|リボン弁当|丝带便当","딸기 우유 팩|Strawberry milk|いちご牛乳|草莓奶盒","남산 스노볼|Namsan snow globe|南山スノードーム|南山水晶球","파란 서울 버스|Seoul blue bus|ソウル青バス|首尔蓝色公交"].entries()){
 const labels=row.split("|"),kind=variant<6?2:7;
 extraProps.push({name:labels[0],labels,group:propGroups[kind],variant,kind,placement:"desk"});
}
