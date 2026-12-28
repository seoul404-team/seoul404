// 일반 문서와 정적 파일에는 실행하지 않는다. 신호가 다음 요청의 캐시에 남지 않게 한다.
export const config = {
  path: "/*",
  header: { accept: "text/html", "cache-control": "no-cache" },
};

export default async function onboardingReload(_request: Request, context: { next(): Promise<Response> }) {
  const response = await context.next();
  if (response.headers.get("content-type")?.includes("text/html")) {
    response.headers.append("Server-Timing", "seoul404-hard-reload");
    response.headers.set("Cache-Control", "no-store");
  }
  return response;
}
