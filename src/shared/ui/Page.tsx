import { Link } from "react-router";
import type { ReactNode } from "react";
export function Page({
  title,
  back,
  children,
}: {
  title: string;
  back?: string;
  children: ReactNode;
}) {
  return (
    <section>
      {back && (
        <Link className="back" to={back}>
          ← 상위 화면
        </Link>
      )}
      <h1>{title}</h1>
      {children}
    </section>
  );
}
