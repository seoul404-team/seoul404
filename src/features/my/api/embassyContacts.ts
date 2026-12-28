import snapshot from "../data/embassy.snapshot.json";

type Translation = Record<string, string>;

export type EmbassyContact = {
  purpose: "main" | "emergency";
  channel: "phone" | "WhatsApp";
  contact_type: string | null;
  label_i18n: Translation;
  phone: string;
  hours_i18n: Translation | null;
};

function isTranslation(value: unknown): value is Translation {
  return !!value && typeof value === "object" && !Array.isArray(value)
    && Object.values(value).every(text => typeof text === "string");
}

function isContact(row: unknown): row is EmbassyContact {
  if (!row || typeof row !== "object") return false;
  const contact = row as Partial<EmbassyContact>;
  return (contact.purpose === "main" || contact.purpose === "emergency")
    && (contact.channel === "phone" || contact.channel === "WhatsApp")
    && (contact.contact_type === null || typeof contact.contact_type === "string")
    && isTranslation(contact.label_i18n)
    && typeof contact.phone === "string" && !!contact.phone.trim()
    && (contact.hours_i18n === null || isTranslation(contact.hours_i18n));
}

// 공개 RPC에서 확인한 96개국의 연락처를 첫 화면에 사용한다.
const initial: Record<string, unknown> = snapshot;
const checked = new Map<string, { rows: EmbassyContact[]; at: number }>();

export function embassyContacts(iso2: string) {
  const rows = checked.get(iso2)?.rows ?? initial[iso2];
  return Array.isArray(rows) && rows.every(isContact) ? rows : undefined;
}

export function hasFreshEmbassyContacts(iso2: string) {
  const entry = checked.get(iso2);
  return entry && Date.now() - entry.at < 5 * 60_000;
}

export async function fetchEmbassyContacts(iso2: string, signal: AbortSignal): Promise<EmbassyContact[]> {
  const { getSupabase } = await import("../../../shared/api/supabase");
  signal.throwIfAborted();
  const { data, error } = await getSupabase().client
    .rpc("seoul404_embassy_contacts", { p_iso2: iso2 })
    .abortSignal(signal);
  if (error) throw error;
  if (!Array.isArray(data) || !data.every(isContact)) throw new Error("Invalid embassy response");
  signal.throwIfAborted();
  checked.set(iso2, { rows: data, at: Date.now() });
  return data;
}
