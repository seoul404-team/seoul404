// Editorial references for maintenance, not shown in the app.
export const sources = {
  stopId: "https://data.seoul.go.kr/dataList/OA-15067/S/1/datasetView.do",
  busRide: "https://news.seoul.go.kr/traffic/archives/1706",
  transfer: "https://news.seoul.go.kr/traffic/transfer_discount",
  waitlist: "https://blog.catchtable.net/stories_page/best-restaurants-with-waiting-in-multiple-languages/",
  arrival: "https://news.seoul.go.kr/traffic/archives/514398",
  busStops: "https://mediahub.seoul.go.kr/archives/2013139",
  passportJapan: "https://www.kr.emb-japan.go.jp/itpr_ja/passport_02.html",
  subwayApp: "https://english.seoul.go.kr/new-subway-app-exclusive-for-foreign-residents-and-tourists/",
  "city": "https://english.seoul.go.kr/service/movement/public-transportation/",
  "rail": "https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=140660",
  "tm": "https://english.visitkorea.or.kr/public/contents/travel/KoreaTransportationGuide_enu.pdf#page=1",
  "taxi": "https://english.seoul.go.kr/service/movement/public-transportation/taxi/",
  "air": "https://airport.kr/ap_en/1503/subview.do",
  "arex": "https://english.visitkorea.or.kr/svc/contents/infoBscView.do?menuSn=469&vcontsId=140654",
  "book": "https://english.visitkorea.or.kr/svc/contents/contentsView.do?menuSn=607&vcontsId=1589778",
  "food": "https://english.visitkorea.or.kr/svc/contents/contentsView.do?menuSn=903&vcontsId=229195",
  "veg": "https://english.visitkorea.or.kr/svc/contents/infoBscView.do?vcontsId=140732",
  "culture": "https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=229195",
  "store": "https://english.visitkorea.or.kr/svc/thingsToDo/foodTrip/special_view.do?vcontsId=194464",
  "money": "https://english.visitseoul.net/Money/Money",
  "shopping": "https://english.visitkorea.or.kr/svc/contents/infoHtmlView.do?vcontsId=140734",
  "complaint": "https://english.visitkorea.or.kr/svc/contents/infoHtmlView.do?menuSn=454&vcontsId=140632",
  "tax": "https://english.visitkorea.or.kr/svc/contents/infoBscView.do?vcontsId=140736",
  "customs": "https://www.airport.kr/ap_en/1425/subview.do",
  "duty": "https://english.visitkorea.or.kr/svc/contents/contentsView.do?menuSn=213&vcontsId=140735",
  "locker": "https://english.seoul.go.kr/service/movement/public-transportation/subway-storage-facilities/",
  "comm": "https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=140041",
  "wifi": "https://english.seoul.go.kr/citywide-installation-of-3000-high-speed-free-wifi-hotspots/",
  "waste": "https://english.seoul.go.kr/wp-content/uploads/2026/05/2026-Living-in-Seoul.pdf#page=23",
  "emergency": "https://english.visitkorea.or.kr/svc/contents/infoHtmlView.do?menuSn=376&vcontsId=140042",
  "med": "https://english.visitseoul.net/medical-emergencies",
  "health": "https://english.seoul.go.kr/wp-content/uploads/2026/05/2026-Living-in-Seoul.pdf#page=62",
  "fire": "https://english.seoul.go.kr/service/living/disaster-evacuation-tips-citizens/fire-2/",
  "police": "https://minwon24.police.go.kr/cvlcpt/cvlcptGdInfo.do?cvlcptId=MW-001",
  "metroLost": "https://english.seoul.go.kr/service/movement/public-transportation/seoul-metro-lost-found-center/",
  "taxiLost": "https://news.seoul.go.kr/traffic/archives/10159",
  "embassies": "https://english.seoul.go.kr/wp-content/uploads/2026/03/seoulguidebook_eng.pdf#page=48",
  "apple": "https://support.apple.com/en-us/101593",
  "android": "https://support.google.com/accounts/answer/6160491",
  "pharmacy": "https://www.e-gen.or.kr/egen/search_pharmacy.do",
  "hospitals": "https://www.e-gen.or.kr/egen/holiday_medical.do",
  "report": "https://gov.seoul.go.kr/apc/archives/519652",
  "fare": "https://english.visitkorea.or.kr/svc/contents/infoHtmlView.do?vcontsId=140663",
  "firstAid": "https://english.seoul.go.kr/wp-content/uploads/2026/05/2026-Living-in-Seoul.pdf#page=66"
} as const;

export type Source = keyof typeof sources;
export type Copy = [ko: string, en: string, ja: string, zh: string];
export type Article = {
  id: string;
  sources: Source[];
  images: number[];
  title: Copy;
  steps: Copy[];
  tip: Copy;
};
