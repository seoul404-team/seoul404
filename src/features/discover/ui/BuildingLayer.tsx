import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { buildingTiles, drawCity, loadBuildings } from "../model/buildings";
import { districtSilhouette } from "../model/districtOutline";
import type { MapPaintSize, View } from "../model/streetMap";

type Tile = Awaited<ReturnType<typeof loadBuildings>>;

export function BuildingLayer({ view, size }: { view: View; size: MapPaintSize }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cache = useRef(new Map<string, Tile>());
  const pending = useRef(new Map<string, AbortController>());
  const [revision, refresh] = useState(0);
  const keys = buildingTiles(view, size).join(" ");
  const selected = keys ? keys.split(" ") : [];
  useEffect(() => {
    const ids = keys ? keys.split(" ") : [];
    // 화면 안에 필요한 타일이 12장이 넘어도 서로를 밀어내지 않는다.
    for (const key of cache.current.keys()) {
      if (cache.current.size <= 12) break;
      if (!ids.includes(key)) cache.current.delete(key);
    }
    // 확대 중에도 화면에 남아 있는 타일은 내려받던 요청을 계속 사용한다.
    for (const [id, request] of pending.current) {
      if (ids.includes(id)) continue;
      request.abort();
      pending.current.delete(id);
    }
    for (const id of ids) {
      if (cache.current.has(id) || pending.current.has(id)) continue;
      const request = new AbortController();
      pending.current.set(id, request);
      loadBuildings(id, request.signal).then(tile => {
        if (request.signal.aborted) return;
        cache.current.set(id, tile);
        refresh(value => value + 1);
      }).catch(() => {
        // 건물 정보가 없거나 지도를 벗어나면 기존 도로 지도를 그대로 쓴다.
      }).finally(() => {
        if (!request.signal.aborted) pending.current.delete(id);
      });
    }
  }, [keys]);
  useEffect(() => () => {
    for (const request of pending.current.values()) request.abort();
    pending.current.clear();
  }, []);

  const active = selected.flatMap(id => {
    const tile = cache.current.get(id);
    return tile ? [tile] : [];
  });
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const height = size.height + (size.extraBottom ?? 0);
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size.width, height);
    // 바닥 타일의 외곽선은 건물에 가려지므로 땅과 건물을 함께 두른 선을 맨 위에 그린다.
    const silhouette = districtSilhouette(view, size);
    drawCity(ctx, view, size, active, silhouette?.cover);
    silhouette?.draw(ctx);
  }, [view, size, revision, keys, ratio, height]);

  if (!active.length) return null;
  return <canvas aria-hidden="true" ref={ref} data-buildings={keys}
    width={Math.ceil(size.width * ratio)} height={Math.ceil(height * ratio)}
    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />;
}
