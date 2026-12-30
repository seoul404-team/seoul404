import { useEffect, useMemo, useState } from "react";
import { places, usePlaces } from "../../places";
import { landmarks } from "../model/discoveryPins";
import { discoveryLayout } from "../model/discoveryLayout";
import { minZoomFor, project, seoul, tileSize, viewport, type Coordinates, type View } from "../model/streetMap";
import { hiddenPreviewPoints } from "./hiddenPoints";
import { fetchMapPoints, type MapPoints } from "./mapPoints";
import { staticData } from "../../../shared/api/static";
import { publicPoints, towerView } from "./publicPoints";
import { mapCamera, rotateGround, unrotateGround } from "../model/mapCamera";

export { publicPoints };

// 현재 화면 중심에서 1.5km 안의 공개 장소만 동네 판정에 쓴다.
// 서울 전체 보기나 등록된 동네 밖에서는 특정 동네에 귀속시키지 않는다.
export function areaAtCenter(view: View, points: MapPoints) {
  if (view.zoom <= seoul.zoom) return;
  const world = tileSize * 2 ** view.zoom;
  const pixelsPerMeter = world * Math.cosh(Math.PI * (1 - 2 * view.y / world)) / 40075016.686;
  let distance = 1500 * pixelsPerMeter;
  let area: string | undefined;
  for (const place of places) {
    if (place.game || place.visitOnHold) continue;
    const point = points.get(place.id);
    if (!point) continue;
    const { x, y } = project(point, view.zoom);
    const delta = Math.hypot(x - view.x, y - view.y);
    if (delta < distance) {
      distance = delta;
      area = place.area;
    }
  }
  return area;
}

const fixedPoints = staticData && new Map(staticData.points.map(point => [point.id, point]));

export function useDiscoveryPoints(): MapPoints {
  const catalog = usePlaces();
  const [remote, setRemote] = useState<MapPoints | undefined>(fixedPoints ?? undefined);

  useEffect(() => {
    if (fixedPoints) return;
    const request = new AbortController();
    fetchMapPoints(request.signal).then((points) => {
      if (!request.signal.aborted) setRemote(points);
    }).catch(() => {
      // 연결 불가·빈 응답·검증 실패 시 기본 좌표를 유지한다.
    });
    return () => request.abort();
  }, []);

  return useMemo(() => {
    const points = new Map<string, Coordinates>();
    for (const { id, game, visitOnHold } of catalog) {
      const fallback = game ? hiddenPreviewPoints.get(id) : publicPoints.get(id);
      const point = visitOnHold ? (game ? fallback : undefined) : remote?.get(id) ?? fallback;
      if (point) points.set(id, point);
    }
    return points;
  }, [catalog, remote]);
}

// 멀리 떨어진 한두 곳 때문에 동네 전체가 너무 작아지지 않도록
// 양 끝 10%는 초기 화면 계산에서만 제외한다. 핀은 원 좌표를 유지한다.
function extent(values: number[], trimEdges: boolean) {
  values.sort((a, b) => a - b);
  const trim = trimEdges ? Math.floor(values.length / 10) : 0;
  const low = values[trim];
  const high = values[values.length - trim - 1];
  return { center: (low + high) / 2, span: high - low };
}

// 검색창과 필터 아래부터 하단 조작부 위까지 핀을 배치한다.
function fitPins(pins: View[], size: typeof viewport, mode: "overview" | "district" | "hidden"): View {
  const trim = mode === "district";
  const ground = pins.map(pin => rotateGround(pin.x, pin.y));
  const x = extent(ground.map(pin => pin.x), trim);
  const y = extent(ground.map(pin => pin.y), trim);
  const layout = discoveryLayout(size);
  const top = (mode === "hidden" ? 212 : 185) + layout.headerOffset;
  const bottom = Math.max(top + 24, layout.collapsed - (mode === "hidden" ? 84 : 64));
  const baseZoom = pins[0].zoom;
  const camera = mapCamera(baseZoom, size);
  const first = camera.planeY(top - size.height / 2);
  const last = camera.planeY(bottom - size.height / 2);
  const fit = Math.min(1, Math.max(1, size.width - 80) * (1 - camera.depth * last) / x.span, (last - first) / y.span);
  const delta = Math.log2(fit);
  // 전체 보기에서는 다섯 권역을 담으면서도 화면 좌우의 빈 공간을 줄인다.
  const zoom = Math.max(minZoomFor(size), baseZoom + (mode === "overview" ? delta : Math.floor(delta)));
  const scale = 2 ** (zoom - baseZoom);
  const projected = mapCamera(zoom, size);
  const center = { zoom, x: x.center * scale, y: y.center * scale };
  const target = (top + bottom - size.height) / 2;
  center.y -= projected.planeY(target);
  if (mode === "overview") {
    // 원근으로 북쪽과 남쪽의 축척이 달라지므로 양쪽 대표 핀의 화면 여백을 맞춘다.
    const midY = (offset: number) => {
      const half = y.span * scale / 2;
      const a = unrotateGround(0, offset - half);
      const b = unrotateGround(0, offset + half);
      return (projected.screen(a.x, a.y).top + projected.screen(b.x, b.y).top - size.height) / 2;
    };
    let offset = y.center * scale - center.y;
    for (let i = 0; i < 4; i++) offset += (target - midY(offset)) / projected.vertical;
    center.y = y.center * scale - offset;
    const left = ground.reduce((a, b) => a.x < b.x ? a : b);
    const right = ground.reduce((a, b) => a.x > b.x ? a : b);
    const west = 1 - projected.depth * (left.y * scale - center.y);
    const east = 1 - projected.depth * (right.y * scale - center.y);
    center.x = (left.x * east + right.x * west) * scale / (west + east);
  }
  return { ...unrotateGround(center.x, center.y), zoom };
}

export function seoulOverview(points: MapPoints, size = viewport): View {
  const pins = Array.from(landmarks, id => project(points.get(id) ?? publicPoints.get(id)!, seoul.zoom));
  return fitPins(pins, size, "overview");
}

export function districtView(area: string, points: MapPoints, hiddenOnly = false, size = viewport): View {
  if (!hiddenOnly && area === "namsan" && size.width >= viewport.width && size.height >= viewport.height - 24) {
    // 남산은 북쪽의 한옥마을과 남서쪽 해방촌을 함께 담도록 타워를 중심에 둔다.
    const tower = points.get("tower");
    const park = points.get("park");
    const hanok = points.get("hanok");
    if (tower && park && hanok) {
      const anchor = project(tower, towerView.zoom);
      const offset = unrotateGround(-4, 0);
      return { ...anchor, x: anchor.x + offset.x, y: anchor.y + offset.y };
    }
  }

  const closest = 17;
  const pins = places.flatMap((place) => {
    if (place.area !== area || !!place.game !== hiddenOnly || (!hiddenOnly && place.visitOnHold)) return [];
    const point = points.get(place.id);
    return point ? [project(point, closest)] : [];
  });
  if (!pins.length) return seoul;

  return fitPins(pins, size, hiddenOnly ? "hidden" : "district");
}
