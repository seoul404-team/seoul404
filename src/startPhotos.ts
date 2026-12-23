import { initialDiscoveryPins } from "./features/discover";
import { canPrefetch } from "./features/places/data/photoIntent";
import { watchPlacePhotos } from "./features/places/data/photos";
import { paths } from "./shared/navigation/paths";

const start = location.pathname;
const prepareMap = start === "/" || start === paths.onboarding || start === paths.discover;
const stopPhotoUpdates = watchPlacePhotos(prepareMap && canPrefetch() ? initialDiscoveryPins() : []);
if (import.meta.hot) import.meta.hot.dispose(stopPhotoUpdates);
