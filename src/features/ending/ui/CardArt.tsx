import { useEffect, useRef, useState } from "react";
import { artOf, play } from "../model/drawing";
import type { Card, RecapData } from "../model/recap";

// 카드의 그림. 저장하는 이미지와 같은 코드로 그린다.
export function CardArt({ card, data, label }: { card: Card; data: RecapData; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const { width, height } = artOf(card, data);
  useEffect(() => canvas.current ? play(canvas.current, card, data, () => setReady(true)) : undefined, [card, data]);
  return <canvas ref={canvas} role="img" aria-label={label} data-ready={ready} width={width * 3} height={height * 3} />;
}
