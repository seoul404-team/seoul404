import { countries } from "./countries";

// Keep the original keys used by the flag sprite, stored profiles and embassy lookup.
const codes: Record<string, string> = {
  "가나": "GH",
  "과테말라": "GT",
  "그리스": "GR",
  "나이지리아": "NG",
  "남아프리카 공화국": "ZA",
  "네덜란드": "NL",
  "네팔": "NP",
  "노르웨이": "NO",
  "뉴질랜드": "NZ",
  "대만": "TW",
  "대한민국": "KR",
  "덴마크": "DK",
  "도미니카 공화국": "DO",
  "독일": "DE",
  "동티모르": "TL",
  "라트비아": "LV",
  "러시아": "RU",
  "루마니아": "RO",
  "룩셈부르크": "LU",
  "르완다": "RW",
  "리투아니아": "LT",
  "마셜 제도": "MH",
  "말레이시아": "MY",
  "멕시코": "MX",
  "몰타": "MT",
  "몽골": "MN",
  "미국": "US",
  "미얀마": "MM",
  "방글라데시": "BD",
  "베네수엘라": "VE",
  "베트남": "VN",
  "벨기에": "BE",
  "볼리비아": "BO",
  "불가리아": "BG",
  "브라질": "BR",
  "브루나이": "BN",
  "산마리노": "SM",
  "세르비아": "RS",
  "수단": "SD",
  "스리랑카": "LK",
  "스웨덴": "SE",
  "스위스": "CH",
  "스페인": "ES",
  "슬로바키아": "SK",
  "슬로베니아": "SI",
  "싱가포르": "SG",
  "아랍에미리트": "AE",
  "아르헨티나": "AR",
  "아일랜드": "IE",
  "아제르바이잔": "AZ",
  "아프가니스탄": "AF",
  "알제리": "DZ",
  "앙골라": "AO",
  "에스토니아": "EE",
  "에콰도르": "EC",
  "엘살바도르": "SV",
  "영국": "GB",
  "오만": "OM",
  "오스트레일리아": "AU",
  "오스트리아": "AT",
  "우루과이": "UY",
  "우즈베키스탄": "UZ",
  "우크라이나": "UA",
  "이스라엘": "IL",
  "이탈리아": "IT",
  "인도": "IN",
  "인도네시아": "ID",
  "일본": "JP",
  "조지아": "GE",
  "중국": "CN",
  "체코": "CZ",
  "칠레": "CL",
  "카자흐스탄": "KZ",
  "카타르": "QA",
  "캐나다": "CA",
  "케냐": "KE",
  "코스타리카": "CR",
  "코트디부아르": "CI",
  "콜롬비아": "CO",
  "크로아티아": "HR",
  "키르기스스탄": "KG",
  "타지키스탄": "TJ",
  "탄자니아": "TZ",
  "태국": "TH",
  "투르크메니스탄": "TM",
  "튀르키예": "TR",
  "파나마": "PA",
  "파라과이": "PY",
  "파키스탄": "PK",
  "파푸아뉴기니": "PG",
  "페루": "PE",
  "포르투갈": "PT",
  "폴란드": "PL",
  "프랑스": "FR",
  "핀란드": "FI",
  "필리핀": "PH",
  "헝가리": "HU",
};
const formats = new Map<string, Intl.DisplayNames>();

export function countryCode(name: string) {
  return Object.hasOwn(codes, name) ? codes[name] : undefined;
}

export function countryName(name: string, lang: string) {
  if (lang === "ko" || !codes[name] || !Intl.DisplayNames) return name;
  if (!formats.has(lang)) formats.set(lang, new Intl.DisplayNames(lang, { type: "region" }));
  return formats.get(lang)?.of(codes[name]) ?? name;
}

export function countryGroups(lang: string) {
  if (lang === "ko") return countries;
  const sorted = Object.values(countries).flat().sort((a, b) =>
    countryName(a, lang).localeCompare(countryName(b, lang), lang),
  );
  const groups: Record<string, string[]> = {};
  for (const name of sorted) {
    const key = lang === "en" ? countryName(name, lang)[0].toUpperCase() : "";
    (groups[key] ??= []).push(name);
  }
  return groups;
}
