import { createClient } from "@supabase/supabase-js";
import { ApiError } from "./error";

function createSupabase() {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim().replace(/\/$/, "");
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (
    !url ||
    !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) ||
    !key ||
    !/^sb_publishable_[\w-]+$/.test(key)
  ) {
    throw new ApiError("CONFIG");
  }

  return {
    client: createClient(url, key, { auth: { detectSessionInUrl: false } }),
    graphqlUrl: `${url}/graphql/v1`,
    publishableKey: key,
  };
}

let shared: ReturnType<typeof createSupabase> | undefined;

// 데모만 사용하는 경우에는 환경변수와 인증 세션이 필요 없습니다.
export function getSupabase() {
  return (shared ??= createSupabase());
}
