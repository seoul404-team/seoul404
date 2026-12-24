import { useCallback, useMemo } from "react";
import { useLocation, useNavigationType } from "react-router";
import type { View } from "../model/streetMap";

type MapSnapshot = { view: View; overview?: View; browsing?: boolean };
const snapshots = new Map<string, MapSnapshot>();

// 화면을 떠나도 같은 히스토리 항목의 화면 구도를 이 탭에서 복원한다.
export function useMapHistory() {
  const { key, pathname, state } = useLocation();
  const navigation = useNavigationType();
  const entry = pathname + ":" + key;
  const resumeKey = typeof state?.mapResumeKey === "string" ? state.mapResumeKey : undefined;
  const restored = useMemo(() => {
    const history = navigation === "POP" ? snapshots.get(entry) : undefined;
    return history ?? (resumeKey ? snapshots.get(pathname + ":" + resumeKey) : undefined);
  }, [entry, navigation, pathname, resumeKey]);
  const remember = useCallback((snapshot: MapSnapshot) => {
    snapshots.delete(entry);
    snapshots.set(entry, snapshot);
    if (snapshots.size > 40) snapshots.delete(snapshots.keys().next().value!);
  }, [entry]);
  return { restored, remember };
}
