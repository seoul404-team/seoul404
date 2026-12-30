import { staticData } from "../../../shared/api/static";
import snapshot from "../data/embassy.snapshot.json";

const initial: Record<string, string> = staticData?.phones ?? snapshot;
const checked = new Map<string, { phone: string; at: number }>();

export function embassyPhone(iso2: string): string {
  return checked.get(iso2)?.phone ?? initial[iso2];
}

export function hasFreshEmbassyPhone(iso2: string) {
  if (staticData) return true;
  const entry = checked.get(iso2);
  return entry && Date.now() - entry.at < 5 * 60_000;
}

export async function fetchEmbassyPhone(iso2: string, signal: AbortSignal): Promise<string> {
  const { getSupabase } = await import("../../../shared/api/supabase");
  signal.throwIfAborted();
  const { data, error } = await getSupabase().client
    .rpc("seoul404_embassy_contacts", { p_iso2: iso2 })
    // 공개 RPC의 main을 emergency보다, phone을 WhatsApp보다 우선한다.
    .select("purpose,channel,phone")
    .order("purpose", { ascending: false })
    .order("channel", { ascending: false })
    .limit(1)
    .abortSignal(signal)
    .maybeSingle();
  if (error) throw error;
  if (data !== null && (typeof data?.phone !== "string" || !data.phone.trim())) {
    throw new Error("Invalid embassy phone");
  }
  signal.throwIfAborted();
  // 운영 목록에 없는 국가도 CSV에서 확인한 기본 번호를 유지한다.
  const phone = data === null ? embassyPhone(iso2) : data.phone.trim();
  checked.set(iso2, { phone, at: Date.now() });
  return phone;
}
