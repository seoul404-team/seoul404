import { ApiError } from "./error";

type GraphqlOptions = {
  variables?: Record<string, unknown>;
  signal?: AbortSignal;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readData<T extends object>(response: Response): Promise<T> {
  if (!response.ok) throw new ApiError("HTTP", response.status);
  const result: unknown = await response.json().catch((error: unknown) => {
    const code = error instanceof SyntaxError ? "INVALID_RESPONSE" : "NETWORK";
    throw new ApiError(code, response.status);
  });
  if (!isObject(result)) throw new ApiError("INVALID_RESPONSE", response.status);
  const { errors, data } = result;
  if (errors !== undefined && !Array.isArray(errors)) {
    throw new ApiError("INVALID_RESPONSE", response.status);
  }
  // 일부 필드만 성공한 경우에도 불완전한 데이터를 화면에 전달하지 않습니다.
  if (errors?.length) throw new ApiError("GRAPHQL", response.status);
  if (!isObject(data)) throw new ApiError("INVALID_RESPONSE", response.status);
  return data as T;
}

async function send<T extends object>(body: string, signal: AbortSignal) {
  // 장소 스냅샷으로 그리는 첫 화면이 SDK 다운로드를 기다리지 않게 한다.
  const { getSupabase } = await import("./supabase").catch(() => {
    throw new ApiError("NETWORK");
  });
  signal.throwIfAborted();
  const { client, graphqlUrl, publishableKey } = getSupabase();
  const { data, error } = await client.auth.getSession().catch(() => {
    throw new ApiError("AUTH");
  });
  if (error) throw new ApiError("AUTH");
  signal.throwIfAborted();

  const headers = new Headers({
    apikey: publishableKey,
    "Content-Type": "application/json",
  });
  if (data.session) {
    headers.set("Authorization", `Bearer ${data.session.access_token}`);
  }

  const response = await fetch(graphqlUrl, {
    method: "POST",
    headers,
    body,
    signal,
    redirect: "error",
  }).catch(() => {
    throw new ApiError("NETWORK");
  });
  return readData<T>(response);
}

export async function graphql<T extends object>(
  query: string,
  { variables, signal }: GraphqlOptions = {},
): Promise<T> {
  signal?.throwIfAborted();
  const body = JSON.stringify({ query, variables });
  const controller = new AbortController();
  const cancel = () => controller.abort(signal?.reason);
  signal?.addEventListener("abort", cancel, { once: true });
  const timeout = setTimeout(
    () => controller.abort(new ApiError("TIMEOUT")),
    15_000,
  );

  // SDK의 세션 갱신을 기다리는 동안에도 라우터가 요청을 취소할 수 있습니다.
  const aborted = new Promise<never>((_, reject) => {
    controller.signal.addEventListener(
      "abort",
      () => reject(controller.signal.reason),
      { once: true },
    );
  });
  try {
    return await Promise.race([send<T>(body, controller.signal), aborted]);
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", cancel);
  }
}
