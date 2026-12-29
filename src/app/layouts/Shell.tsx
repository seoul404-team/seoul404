import { common, languageKey } from "../../shared/i18n";
import { useLayoutEffect, useRef, useState } from "react";
import { useScreenFonts } from "../../shared/ui/useScreenFonts";
import { usePageScroll } from "./usePageScroll";
import { NavLink, Outlet, useLocation } from "react-router";
import { UnlockToggle, useGameStore } from "../../features/progress";
import { tourPages, WelcomeTour, welcomeCopy } from "../../features/onboarding";
import { popoTheme } from "../../shared/assets/popo";
import { isFocusedMap, paths, tabs } from "../../shared/navigation/paths";
import { byId, useUnlockedPhotos } from "../../features/places";
import { catalogSource } from "../../features/places/data/catalog";

const tabIcons = import.meta.glob<string>("/public/v8/confirmed/tab-*.svg", {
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
  const { state, cleared, completed } = useGameStore();
  useUnlockedPhotos(cleared, completed > 0);
  const district = loc.pathname.match(/^\/discover\/districts\/([^/]+)/)?.[1];
  const pinId = loc.pathname.match(/^\/discover\/(?:places|map)\/([^/]+)/)?.[1];
  const guideArea = district ?? (pinId && byId(pinId)?.area) ?? loc.state?.area;
  const copy = welcomeCopy(state.language);
  // 온보딩은 URL이 그대로인 채 장면이 바뀌므로 각 장면에서 글꼴을 확인한다.
  const ownScene = loc.pathname === paths.onboarding || loc.pathname === paths.intro;
  const shell = useScreenFonts(ownScene ? undefined : loc.key, copy.lang);
  const ref = usePageScroll(state.welcomeStep);
  const activeTab = isFocusedMap(loc.pathname) ? "discover" :
    loc.pathname === paths.passport ? "my" : tabs.find(({ page }) => paths[page] === loc.pathname)?.page;
  const tourPage =
    loc.state?.welcomeTour === true ? tourPages.find((page) => paths[page] === loc.pathname) : undefined;
  return (
    <div ref={shell} className="app-shell" style={popoTheme(state.color)} lang={copy.lang} data-catalog-source={catalogSource}>
      <main className="viewport" ref={ref} inert={!!tourPage}>
        <Outlet context={state.language} />
      </main>
      {activeTab && (
        <nav className="v-tabs" lang={copy.lang} aria-label={common[languageKey(state.language)].menu}>
          <TabIndicator page={activeTab} />
          {tabs.map(({ page }) => (
            <NavLink lang={copy.lang === "ko" ? "ko" : "en"} end={page !== "my" && !(page === "discover" && activeTab === "discover")} key={page} to={paths[page]}
              state={page === "guides" ? { area: guideArea } : undefined}>
              <span className="v-tab-icon" aria-hidden="true">
                <img src={tabIcons[`/public/v8/confirmed/tab-${page}.svg`]} alt="" />
                <img src={tabIcons[`/public/v8/confirmed/tab-${page}-active.svg`]} alt="" />
              </span>
              {copy.tabs[page]}
            </NavLink>
          ))}
        </nav>
      )}
      {tourPage && <WelcomeTour page={tourPage} />}
      {!ownScene && !tourPage && <UnlockToggle />}
    </div>
  );
}
