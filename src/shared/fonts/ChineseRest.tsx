import href from "./chinese.css?url";

// 중국어를 고른 사람만 받는 예비 글꼴 목록. 화면 문구는 fonts.css에 이미 있어 기다리지 않는다.
export function ChineseRest({ lang }: { lang: string }) {
  return lang.startsWith("zh") ? <link rel="stylesheet" href={href} /> : null;
}
