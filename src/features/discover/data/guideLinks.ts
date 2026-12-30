import { sources } from "./guideSources";
import { guides } from "./guides";

const related: Record<string, [string, string]> = {
  "metro": ["subway", "topup"],
  "subway": ["change", "transfer"],
  "bus": ["transfer", "topup"],
  "topup": ["subway", "bus"],
  "transfer": ["bus", "change"],
  "taxi": ["taxi-lost", "last-train"],
  "airport": ["arex", "luggage"],
  "arex": ["airport", "change"],
  "change": ["transfer", "last-train"],
  "last-train": ["taxi", "change"],
  "kiosk": ["bill", "card"],
  "waiting": ["book", "sim"],
  "book": ["waiting", "tour"],
  "table": ["self", "bill"],
  "self": ["table", "banchan"],
  "veg": ["bibim", "table"],
  "bibim": ["veg", "banchan"],
  "ssam": ["banchan", "self"],
  "banchan": ["self", "ssam"],
  "bill": ["card", "cash"],
  "cash": ["atm", "exchange"],
  "store": ["card", "refund"],
  "atm": ["exchange", "card"],
  "exchange": ["atm", "cash"],
  "card": ["atm", "exchange"],
  "refund": ["complaint", "card"],
  "tax": ["airport-tax", "refund"],
  "airport-tax": ["tax", "duty"],
  "duty": ["airport-tax", "luggage"],
  "complaint": ["tour", "refund"],
  "restroom": ["subway", "locker"],
  "locker": ["luggage", "station-lost"],
  "luggage": ["locker", "airport"],
  "sim": ["wifi", "router"],
  "wifi": ["sim", "router"],
  "power": ["router", "sim"],
  "trash": ["store", "tour"],
  "post": ["tour", "store"],
  "router": ["wifi", "power"],
  "tour": ["complaint", "lost"],
  "ambulance": ["emergency", "pharmacy"],
  "police": ["tour", "passport"],
  "fire": ["ambulance", "police"],
  "pharmacy": ["emergency", "ambulance"],
  "emergency": ["pharmacy", "ambulance"],
  "lost": ["station-lost", "taxi-lost"],
  "station-lost": ["lost", "lost-phone"],
  "taxi-lost": ["lost", "lost-phone"],
  "passport": ["lost", "police"],
  "lost-phone": ["lost", "sim"],
};

export function relatedGuides(id: string) {
  return (related[id] ?? []).flatMap(key => guides.filter(guide => guide.id === key));
}

const mapSearch = (term: string) => "https://map.naver.com/p/search/" + encodeURIComponent(term);
const found = "https://minwon24.police.go.kr/cvlcpt/cvlcptGdInfo.do?cvlcptId=MW-201&tab=1";

export const guideActions: Partial<Record<string, { label: string; url: string }>> = {
  restroom: { label: "주변 화장실 찾기", url: mapSearch("공중화장실") },
  topup: { label: "주변 지하철역 찾기", url: mapSearch("지하철역") },
  pharmacy: { label: "주변 약국 찾기", url: sources.pharmacy },
  lost: { label: "분실물 조회하기", url: found },
  atm: { label: "ATM 찾기", url: mapSearch("ATM") },
  exchange: { label: "환전소 찾기", url: mapSearch("환전소") },
  post: { label: "우체국 찾기", url: mapSearch("우체국") },
};
