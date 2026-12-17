const messages = {
  CONFIG: "Supabase 프로젝트 URL과 공개 키를 확인해 주세요.",
  AUTH: "로그인 상태를 확인하지 못했습니다.",
  NETWORK: "서버에 연결하지 못했습니다.",
  TIMEOUT: "서버 응답 시간이 초과되었습니다.",
  HTTP: "서버가 요청을 처리하지 못했습니다.",
  GRAPHQL: "GraphQL 요청을 처리하지 못했습니다.",
  INVALID_RESPONSE: "서버 응답 형식이 올바르지 않습니다.",
};

// 서버 원문에는 쿼리, 입력값, DB 내부 정보가 포함될 수 있습니다.
export class ApiError extends Error {
  readonly name = "ApiError";

  constructor(
    readonly code: keyof typeof messages,
    readonly status?: number,
  ) {
    super(messages[code]);
  }
}
