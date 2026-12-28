import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { mapCamera } from "../model/mapCamera";
import { drawMapTile, tileBleed } from "../model/mapDesign";
import { atTileZoom, tileSize, visibleTiles, type MapSize, type View } from "../model/streetMap";

type TileProps = {
  id: string; x: number; y: number; zoom: number; left: number; top: number;
  onReady: (id: string, ready: boolean) => void;
  onError: (id: string) => void;
};

const Tile = memo(function Tile({ id, x, y, zoom, left, top, onReady, onError }: TileProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current!;
    const request = new AbortController();
    drawMapTile(element, x, y, zoom, request.signal).then(() => {
      if (request.signal.aborted) return;
      element.dataset.ready = "true";
      onReady(id, true);
    }, () => {
      if (!request.signal.aborted) onError(id);
    });
    return () => {
      request.abort();
      if (element.dataset.ready) onReady(id, false);
      element.width = element.height = 0;
    };
  }, [id, x, y, zoom, onReady, onError]);

  return <canvas ref={canvas} className="osm-tile" aria-hidden="true" data-tile={id}
    style={{ left: left - tileBleed, top: top - tileBleed, width: tileSize + 2 * tileBleed, height: tileSize + 2 * tileBleed }} />;
});

export function Tiles({ view, size, preview = false, fade }: { view: View; size: MapSize; preview?: boolean; fade?: string }) {
  const { tr } = useDiscoveryCopy();
  const [failed, setFailed] = useState(new Set<string>());
  const ready = useRef(new Set<string>());
  const frame = useRef<number | undefined>(undefined);
  const [loaded, setLoaded] = useState(new Set<string>());
  const zoom = Math.round(view.zoom);
  const [readyLevel, setReadyLevel] = useState<number>();
  const camera = mapCamera(view.zoom, size);
  const scale = 2 ** (view.zoom - zoom);
  const tiles = visibleTiles(atTileZoom(view, zoom), { width: size.width / scale, height: size.height / scale }, view.zoom);
  const hasError = tiles.some(({ id }) => failed.has(id));
  const pending = tiles.some(({ id }) => !loaded.has(id) && !failed.has(id));
  const layers = [{ level: zoom, scale, tiles }];
  // 줌을 여러 단계 건너뛰어도 직전에 그린 캔버스만 지면 좌표에 맞춰 재사용한다.
  if (pending && readyLevel !== undefined && readyLevel !== zoom) {
    const prev = atTileZoom(view, readyLevel);
    const ratio = 2 ** (view.zoom - readyLevel);
    const world = tileSize * 2 ** readyLevel;
    const available = Array.from(loaded).flatMap(id => {
      const [level, x, y] = id.split("/").map(Number);
      if (level !== readyLevel) return [];
      const dx = x * tileSize - prev.x;
      const left = dx - Math.round(dx / world) * world + size.width / (2 * ratio);
      const top = y * tileSize - prev.y + size.height / (2 * ratio);
      return [{ id, x, y, left, top }];
    });
    if (available.length) layers.unshift({ level: readyLevel, scale: ratio, tiles: available });
  }
  useEffect(() => {
    if (!pending) setReadyLevel(hasError ? undefined : zoom);
  }, [zoom, pending, hasError]);

  // 한 프레임 안에서 완료되는 여러 타일을 묶어 레이어를 한 번만 갱신한다.
  const markLoaded = useCallback((id: string, visible: boolean) => {
    if (visible) ready.current.add(id);
    else ready.current.delete(id);
    if (frame.current !== undefined) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = undefined;
      setLoaded(new Set(ready.current));
    });
  }, []);
  useEffect(() => () => {
    if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    frame.current = undefined;
  }, []);

  const markFailed = useCallback((id: string) => setFailed(known => new Set(known).add(id)), []);

  return (
    <>
      {/* 마스크를 타일에만 적용해 오류 안내와 재시도 버튼을 핀보다 앞에 둔다. */}
      <div style={{ position: "absolute", inset: 0, maskImage: fade, WebkitMaskImage: fade, pointerEvents: "none" }}>
        {layers.map(({ level, scale, tiles }) => {
          const origin = tiles[0];
          if (!origin) return null;
          // 타일 간 위치는 고정하고 지도 이동은 레이어의 transform 한 곳에 반영한다.
          const transform = `${camera.transform()} translate3d(${origin.left * scale}px, ${origin.top * scale}px, 0) scale(${scale})`;
          return (
            <div className="osm-tile-layer" key={level} style={{ transform }} data-zoom={view.zoom} data-tile-level={level}>
              {tiles.map(({ id, x, y, left, top }) => !failed.has(id) && (
                <Tile key={id} id={id} x={x} y={y} zoom={level} left={Math.round(left - origin.left)} top={Math.round(top - origin.top)}
                  onReady={markLoaded} onError={markFailed} />
              ))}
            </div>
          );
        })}
      </div>
      {hasError && !preview && (
        <div className="osm-issue" role="status">
          {tr("지도 일부를 불러오지 못했어요")}
          <button onClick={() => setFailed(new Set())}>{tr("다시 시도")}</button>
        </div>
      )}
    </>
  );
}
