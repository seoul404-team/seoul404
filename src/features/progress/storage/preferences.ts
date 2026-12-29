import { isPopoBackground } from "../../../shared/assets/popo";
import type { State } from "../model/types";
import { storageKey } from "./local";

const prefix = storageKey + ":pending-settings:1:";
const fields = ["language", "country", "sound", "location", "nickname", "nicknameEdited", "color", "background", "linked", "trip"] as const;
type Field = typeof fields[number];
type Settings = Partial<Pick<State, Field>>;
type Entry = { key: string; values: Settings; onboarding: boolean };

export function isPendingSetting(key: string | null): key is string {
  return !!key && key.startsWith(prefix) && /^\d{15}-\d+-\d+$/.test(key.slice(prefix.length));
}

function valid(field: Field, value: unknown) {
  switch (field) {
    case "sound": case "location": case "nicknameEdited": return typeof value === "boolean";
    case "color": return Number.isInteger(value) && Number(value) >= 0 && Number(value) <= 4;
    case "background": return value === null || isPopoBackground(value);
    case "trip": return value === null || (!!value && typeof value === "object" &&
      "start" in value && typeof value.start === "string" && "end" in value && typeof value.end === "string");
    default: return typeof value === "string";
  }
}

export function readPendingSettings(): Entry[] {
  const entries: Entry[] = [];
  try {
    for (const key of Object.keys(localStorage).filter(isPendingSetting).sort()) {
      const values: Settings = {};
      const entry = { key, values, onboarding: false };
      entries.push(entry);
      try {
        const stored = JSON.parse(localStorage.getItem(key) ?? "null");
        entry.onboarding = stored?.onboarding === true;
        for (const field of fields) {
          const value: unknown = stored?.values?.[field];
          if (valid(field, value)) Object.assign(values, { [field]: value ?? undefined });
        }
      } catch { /* 손상된 임시 항목도 정상 저장이 끝나면 정리한다. */ }
    }
  } catch { /* 저장소가 차단된 탭은 메모리를 사용한다. */ }
  return entries;
}

export function queueSettings(patch: Partial<State>, onboarding: boolean, previous: Entry[]) {
  const values = Object.entries(patch);
  if (!values.length || !values.every(([field]) => fields.some(name => name === field))) return false;
  try {
    const last = previous.at(-1);
    const order = Math.max(Date.now(), last ? Number(last.key.slice(prefix.length, prefix.length + 15)) + 1 : 0);
    const id = crypto.getRandomValues(new Uint32Array(2)).join("-");
    const key = prefix + String(order).padStart(15, "0") + "-" + id;
    localStorage.setItem(key, JSON.stringify({ values: Object.fromEntries(values.map(([field, value]) => [field, value ?? null])), onboarding }));
    return true;
  } catch { return false; }
}

export function applySettings(state: State, entries: Entry[]): State {
  if (!entries.length) return state;
  const next = { ...state };
  for (const { values, onboarding } of entries) {
    const language = next.language;
    Object.assign(next, values);
    if (onboarding && state.onboarded) next.language = language;
  }
  return next;
}

export function clearPendingSettings(entries: Entry[]) {
  // 오래된 값부터 지워야 저장 직후 종료되더라도 마지막 값이 남아 재적용된다.
  try {
    for (const { key } of entries) localStorage.removeItem(key);
  } catch { /* 남은 값은 다음 탭에서 같은 순서로 재적용한다. */ }
}
