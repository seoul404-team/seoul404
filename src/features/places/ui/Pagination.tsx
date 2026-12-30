import { Link } from "react-router";
import { LineIcon } from "../../../shared/ui/LineIcon";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import styles from "./Pagination.module.scss";

// 앞뒤 페이지 번호를 항상 보여 준다. 좁은 화면에서도 한 줄에 들어가도록 일곱 칸까지만 둔다.
export function pageSteps(page: number, total: number): (number | "…")[] {
  const from = Math.max(1, Math.min(page - 1, total - 2));
  const near = [from, from + 1, from + 2].filter(step => step <= total);
  const last = near[near.length - 1];
  return [
    ...(from > 1 ? [1] : []), ...(from > 3 ? ["…" as const] : from === 3 ? [2] : []),
    ...near,
    ...(last < total - 2 ? ["…" as const] : last === total - 2 ? [total - 1] : []), ...(last < total ? [total] : []),
  ];
}

export function Pagination({ page, total, state }: { page: number; total: number; state: (page: number) => object }) {
  const { tr, fill } = useDiscoveryCopy();
  if (total < 2) return null;
  const arrow = (target: number, label: string, icon: "chevron-left" | "chevron-right") => target < 1 || target > total ?
    <span aria-hidden="true" data-disabled><LineIcon name={icon} size={12} /></span> :
    <Link to="." replace state={state(target)} aria-label={tr(label)}><LineIcon name={icon} size={12} /></Link>;
  return <nav className={styles.pages} aria-label={tr("페이지")}>
    {arrow(page - 1, "이전 페이지", "chevron-left")}
    {pageSteps(page, total).map((step, i) => step === "…" ? <span key={"gap" + i} aria-hidden="true">…</span> :
      <Link key={step} to="." replace state={state(step)} aria-current={step === page ? "page" : undefined}
        aria-label={fill("{}페이지", step)}>{step}</Link>)}
    {arrow(page + 1, "다음 페이지", "chevron-right")}
  </nav>;
}
