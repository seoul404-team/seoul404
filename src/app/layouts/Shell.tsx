import { usePageScroll } from "./usePageScroll";
import { NavLink, Outlet, useLocation } from "react-router";
import { useGameStore } from "../../features/progress";
import { TourScene, tourPages, WelcomeTour, welcomeCopy } from "../../features/onboarding";
import { paths, tabs } from "../../shared/navigation/paths";
import { catalogSource, usePlaces } from "../../features/places/data/catalog";

export function Shell() {
  usePlaces();
  const loc = useLocation();
  const { state } = useGameStore();
  const copy = welcomeCopy(state.language);
  const ref = usePageScroll(state.welcomeStep);
  const tabsShown =
    loc.pathname === paths.passport || tabs.some(({ page }) => paths[page] === loc.pathname);
  const tourPage =
    loc.state?.welcomeTour === true ? tourPages.find((page) => paths[page] === loc.pathname) : undefined;
  return (
    <div className="app-shell" data-touring={!!tourPage} data-catalog-source={catalogSource}>
      <main className="viewport" ref={ref}>
        {tourPage ? <TourScene page={tourPage} /> : <Outlet />}
      </main>
      {tabsShown && (
        <nav className="v-tabs" lang={copy.lang} aria-label="주 메뉴">
          {tabs.map(({ page }) => (
            <NavLink end={page !== "my"} key={page} to={paths[page]}>
              <img src={`/v8/${page}.svg`} alt="" />
              {copy.tabs[page]}
            </NavLink>
          ))}
        </nav>
      )}
      {tourPage && <WelcomeTour page={tourPage} />}
    </div>
  );
}
