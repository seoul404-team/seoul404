import type { ReactElement } from "react";
import type { RouteObject } from "react-router";
import { paths, type Page } from "./paths";

export function screen(id: Page, element: ReactElement): RouteObject {
  return { id, path: paths[id], element };
}
