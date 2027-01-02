import { useCallback, useEffect, useRef, useState } from "react";
import { validCoordinates, type Fix } from "../model/streetMap";

// origin은 내 위치를 눌러 처음 찾은 곳이다. 이 값이 바뀔 때만 포포가 새로 뛰어온다.
type GPS = { fix: Fix | undefined; origin?: Fix; following: boolean; trail: Fix[]; issue: boolean };
const off: GPS = { fix: undefined, following: false, trail: [], issue: false };

function validFix(fix: Fix) {
  return validCoordinates(fix) && Number.isFinite(fix.accuracy) && fix.accuracy >= 0;
}

export function useDiscoveryGPS() {
  const [gps, setGPS] = useState(off);
  const cancel = useRef<() => void>(undefined);
  const clear = useCallback(() => {
    cancel.current?.();
    cancel.current = undefined;
  }, []);
  useEffect(() => clear, [clear]);

  const stop = useCallback(() => {
    clear();
    setGPS(prev => prev.following ? { ...off, fix: prev.fix, origin: prev.origin } : prev);
  }, [clear]);

  const reset = useCallback(() => {
    clear();
    setGPS(off);
  }, [clear]);

  const once = useCallback((position: Fix) => {
    clear();
    setGPS(validFix(position) ? { ...off, fix: position, origin: position } : { ...off, issue: true });
  }, [clear]);

  // 위치 안내에서 사용자가 동의한 첫 좌표로만 추적을 시작한다.
  // resume이면 지도를 옮겨 멈춘 추적을 잇는 것이라 포포가 시트에서 다시 뛰어오지 않는다.
  const start = useCallback((position: Fix, resume = false) => {
    clear();
    const geo = navigator.geolocation;
    let active = true;
    let watch: number | undefined;
    let permission: PermissionStatus | undefined;
    cancel.current = () => {
      active = false;
      permission?.removeEventListener("change", checkPermission);
      if (watch !== undefined) geo.clearWatch(watch);
    };
    function failed() {
      if (!active) return;
      clear();
      setGPS({ ...off, issue: true });
    }
    function checkPermission() {
      if (permission?.state !== "granted") failed();
    }
    function moved({ coords }: GeolocationPosition) {
      const fix = { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy };
      if (!active || !validFix(fix)) return;
      setGPS(prev => ({ ...prev, fix, trail: [...prev.trail.slice(-7), fix] }));
    }
    if (!validFix(position) || !geo?.watchPosition) return failed();
    setGPS(prev => ({ ...off, fix: position, origin: resume ? prev.origin : position, following: true }));
    try {
      watch = geo.watchPosition(moved, failed, {
        enableHighAccuracy: true, maximumAge: 0, timeout: 20000,
      });
      if (!active) return geo.clearWatch(watch);
    } catch {
      return failed();
    }
    // 브라우저 설정에서 권한을 회수하면 다음 좌표 수신 전에도 위치를 지운다.
    navigator.permissions?.query({ name: "geolocation" }).then(status => {
      if (!active) return;
      permission = status;
      status.addEventListener("change", checkPermission);
      if (status.state === "denied") failed();
    }).catch(() => { /* Permissions API 미지원 시 watchPosition 오류로 처리한다. */ });
  }, [clear]);

  return { ...gps, start, once, stop, reset };
}
