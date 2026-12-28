// 가는 법과 대표 가격은 형식이 같아서 이름만 번역하고 숫자는 원문에서 가져온다.
type Text = readonly [string, string, string];
type Index = 0 | 1 | 2;

const stations: Record<string, Text> = {
  "명동": ["Myeong-dong", "明洞", "明洞"],
  "충무로": ["Chungmuro", "忠武路", "忠武路"],
  "회현": ["Hoehyeon", "会賢", "会贤"],
  "녹사평": ["Noksapyeong", "緑莎坪", "绿莎坪"],
  "숙대입구": ["Sookmyung Women’s Univ.", "淑大入口", "淑大入口"],
  "동대입구": ["Dongguk Univ.", "東大入口", "东大入口"],
  "서울": ["Seoul", "ソウル", "首尔"],
  "망원": ["Mangwon", "望遠", "望远"],
  "선유도": ["Seonyudo", "仙遊島", "仙游岛"],
  "합정": ["Hapjeong", "合井", "合井"],
  "봉은사": ["Bongeunsa", "奉恩寺", "奉恩寺"],
  "강남": ["Gangnam", "江南", "江南"],
  "신사": ["Sinsa", "新沙", "新沙"],
  "압구정로데오": ["Apgujeong Rodeo", "狎鷗亭ロデオ", "狎鸥亭罗德奥"],
  "압구정": ["Apgujeong", "狎鷗亭", "狎鸥亭"],
  "역삼": ["Yeoksam", "駅三", "驿三"],
  "선릉": ["Seolleung", "宣陵", "宣陵"],
  "학동": ["Hak-dong", "鶴洞", "鹤洞"],
  "양재시민의숲": ["Yangjae Citizen’s Forest", "良才市民の森", "良才市民之林"],
  "서울숲": ["Seoul Forest", "ソウルの森", "首尔林"],
  "성수": ["Seongsu", "聖水", "圣水"],
  "건대입구": ["Konkuk Univ.", "建大入口", "建大入口"],
  "뚝섬": ["Ttukseom", "トゥクソム", "纛岛"],
  "한양대": ["Hanyang Univ.", "漢陽大", "汉阳大学"],
  "응봉": ["Eungbong", "鷹峰", "鹰峰"],
  "어린이대공원": ["Children’s Grand Park", "子ども大公園", "儿童大公园"],
  "종로3가": ["Jongno 3-ga", "鍾路 3 街", "钟路 3 街"],
  "을지로3가": ["Euljiro 3-ga", "乙支路 3 街", "乙支路 3 街"],
  "을지로4가": ["Euljiro 4-ga", "乙支路 4 街", "乙支路 4 街"],
  "을지로입구": ["Euljiro 1-ga", "乙支路入口", "乙支路入口"],
  "혜화": ["Hyehwa", "恵化", "惠化"],
};

const stops: Record<string, Text> = {
  "남산서울타워": ["Namsan Seoul Tower", "南山ソウルタワー", "南山首尔塔"],
  "남산도서관": ["Namsan Library", "南山図書館", "南山图书馆"],
  "해방촌오거리": ["Haebangchon Five-way Intersection", "解放村五差路", "解放村五岔路口"],
  "월드컵파크3단지정문": ["World Cup Park Complex 3 Main Gate", "ワールドカップパーク 3 団地正門", "世界杯公园 3 小区正门"],
  "월드컵공원입구": ["World Cup Park Entrance", "ワールドカップ公園入口", "世界杯公园入口"],
  "한강공원입구": ["Hangang Park Entrance", "漢江公園入口", "汉江公园入口"],
  "뚝도아리수정수센터 수도박물관": ["Waterworks Museum", "水道博物館", "自来水博物馆"],
};

const words: Record<string, Text> = {
  "회현지하쇼핑센터": ["Hoehyeon Underground Mall", "会賢地下ショッピングセンター", "会贤地下购物中心"],
  "컨벤션센터": ["Convention Center", "コンベンションセンター", "会议中心"],
  "스튜디오 청담점": ["Studio Cheongdam", "スタジオ清潭店", "Studio清潭店"],
  "국가유산청 안내": ["per Korea Heritage Service", "国家遺産庁の案内", "国家遗产厅信息"],
  "공원 대표 핀": ["main park point", "公園の代表地点", "公园代表地点"],
  "LCDC SEOUL 2층": ["LCDC SEOUL 2F", "LCDC SEOUL 2 階", "LCDC SEOUL 2 楼"],
  "무료": ["Free", "無料", "免费"],
  "메뉴별 상이": ["Varies by menu item", "メニューにより異なる", "因菜品而异"],
  "도서별 상이": ["Varies by book", "本により異なる", "因图书而异"],
  "음반별 상이": ["Varies by record", "レコードにより異なる", "因唱片而异"],
  "상품별 상이": ["Varies by item", "商品により異なる", "因商品而异"],
  "제품별 상이": ["Varies by item", "商品により異なる", "因商品而异"],
  "상품·리필 중량별 상이": ["Varies by item and refill weight", "商品と量り売りの重さにより異なる", "因商品和补充重量而异"],
  "행사별 무료 또는 유료": ["Free or paid, by event", "イベントにより無料または有料", "因活动免费或收费"],
  "전시별 관람료 문의": ["Ask for exhibition fees", "展示ごとの観覧料は要問い合わせ", "各展览票价请咨询"],
  "전시별 상이": ["Varies by exhibition", "展示により異なる", "因展览而异"],
  "전시별 확인": ["Check each exhibition", "展示ごとに要確認", "请确认各展览"],
  "도서·행사별 상이": ["Varies by book and event", "本・イベントにより異なる", "因图书和活动而异"],
  "상품·카페 별도": ["Items and café priced separately", "商品・カフェは別料金", "商品和咖啡馆另计"],
  "식당·인분별 상이": ["Varies by restaurant and portion", "店と人数分により異なる", "因餐厅和份量而异"],
  "엽서 별도": ["postcard extra", "はがきは別料金", "明信片另付"],
  "매장 확인": ["check in store", "店舗で要確認", "请到店确认"],
  "규격 확인": ["check the size", "サイズは要確認", "请确认尺寸"],
  "감면 별도": ["discounts available", "割引あり", "另有优惠"],
};

const products: Record<string, Text> = {
  "전망대 성인": ["Observatory, adult", "展望台 大人", "展望台成人票"],
  "대인 왕복": ["Adult round trip", "大人 往復", "成人往返"],
  "남산왕돈까스": ["Namsan king pork cutlet", "南山ワンとんかつ", "南山王炸猪排"],
  "한우 육회 비빔밥": ["Hanwoo beef tartare bibimbap", "韓牛ユッケビビンバ", "韩牛生拌牛肉拌饭"],
  "더백버거": ["The 100 Burger", "ザ・ベクバーガー", "The 100 汉堡"],
  "우동샐러드": ["Udon salad", "うどんサラダ", "乌冬沙拉"],
  "차돌박이 150g": ["Beef brisket 150g", "チャドルバギ（牛バラ）150g", "牛胸肉 150g"],
  "잔치국수": ["Janchi-guksu (warm noodle soup)", "チャンチグクス", "宴会面"],
  "아메리카노": ["Americano", "アメリカーノ", "美式咖啡"],
  "아메리카노 R": ["Americano (R)", "アメリカーノ R", "美式咖啡 R"],
  "숏 카푸치노": ["Short cappuccino", "ショートカプチーノ", "小杯卡布奇诺"],
  "초코타자기": ["Choco Tajagi", "チョコタジャギ", "巧克力打字机"],
  "모나카": ["Monaka", "モナカ", "冰淇淋最中"],
  "소금언덕": ["Salt Hill", "塩の丘", "盐之丘"],
  "베이컨 김치 필라프": ["Bacon kimchi pilaf", "ベーコンキムチピラフ", "培根泡菜炒饭"],
  "감자탕 백반": ["Gamjatang set meal", "カムジャタン定食", "土豆脊骨汤套餐"],
  "오리지널 고추튀김": ["Original fried stuffed chili", "オリジナル唐辛子の天ぷら", "原味炸辣椒"],
  "닭강정 컵": ["Sweet fried chicken, cup", "タッカンジョン カップ", "甜辣炸鸡（杯）"],
  "피자치즈": ["Pizza cheese croquette", "ピザチーズ", "披萨芝士"],
  "히레카츠정식": ["Hire cutlet set", "ヒレカツ定食", "小里脊炸猪排套餐"],
  "잠봉뵈르": ["Jambon-beurre", "ジャンボンブール", "火腿黄油三明治"],
  "씨앗호떡": ["Seed hotteok", "シアッホットク", "果仁糖饼"],
  "얼그레이 크림빵": ["Earl Grey cream bread", "アールグレイクリームパン", "伯爵茶奶油面包"],
  "두 가지 맛": ["Two flavors", "2 種類の味", "两种口味"],
  "밤모스": ["Bam-moss (chestnut) bagel", "バムモス（栗）", "栗子Bam-moss"],
  "플랫캬라멜": ["Flat caramel", "フラットキャラメル", "焦糖馥芮白"],
  "카페오레": ["Café au lait", "カフェオレ", "欧蕾咖啡"],
  "즉석우동": ["Instant-cooked udon", "即席うどん", "现煮乌冬"],
  "성인": ["Adult", "大人", "成人"],
  "1인": ["Per person", "1 人", "每人"],
  "매운 소곱창 쌀국수": ["Spicy beef intestine rice noodles", "辛い牛ホルモンの米麺", "辣牛小肠米粉"],
  "등심돈카츠": ["Pork loin cutlet", "ロースとんかつ", "大里脊炸猪排"],
  "아보카도 버거 세트": ["Avocado burger set", "アボカドバーガーセット", "牛油果汉堡套餐"],
  "전통 갈비탕": ["Traditional galbitang", "伝統カルビタン", "传统牛排骨汤"],
  "플레인 베이글": ["Plain bagel", "プレーンベーグル", "原味贝果"],
  "피크 케이크": ["Peak cake", "ピークケーキ", "Peak蛋糕"],
  "빨미까레": ["Palmier carré", "パルミエカレ", "蝴蝶酥"],
  "카멜커피": ["Camel Coffee", "キャメルコーヒー", "Camel咖啡"],
  "일반 성인": ["Regular adult", "一般 大人", "普通成人"],
  "뼈 숯불구이 소": ["Charcoal-grilled pork bone (S)", "骨付き炭火焼き 小", "炭烤脊骨（小）"],
  "감자국 식사": ["Gamjaguk meal", "カムジャグク定食", "土豆脊骨汤饭"],
  "소갈비": ["Beef galbi", "牛カルビ", "牛排骨"],
  "투뿔육회 묵은지말이": ["Beef tartare in aged kimchi rolls", "ユッケの熟成キムチ巻き", "陈年泡菜卷生拌牛肉"],
  "납작불고기 솥밥": ["Flat bulgogi pot rice", "平たいプルコギの釜飯", "烤肉锅饭"],
  "다락 오므라이스": ["Darak omurice", "タラクオムライス", "Darak蛋包饭"],
  "다락오므라이스": ["Darak omurice", "タラクオムライス", "Darak蛋包饭"],
  "족발 중": ["Jokbal (M)", "チョッパル 中", "猪蹄（中）"],
  "발사믹 꿔바로우": ["Balsamic sweet-and-sour pork", "バルサミコのクォバロウ", "黑醋锅包肉"],
  "브륄레 휘낭시에": ["Brûlée financier", "ブリュレフィナンシェ", "焦糖费南雪"],
  "평양냉면": ["Pyongyang cold noodles", "平壌冷麺", "平壤冷面"],
  "냉면": ["Cold noodles", "冷麺", "冷面"],
  "양념소갈비 250g": ["Marinated beef galbi 250g", "味付け牛カルビ 250g", "调味牛排骨 250g"],
  "순대국밥 보통": ["Sundae rice soup (regular)", "スンデクッパ 並", "米肠汤饭（普通）"],
  "점심 김치찌개": ["Lunch kimchi stew", "ランチのキムチチゲ", "午餐泡菜汤"],
  "칼국수": ["Kalguksu (knife-cut noodles)", "カルグクス", "刀切面"],
  "평일 점심": ["Weekday lunch", "平日ランチ", "平日午餐"],
  "짜장면": ["Jajangmyeon", "ジャージャー麺", "炸酱面"],
  "꿀꺽 330ml": ["Kkulkkeok beer 330ml", "クルコク 330ml", "Kkulkkeok啤酒 330ml"],
  "돼지곰탕 중": ["Pork gomtang (M)", "テジコムタン 中", "猪肉汤饭（中）"],
  "호랑이싱글라떼": ["Horangi single latte", "ホランイシングルラテ", "Horangi单份拿铁"],
  "챔프커피 8oz": ["Champ Coffee 8oz", "チャンプコーヒー 8oz", "Champ咖啡 8oz"],
  "수정과인가베": ["Sujeonggwa coffee", "水正果コーヒー", "水正果咖啡"],
  "무스 오미자": ["Omija mousse", "五味子ムース", "五味子慕斯"],
  "호두단팥": ["Walnut red bean bun", "クルミあんパン", "核桃红豆包"],
  "팥초코라떼": ["Red bean choco latte", "小豆チョコラテ", "红豆巧克力拿铁"],
  "쌍화차": ["Ssanghwacha (herbal tea)", "双和茶", "双和茶"],
  "대추차": ["Jujube tea", "ナツメ茶", "大枣茶"],
};

const word = (value: string, index: Index) => words[value]?.[index] ?? value;
const lineBuses: Record<string, string> = { "용산": "Yongsan ", "마포": "Mapo " };

function direction(value: string, index: Index): string {
  const walk = value.match(/^도보 (약 )?(\d+)분$/);
  if (walk) return [`${walk[1] ? "About " : ""}${walk[2]} min walk`, `徒歩${walk[1] ? "約" : ""}${walk[2]}分`, `步行${walk[1] ? "约" : ""}${walk[2]}分钟`][index];
  const exit = value.match(/^(.+)역 (\d+(?:-\d+)?)번출구$/);
  const station = exit && stations[exit[1]];
  if (station) return [`${station[0]} Station Exit ${exit[2]}`, `${station[1]}駅 ${exit[2]} 番出口`, `${station[2]}站 ${exit[2]} 号出口`][index];
  const stop = stops[value.replace(/ 정류장$/, "")];
  if (stop) return [`${stop[0]} stop`, `${stop[1]} 停留所`, `${stop[2]}公交站`][index];
  // 버스 번호 사이의 가운뎃점과 마을버스 이름을 읽기 쉽게 바꾼다.
  if (/^[\d가-힣A-Z·]+$/.test(value) && /\d/.test(value)) {
    const buses = value.replace(/용산|마포/g, name => lineBuses[name]).replaceAll("·", ", ");
    const gap = /^\d/.test(buses) ? "\u2009" : " ";
    return [`Bus ${buses}`, `バス${gap}${buses}`, `公交${gap}${buses}`][index];
  }
  return word(value, index);
}

export function translateDirections(text: string, index: Index): string {
  return text.trim().split(" / ").map(route => {
    const [, path, note] = route.match(/^(.*?)(?: \((.+)\))?$/) ?? [, route];
    return (path ?? route).split(" · ").map(part => direction(part, index)).join(" · ")
      + (note ? index ? `（${word(note, index)}）` : ` (${word(note, index)})` : "");
  }).join(" / ");
}

export function translatePrice(text: string, index: Index): string {
  return text.trim().split(" · ").map(part => {
    const price = part.match(/^(.+) ([\d,]+)원(부터)?$/);
    const product = price && products[price[1]];
    if (!product) return word(part, index);
    const [, , won, from] = price;
    return [`${product[0]} ${from ? "from " : ""}₩${won}`, `${product[1]} ${won} ウォン${from ? "から" : ""}`, `${product[2]} ${won} 韩元${from ? "起" : ""}`][index];
  }).join(" · ");
}
