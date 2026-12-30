import onboardingReload from "../netlify/edge-functions/onboarding-reload";

type Env = { ASSETS: { fetch(request: Request): Promise<Response> } };

export default {
  async fetch(request: Request, env: Env) {
    // 실제 파일은 Workers가 직접 제공한다. 앱 경로만 루트 문서로 연결한다.
    const { pathname } = new URL(request.url);
    if (request.method !== "GET" && request.method !== "HEAD" || /\/[^/]+\.[^/]+$/.test(pathname)) {
      return env.ASSETS.fetch(request);
    }
    const response = await env.ASSETS.fetch(new Request(new URL("/", request.url), request));
    const html = request.headers.get("accept")?.includes("text/html");
    const hardReload = request.headers.get("cache-control")?.includes("no-cache");
    if (!html || !hardReload) return response;

    // 정적 파일 응답 헤더는 읽기 전용이므로 복제한 응답에 기존 신호를 추가한다.
    return onboardingReload(request, {
      next: async () => new Response(response.body, response),
    });
  },
};
