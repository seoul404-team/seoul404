import type { Place } from "../../places";
import type { MapPoints } from "../data/mapPoints";
import { minZoomFor, project, type Coordinates } from "./streetMap";
import { mapCamera, rotateGround, unrotateGround } from "./mapCamera";

export type CourseMapStop = { place: Place; point: Coordinates; number: number };

export const coursePreview = { width: 382, height: 150 };

export function courseMapStops(stops: Place[], points: MapPoints): CourseMapStop[] {
  return stops.flatMap((place, i) => {
    const point = points.get(place.id);
    return point ? [{ place, point, number: i + 1 }] : [];
  });
}

export function courseMapView(stops: CourseMapStop[], size: typeof coursePreview, top: number, bottom: number) {
  if (!stops.length) return;
  const baseZoom = 17;
  const projected = stops.map(({ point }) => {
    const { x, y } = project(point, baseZoom);
    return rotateGround(x, y);
  });
  const xs = projected.map(p => p.x);
  const ys = projected.map(p => p.y);
  const [left, right, first, last] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const camera = mapCamera(baseZoom, size);
  const far = camera.planeY(top - size.height / 2);
  const near = camera.planeY(bottom - size.height / 2);
  const fit = Math.min(1, Math.max(1, size.width - 56) * (1 - near * camera.depth) / (right - left), (near - far) / (last - first));
  const zoom = Math.max(minZoomFor(size), baseZoom + Math.floor(Math.log2(fit)));
  const scale = 2 ** (zoom - baseZoom);
  const offset = mapCamera(zoom, size).ground({ x: 0, y: (top + bottom - size.height) / 2 });
  const center = unrotateGround((left + right) / 2 * scale, (first + last) / 2 * scale);
  return { x: center.x - offset.x, y: center.y - offset.y, zoom };
}
