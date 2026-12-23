import { useLayoutEffect, useRef, useState } from "react";
import { usePageScroll } from "./usePageScroll";
import { NavLink, Outlet, useLocation } from "react-router";
import { useGameStore } from "../../features/progress";
import { TourScene, tourPages, WelcomeTour, welcomeCopy } from "../../features/onboarding";
import { isFocusedMap, paths, tabs } from "../../shared/navigation/paths";
import { byId, useUnlockedPhotos } from "../../features/places";
import { catalogSource } from "../../features/places/data/catalog";

const tabIcons = import.meta.glob<string>(["/public/v8/confirmed/tab-*.webp", "/public/v8/discovery/guide*.svg"], {
  eager: true, query: "?inline", import: "default",
});

type TabPage = (typeof tabs)[number]["page"];

function TabIndicator({ page }: { page: TabPage }) {
  const previous = useRef(page);
  const [moving, setMoving] = useState(false);

  useLayoutEffect(() => {
    if (previous.current === page) return;
    previous.current = page;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setMoving(false);
      return;
    }
    // 3732:114678 이동 240ms 후 1ms 대기. 새 탭을 누르면 정착 시점을 다시 잡는다.
    setMoving(true);
    const timer = window.setTimeout(() => setMoving(false), 241);
    return () => window.clearTimeout(timer);
  }, [page]);

  return <span className="v-tab-indicator" data-page={page} data-moving={moving} aria-hidden="true" />;
}

export function Shell() {
  const loc = useLocation();
  const { state, cleared } = useGameStore();
  useUnlockedPhotos(cleared);
  const district = loc.pathname.match(/^\/discover\/districts\/([^/]+)/)?.[1];
  const pinId = loc.pathname.match(/^\/discover\/(?:places|map)\/([^/]+)/)?.[1];
  const guideArea = district ?? (pinId && byId(pinId)?.area) ?? loc.state?.area;
  const copy = welcomeCopy(state.language);
  const ref = usePageScroll(state.welcomeStep);
  const activeTab = isFocusedMap(loc.pathname) ? "discover" :
    loc.pathname === paths.passport ? "my" : tabs.find(({ page }) => paths[page] === loc.pathname)?.page;
  const tourPage =
    loc.state?.welcomeTour === true ? tourPages.find((page) => paths[page] === loc.pathname) : undefined;
  return (
    <div className="app-shell" data-touring={!!tourPage} data-catalog-source={catalogSource}>
      <main className="viewport" ref={ref} inert={!!tourPage}>
        {tourPage && tourPage !== "discover" ? <TourScene page={tourPage} /> : <Outlet />}
      </main>
      {activeTab && (
        <nav className="v-tabs" lang={copy.lang} aria-label="주 메뉴">
          <TabIndicator page={activeTab} />
          {tabs.map(({ page }) => (
            <NavLink end={page !== "my" && !(page === "discover" && activeTab === "discover")} key={page} to={paths[page]}
              state={page === "guides" ? { area: guideArea } : undefined}>
              <span className="v-tab-icon" aria-hidden="true">
                <img src={page === "guides" ? tabIcons["/public/v8/discovery/guide.svg"] : tabIcons[`/public/v8/confirmed/tab-${page}.webp`]} alt="" />
                <img src={page === "guides" ? tabIcons["/public/v8/discovery/guide-active.svg"] : tabIcons[`/public/v8/confirmed/tab-${page}-active.webp`]} alt="" />
              </span>
              {copy.tabs[page]}
            </NavLink>
          ))}
        </nav>
      )}
      {tourPage && <WelcomeTour page={tourPage} />}
    </div>
  );
}
