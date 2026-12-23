import type { MapPoints } from "./mapPoints";

export const hiddenPinLabel = "숨은 명소";

// 장소 좌표 검증표의 숨은 명소와 창경궁로5길·5나길의 대표 지점만 포함한다.
export const hiddenPreviewPoints: MapPoints = new Map([
  ["cliff", { lat: 37.54742, lng: 126.98395 }],
  ["ilmi", { lat: 37.5461462, lng: 126.9782621 }],
  ["jamdubong", { lat: 37.55433, lng: 126.98536 }],
  ["dasan", { lat: 37.555503, lng: 127.0064093 }],
  ["lp", { lat: 37.5606673, lng: 126.9818457 }],
  ["jinsoa", { lat: 37.5505793, lng: 126.9789964 }],
  ["mangwon-24", { lat: 37.5578862, lng: 126.9051025 }],
  ["mangwon-25", { lat: 37.5542508, lng: 126.911149 }],
  ["mangwon-26", { lat: 37.5546557, lng: 126.9032488 }],
  ["riverside", { lat: 37.5498786, lng: 126.904549 }],
  ["mangwon-28", { lat: 37.5512284, lng: 126.9023482 }],
  ["night", { lat: 37.5557882, lng: 126.8939561 }],
  ["gangnam-20", { lat: 37.524071, lng: 127.032811 }],
  ["gangnam-21", { lat: 37.4978859, lng: 127.0329082 }],
  ["gangnam-22", { lat: 37.4961926, lng: 127.0309058 }],
  ["gangnam-23", { lat: 37.5160551, lng: 127.0343819 }],
  ["gangnam-24", { lat: 37.47639, lng: 127.04167 }],
  ["gangnam-25", { lat: 37.5060897, lng: 127.0479791 }],
  ["seongsu-26", { lat: 37.54827, lng: 127.02955 }],
  ["seongsu-27", { lat: 37.5455245, lng: 127.051091 }],
  ["seongsu-28", { lat: 37.5384827, lng: 127.0428162 }],
  ["seongsu-29", { lat: 37.5436, lng: 127.05374 }],
  ["popup", { lat: 37.5415193, lng: 127.060816 }],
  ["seongsu-31", { lat: 37.5532052, lng: 127.0676305 }],
  ["euljiro-28", { lat: 37.5688551, lng: 126.9952774 }],
  ["euljiro-29", { lat: 37.5683392, lng: 126.9953132 }],
  ["euljiro-30", { lat: 37.5672078, lng: 126.9977764 }],
  ["euljiro-31", { lat: 37.5677864, lng: 126.9969019 }],
  ["euljiro-32", { lat: 37.5677361, lng: 126.9965929 }],
  ["euljiro-33", { lat: 37.5772145, lng: 127.0050943 }],
  ["euljiro-34", { lat: 37.5736732, lng: 126.9894157 }],
  ["euljiro-35", { lat: 37.562132, lng: 126.9822389 }],
]);

export function hasHiddenMapPoint(id: string) {
  return hiddenPreviewPoints.has(id);
}
