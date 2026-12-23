import { vi } from "vitest";

export const position = {
  coords: { latitude: 37.522321, longitude: 126.971321, accuracy: 22 },
} as GeolocationPosition;

export function mockLocation() {
  const getCurrentPosition = vi.fn<Geolocation["getCurrentPosition"]>((success) => success(position));
  const watchPosition = vi.fn<Geolocation["watchPosition"]>(() => 42);
  const clearWatch = vi.fn<Geolocation["clearWatch"]>();
  vi.stubGlobal("navigator", new Proxy(navigator, {
    get: (target, name) => name === "geolocation" ? { getCurrentPosition, watchPosition, clearWatch } : Reflect.get(target, name),
  }));
  return getCurrentPosition;
}
