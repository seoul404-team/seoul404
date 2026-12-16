import {
  replace,
  type LoaderFunctionArgs,
  type RouteObject,
} from "react-router";
import type { Screen } from "../../shared/navigation/screen";
import { paths } from "../../shared/navigation/paths";
import type { SessionApi } from "../../features/onboarding/api/session";
// 같은 URL에서의 loader와 action 모두 검사합니다. 권한은 서버에서도 검증해야 합니다.
export function guarded(screen: Screen, session: SessionApi): RouteObject {
  const { id, Component, loader, action } = screen;
  const check = async (request: Request) => {
    const landing = await session.landing(request.signal);
    if (id === "onboarding") return landing;
    return landing ? null : paths.onboarding;
  };
  return {
    id,
    path: paths[id],
    Component,
    loader: async (a: LoaderFunctionArgs) => {
      const url = new URL(a.request.url);
      if (url.search) return replace(url.pathname);
      const next = await check(a.request);
      if (next) return replace(next);
      return loader ? loader(a) : null;
    },
    action: action
      ? async (a) => {
          const next = await check(a.request);
          if (next) return replace(next);
          return action(a);
        }
      : undefined,
  };
}
