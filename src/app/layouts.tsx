import {
  isRouteErrorResponse,
  Link,
  NavLink,
  Outlet,
  useLocation,
  useRouteError,
  useNavigation,
} from "react-router";
import { tabs, paths } from "../shared/navigation/paths";
export function Splash() {
  return <p role="status">서울을 불러오는 중…</p>;
}
export function AppLayout() {
  const loc = useLocation();
  const nav = useNavigation();
  return (
    <div className="shell">
      <header>
        <Link to="/">
          SEOUL<span>404</span>
        </Link>
        <small>ROUTER DEMO</small>
      </header>
      <main key={loc.pathname}>
        <code>{loc.pathname}</code>
        {nav.state !== "idle" && <Splash />}
        <Outlet />
      </main>
    </div>
  );
}
export function TabsLayout() {
  return (
    <>
      <Outlet />
      <nav aria-label="주 메뉴">
        {tabs.map((t) => (
          <NavLink key={t.page} end to={paths[t.page]}>
            {t.label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
export function NotFound() {
  return (
    <section>
      <h1>화면을 찾을 수 없습니다</h1>
      <Link to="/">처음으로</Link>
    </section>
  );
}
export function RouteError() {
  const e = useRouteError();
  return (
    <div className="shell">
      {isRouteErrorResponse(e) && e.status === 404 ? (
        <NotFound />
      ) : (
        <section>
          <h1>불러오지 못했습니다</h1>
          <button onClick={() => window.location.reload()}>다시 시도</button>
          <Link to="/">처음으로</Link>
        </section>
      )}
    </div>
  );
}
