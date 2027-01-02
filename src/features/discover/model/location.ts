import { validCoordinates, type Fix } from "./streetMap";

export type LocationIssue = "denied" | "missing" | "timeout" | "unsupported" | "insecure";

export function requestLocation(found: (fix: Fix) => void, failed: (issue: LocationIssue) => void) {
  if (window.isSecureContext === false) return failed("insecure");
  try {
    if (!navigator.geolocation) return failed("unsupported");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const { latitude: lat, longitude: lng, accuracy } = coords;
        if (!validCoordinates({ lat, lng }) || !Number.isFinite(accuracy) || accuracy < 0) {
          failed("missing");
          return;
        }
        found({ lat, lng, accuracy });
      },
      ({ code }) => failed(code === 1 ? "denied" : code === 3 ? "timeout" : "missing"),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  } catch {
    failed("denied");
  }
}

// 앱을 여는 동안 고른 위치 허용. 좌표나 선택을 저장하지 않으므로 새로고침하면 다시 물어본다.
export type LocationChoice = "once" | "follow";
let allowed: LocationChoice | undefined;
export const allowedLocation = () => allowed;
export function allowLocation(choice?: LocationChoice) {
  allowed = choice;
}
