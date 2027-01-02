import { chapters, gameCopy, games } from "../../games";
import type { State } from "../../progress";
import { endingCopy } from "../data/copy";
import { travelerTypes } from "../data/travelerTypes";

export type Card = "box" | "tickets" | "passport" | "receipt" | "type" | "photos";

const day = /^\d{4}-\d{2}-\d{2}$/;
const localDay = (date: Date) =>
  [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");

// 입국일을 정하지 않았거나 아직 오지 않았으면 앱을 처음 연 날부터 센다.
export function travelDates(state: Pick<State, "trip" | "started">, now = new Date()) {
  const today = localDay(now);
  const opened = new Date(state.started);
  const first = Number.isNaN(opened.getTime()) ? today : localDay(opened);
  const planned = state.trip?.start ?? "";
  const start = day.test(planned) && planned <= today ? planned : first <= today ? first : today;
  const left = state.trip?.end ?? "";
  const end = day.test(left) && left >= start ? left : "";
  const until = end && end < today ? end : today;
  return { start, end, today, days: Math.round((Date.parse(until) - Date.parse(start)) / 86_400_000) + 1 };
}

export const dots = (date: string) => date.replaceAll("-", ".");
export const shortDay = (date: string) => dots(date.slice(5));

// 받침이 있으면 "이에요·이었어요", 없으면 "예요·였어요".
export function being(word: string, past = false) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  const open = code >= 0 && code < 11172 && code % 28 === 0;
  return word + (past ? open ? "였어요" : "이었어요" : open ? "예요" : "이에요");
}

export const countText = (amount: number, unit: string) => unit === "km" ? amount.toFixed(1) : Math.round(amount).toLocaleString();

const counted = ["", "한", "두", "세", "네", "다섯"];

export function makeRecap(state: State, stamps: number[], now?: Date, openAll = false) {
  const copy = endingCopy(state.language);
  const { t, index } = copy;
  const { local } = gameCopy(state.language);
  const dates = travelDates(state, now);
  const rows = games.map(game => ({ code: game.code, name: local(game.name), plays: state.plays[game.code] ?? 0 })).filter(row => row.plays > 0);
  const total = rows.reduce((sum, row) => sum + row.plays, 0);
  // 가장 많이 한 게임. 같으면 별이 많은 쪽이고, 그것도 같으면 앞 게임이다. 영수증과 유형 카드가 함께 쓴다.
  const top = rows.reduce<(typeof rows)[number] | undefined>((best, row) =>
    !best || row.plays > best.plays || (row.plays === best.plays && (state.best[row.code] ?? 0) > (state.best[best.code] ?? 0)) ? row : best,
  undefined);
  // 첫 플레이 전에는 빈 영수증과 유형 예시만 보여 준다. 가상 플레이는 만들지 않는다.
  const example = openAll && !top;
  const kind = example ? travelerTypes[0] : top && travelerTypes.find(({ code }) => code === top.code);
  const feats = top ? state.feats?.[top.code] ?? 0 : 0;
  const far = kind?.unit[0] === "m" && feats >= 1000;
  // 횟수를 세기 전에 한 게임이거나 한 번도 없었으면 판수를 보여 준다.
  const shown = kind && {
    no: kind.no, name: kind.name[index], friend: kind.friend[index],
    ...(feats ? { label: kind.label[index], amount: far ? feats / 1000 : feats, unit: far ? "km" : kind.unit[index] }
      : { label: t("plays"), amount: top?.plays ?? 0, unit: t("playUnit") }),
  };
  const traveler = shown && { ...shown, count: countText(shown.amount, shown.unit) };
  const long = dates.days === 1 ? t("day") : t("days", dates.days);
  const all = stamps.length === chapters.length;
  const cards: Card[] = ["box", "tickets", "passport", ...(traveler ? ["receipt", "type"] as const : []), "photos"];
  const words: Record<Card, { title: string; text: string }> = {
    box: { title: t("boxTitle"), text: t("boxText", long) },
    tickets: { title: t("ticketsTitle", long), text: t(dates.end ? "ticketsHome" : "ticketsLeft") },
    passport: stamps.length ? {
      title: all ? t("passportAll") : t("passportSome", index ? stamps.length : counted[stamps.length]),
      text: t(all ? "passportAllText" : "passportSomeText"),
    } : { title: t("passportNone"), text: t("passportNoneText") },
    receipt: example ? { title: t("emptyReceipt"), text: t("preview") } :
      { title: t("receiptTitle", index ? top?.name ?? "" : being(top?.name ?? "", true)), text: t("receiptText", top?.plays.toLocaleString() ?? 0) },
    type: example ? { title: t("sampleType"), text: t("preview") } : {
      title: t("typeTitle", index ? traveler?.name ?? "" : being(traveler?.name ?? "")),
      text: top && traveler ? t("typeText", top.name, traveler.label, traveler.count + traveler.unit) : "",
    },
    photos: { title: t("photos"), text: "" },
  };
  return { copy, color: state.color, dates, stamps, rows, total, traveler, cards, words };
}

// blank면 여권의 스탬프 자리를 비워 둔다. 마이에서는 PassportSheet가 그 위에 뒤집을 수 있는 스탬프를 올린다.
export type RecapData = ReturnType<typeof makeRecap> & { blank?: boolean };
