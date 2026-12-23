import { anchors } from "./features/discover/data/anchors";
import { canPrefetch } from "./features/places/data/photoIntent";
import { watchPlacePhotos } from "./features/places/data/photos";
import { paths } from "./shared/navigation/paths";

// 지도 진입 시 라우터와 게임 모듈이 로드되는 동안 공개 핀의 사진을 준비한다.
const start = location.pathname;
const prepareMap = start === "/" || start === paths.onboarding || start === paths.discover;
const stopPhotoUpdates = watchPlacePhotos(prepareMap && canPrefetch() ? Object.keys(anchors) : []);
if (import.meta.hot) import.meta.hot.dispose(stopPhotoUpdates);
