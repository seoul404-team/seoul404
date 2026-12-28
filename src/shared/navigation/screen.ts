import type { ReactElement } from "react";
import type { RouteObject } from "react-router";
import { paths, type Page } from "./paths";

export function screen(id: Page, element: ReactElement): RouteObject {
  return { id, path: paths[id], element };
}

export class ScreenLoadError extends Error {
  constructor(cause: unknown, readonly startedAt: number) {
    super("Screen module failed to load", { cause });
  }
}

export function deferred(id: Page, load: () => Promise<ReactElement>): RouteObject {
  return {
    id, path: paths[id],
    lazy: async () => {
      const startedAt = performance.now();
      try {
        const element = await load();
        return { Component: () => element };
      } catch (error) {
        throw new ScreenLoadError(error, startedAt);
      }
    },
  };
}
