import type { ComponentType } from "react";
import type { LoaderFunctionArgs, ActionFunctionArgs } from "react-router";
import type { Page } from "./paths";
export type Screen = {
  id: Page;
  Component: ComponentType;
  loader?: (args: LoaderFunctionArgs) => unknown;
  action?: (args: ActionFunctionArgs) => unknown;
};
export function required<T>(data: T | null | undefined): T {
  if (data == null) throw new Response("Not Found", { status: 404 });
  return data;
}
