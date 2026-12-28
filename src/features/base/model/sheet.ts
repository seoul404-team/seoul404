export type SheetStep = 0 | 1 | 2;
export type SheetStops = readonly [number, number, number];

// The grab bar and category row stay accessible at the lowest stop.
export function sheetStops(width:number, height:number, safeBottom:number):SheetStops {
  const closed = 100 + safeBottom;
  const expanded = height - Math.min(190, Math.round(height * .30));
  const preview = Math.max(Math.round(height * .52), Math.round(width * 486 / 430));
  const middle = Math.min(expanded - 36, Math.max(closed + 148, height - preview));
  return [closed, middle, expanded];
}

export function snapSheet(stops:SheetStops, prior:SheetStep, delta:number):SheetStep {
  if(Math.abs(delta)<5) return prior===0 ? 1 : 0;
  const height=stops[prior]+delta;
  if(height < (stops[0]+stops[1])/2) return 0;
  if(height > (stops[1]+stops[2])/2) return 2;
  return 1;
}
