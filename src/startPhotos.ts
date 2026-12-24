import { watchPlacePhotos } from "./features/places/data/photos";

const stopPhotoUpdates = watchPlacePhotos();
if (import.meta.hot) import.meta.hot.dispose(stopPhotoUpdates);
