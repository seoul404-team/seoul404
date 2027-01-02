import { bearing } from "./mapCamera";

type Orientation = { alpha: number | null; absolute: boolean; webkitCompassHeading?: number };
type Permission = { requestPermission?: () => Promise<PermissionState> };

// 기기가 향한 방위각. 북쪽이 0, 동쪽이 90이다. 방위를 모르는 기기에서는 undefined를 돌려준다.
export function headingOf({ alpha, absolute, webkitCompassHeading }: Orientation, screenAngle = 0) {
  const heading = typeof webkitCompassHeading === "number" && webkitCompassHeading >= 0 ? webkitCompassHeading :
    absolute && alpha !== null ? 360 - alpha : undefined;
  return heading === undefined ? undefined : (heading + screenAngle + 360) % 360;
}

// 지도가 북서쪽을 향해 돌아가 있으므로 화면 위쪽을 기준으로 한 각도로 바꾼다. 359도에서 0도로 넘어갈 때 한 바퀴 돌지 않게 이전 각도에 이어 붙인다.
export function screenHeading(heading: number, previous?: number) {
  const angle = heading + bearing;
  return previous === undefined ? angle : previous + ((angle - previous) % 360 + 540) % 360 - 180;
}

// 나침반이 있는 휴대폰과 태블릿에서만 방향을 쓴다.
export const hasCompass = () => "DeviceOrientationEvent" in window && window.matchMedia?.("(pointer: coarse)").matches === true;

// 허용이 필요 없는 기기는 바로 true를, iPhone은 물어본 답을 돌려준다.
export function allowCompass(): true | Promise<boolean> {
  const sensor = window.DeviceOrientationEvent as unknown as Permission;
  if (!sensor.requestPermission) return true;
  return sensor.requestPermission().then(answer => answer === "granted", () => false);
}

// 방향이 바뀔 때마다 알린다. 처음 몇 초 동안 방위를 받지 못하면 fail을 부른다.
export function watchHeading(change: (heading: number) => void, fail: () => void) {
  const type = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
  const timer = setTimeout(fail, 2500);
  function turn(event: Event) {
    const heading = headingOf(event as DeviceOrientationEvent, window.screen.orientation?.angle ?? 0);
    if (heading === undefined) return;
    clearTimeout(timer);
    change(heading);
  }
  window.addEventListener(type, turn);
  return () => {
    clearTimeout(timer);
    window.removeEventListener(type, turn);
  };
}
