import { common, languageKey } from "../../shared/i18n";
import { useLayoutEffect, useRef, useState } from "react";
import { ChineseRest } from "../../shared/fonts/ChineseRest";
import { usePageScroll } from "./usePageScroll";
import { NavLink, Outlet, useLocation } from "react-router";
import { opensEverything, UnlockToggle, useGameStore } from "../../features/progress";
import { FreeWelcome, tourPages, WelcomeTour, welcomeCopy } from "../../features/onboarding";
import { popoTheme } from "../../shared/assets/popo";
import { paths, tabs } from "../../shared/navigation/paths";
import { useDiscoveryHistory } from "../../shared/navigation/useDiscoveryHistory";
import { useUnlockedPhotos } from "../../features/places";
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
  const [showWelcome, setShowWelcome] = useState(false);
  const { next, onReturnLink } = useDiscoveryHistory();
  const { state, opened, completed } = useGameStore();
  useUnlockedPhotos(opened, completed > 0);
  const district = loc.pathname.match(/^\/discover\/districts\/([^/]+)/)?.[1];
  const guideArea = district ?? loc.state?.area;
  const copy = welcomeCopy(state.language);
  const pathname = loc.pathname.replace(/\/+$/, "").toLowerCase();
  const ownScene = pathname === paths.onboarding || pathname === paths.intro;
  const ref = usePageScroll(state.welcomeStep);
  const activeTab = loc.pathname === paths.passport ? "my" : tabs.find(({ page }) => paths[page] === loc.pathname)?.page;
  const tourPage =
    loc.state?.welcomeTour === true ? tourPages.find((page) => paths[page] === loc.pathname) : undefined;
  return (
    <div className="app-shell" style={popoTheme(state.color)} lang={copy.lang} data-catalog-source={catalogSource}>
      <ChineseRest lang={copy.lang} />
      <main className="viewport" ref={ref} inert={!!tourPage}>
        <Outlet context={state.language} />
      </main>
      {activeTab && (
        <nav className="v-tabs" lang={copy.lang} aria-label={common[languageKey(state.language)].menu}>
          <TabIndicator page={activeTab} />
          {tabs.map(({ page }) => (
            <NavLink lang={copy.lang === "ko" ? "ko" : "en"} end={page !== "my" && !(page === "discover" && activeTab === "discover")} key={page} to={paths[page]}
              state={page === "guides" ? { area: guideArea, discoveryOrigin: next } : undefined}
              onClick={page === "discover" && activeTab === "guides" ? onReturnLink : undefined}>
              <span className="v-tab-icon" aria-hidden="true">
                <img src={tabIcons[`/public/v8/confirmed/tab-${page}.svg`]} alt="" />
                <img src={tabIcons[`/public/v8/confirmed/tab-${page}-active.svg`]} alt="" />
              </span>
              {copy.tabs[page]}
            </NavLink>
          ))}
        </nav>
      )}
      {tourPage && <WelcomeTour page={tourPage} onComplete={() => setShowWelcome(opensEverything())} />}
      {showWelcome && !tourPage && state.onboarded && (
        <FreeWelcome copy={copy.freeWelcome} close={() => setShowWelcome(false)} />
      )}
      {!ownScene && !tourPage && <UnlockToggle />}
    </div>
  );
}
