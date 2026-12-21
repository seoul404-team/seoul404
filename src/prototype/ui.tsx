import { type ReactNode, useLayoutEffect, useRef } from "react";
import { NavLink, Outlet, useLocation, useNavigate, Link } from "react-router";
import { paths, tabs } from "../shared/navigation/paths";
import { WelcomeTour } from "./profile";

export function Header({ title, back, right }: { title: string; back: string; right?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <header className="v-header">
      <button
        type="button"
        aria-label="뒤로"
        onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(back, { replace: true }))}
      >
        <span />
      </button>
      <h1>{title}</h1>
      <div>{right}</div>
    </header>
  );
}

export function Shell() {
  const loc = useLocation();
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    ref.current?.scrollTo(0, 0);
  }, [loc.pathname]);
  const tabsShown =
    loc.pathname === "/my/passport" || tabs.some(({ page }) => paths[page] === loc.pathname);
  return (
    <div className="phone">
      <main className="viewport" ref={ref}>
        <Outlet />
      </main>
      {tabsShown && (
        <nav className="v-tabs" aria-label="주 메뉴">
          {tabs.map(({ label, page }) => (
            <NavLink end={page !== "my"} key={page} to={paths[page]}>
              <img src={`/v8/${page}.svg`} alt="" />
              {page === "my" ? "MY" : label}
            </NavLink>
          ))}
        </nav>
      )}
      <WelcomeTour />
    </div>
  );
}
export function Missing() {
  return (
    <div className="v-missing">
      <img alt="" src="/v8/wink.png" />
      <h1>여긴 아직 길이 없어요</h1>
      <Link className="v-btn" to="/discover" replace>
        서울 지도로
      </Link>
    </div>
  );
}
