import { chapters, games } from "../../games";
import type { State } from "../../progress";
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

export function makeRecap(state: State, stamps: number[], now?: Date) {
  const dates = travelDates(state, now);
  const rows = games.map(game => ({ code: game.code, name: game.name, plays: state.plays[game.code] ?? 0 })).filter(row => row.plays > 0);
  const total = rows.reduce((sum, row) => sum + row.plays, 0);
  // 가장 많이 한 게임. 같으면 별이 많은 쪽이고, 그것도 같으면 앞 게임이다. 영수증과 유형 카드가 함께 쓴다.
  const top = rows.reduce<(typeof rows)[number] | undefined>((best, row) =>
    !best || row.plays > best.plays || (row.plays === best.plays && (state.best[row.code] ?? 0) > (state.best[best.code] ?? 0)) ? row : best,
  undefined);
  const kind = top && travelerTypes.find(({ code }) => code === top.code);
  const feats = top ? state.feats?.[top.code] ?? 0 : 0;
  const far = kind?.unit === "m" && feats >= 1000;
  // 횟수를 세기 전에 한 게임이거나 한 번도 없었으면 판수를 보여 준다.
  const shown = top && kind && {
    ...kind,
    ...(feats ? { amount: far ? feats / 1000 : feats, unit: far ? "km" : kind.unit }
      : { label: "게임을 한 횟수", amount: top.plays, unit: "판" }),
  };
  const traveler = shown && { ...shown, count: countText(shown.amount, shown.unit) };
  const long = dates.days === 1 ? "하루" : dates.days + "일";
  const all = stamps.length === chapters.length;
  const cards: Card[] = ["box", "tickets", "passport", ...(traveler ? ["receipt", "type"] as const : []), "photos"];
  const words: Record<Card, { title: string; text: string }> = {
    box: { title: "포포가 상자 하나를\n남기고 갔어요", text: `${long} 동안 모은 서울이 들어 있어요` },
    tickets: {
      title: `처음 받은 승차권으로\n서울을 ${long} 여행했어요`,
      text: dates.end ? "이번엔 집에 가는 승차권을 받았어요" : "집에 가는 승차권은 아직 남아 있어요",
    },
    passport: stamps.length ? {
      title: all ? "동네 다섯 곳을\n모두 다녀왔어요" : `동네 ${counted[stamps.length]} 곳을\n다녀왔어요`,
      text: all ? "포포 여권에 스탬프 5개가 찍혔어요" : "아직 안 간 동네는 회색이에요",
    } : { title: "포포 여권이\n아직 비어 있어요", text: "동네 게임을 다 깨면 스탬프가 찍혀요" },
    receipt: { title: `제일 많이 한 건\n${being(top?.name ?? "", true)}`, text: `${top?.plays.toLocaleString() ?? 0}판이나 했어요` },
    type: { title: `당신은\n${being(traveler?.name ?? "")}`, text: top && traveler ? `${top.name}에서 ${traveler.label} ${traveler.count}${traveler.unit}` : "" },
    photos: { title: "포포네컷", text: "" },
  };
  return { dates, stamps, rows, total, traveler, cards, words };
}

export type RecapData = ReturnType<typeof makeRecap>;
