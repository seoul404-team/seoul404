import type { MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { paths } from "./paths";

type Origin = { path: string; index?: number; steps: number };

function isDiscovery(path: string) {
  return path === paths.customize || path === paths.discover || path === paths.placeList ||
    path.startsWith("/discover/districts/") || path.startsWith("/places/");
}

// PUSH 한 번마다 출발점과의 거리가 늘어난다. 결과·재도전의 REPLACE는 같은 항목이다.
export function useDiscoveryHistory() {
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  const index = window.history.state?.idx;
  const saved: Origin | undefined = state?.discoveryOrigin;
  const origin = saved && typeof saved.path === "string" && isDiscovery(saved.path) &&
    Number.isSafeInteger(saved.steps) && saved.steps > 0 &&
    (typeof index !== "number" || index - saved.steps === saved.index) ? saved : undefined;
  const next = isDiscovery(pathname)
    ? { path: pathname, index, steps: 1 }
    : origin && { ...origin, steps: origin.steps + 1 };

  function returnToDiscovery() {
    if (!origin) return false;
    void navigate(-origin.steps);
    return true;
  }
  function onReturnLink(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (returnToDiscovery()) event.preventDefault();
  }
  return { origin, next, returnToDiscovery, onReturnLink };
}
