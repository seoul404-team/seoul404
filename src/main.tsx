import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import "./app/styles/index.scss";
import { createSeoulRouter } from "./app/router";

import { loadPlaces } from "./features/places/data/catalog";
import { watchPlacePhotos } from "./features/places/data/photos";

const router = createSeoulRouter();
const stopPhotoUpdates = watchPlacePhotos();
if (import.meta.hot) import.meta.hot.dispose(stopPhotoUpdates);
createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />);
void loadPlaces();
