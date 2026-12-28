import "@fontsource-variable/noto-sans-sc";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import "./app/styles/index.scss";
import { createSeoulRouter } from "./app/router";

import { loadPlaces } from "./features/places/data/catalog";

const router = createSeoulRouter();
createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />);
void loadPlaces();
