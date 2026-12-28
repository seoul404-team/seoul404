import { useEffect, useRef, useState } from "react";
import { followVideo, type Sound } from "../audio/sound";

type Props = { src: string; still: string; label: string; onEnd: () => void; sounds?: Sound[] };

// 이야기 영상. 파일에는 소리가 없고, sounds를 주면 장면에 맞춰 효과음을 낸다. 가볍고 선명한 HEVC를 먼저 쓰고, 지원하지 않는 기기는 H.264를 쓴다. 끝나면 넘어가고, 재생할 수 없는 기기에서는 그림을 2.5초 보여 준다.
export function Film({ src, still, label, onEnd, sounds }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    // 절전 모드처럼 자동 재생을 막은 경우만 실패로 본다. 화면을 떠나며 멈춘 재생은 무시한다.
    video.current?.play()?.catch((error: DOMException) => {
      if (error.name === "NotAllowedError") setFailed(true);
    });
  }, []);
  useEffect(() => {
    if (sounds && !failed && video.current) return followVideo(video.current, sounds);
  }, [sounds, failed]);
  useEffect(() => {
    if (!failed) return;
    const timer = window.setTimeout(onEnd, 2500);
    return () => window.clearTimeout(timer);
  }, [failed, onEnd]);
  if (failed) return <img src={still} alt={label} />;
  return (
    // React에서는 첫 source의 오류도 video로 올라오므로, video 자신의 오류만 실패로 본다.
    <video ref={video} aria-label={label} muted playsInline preload="auto"
      onEnded={onEnd} onError={(event) => event.target === event.currentTarget && setFailed(true)}>
      <source src={src + "-hevc.mp4"} type='video/mp4; codecs="hvc1.1.6.L120.B0"' />
      <source src={src + ".mp4"} type="video/mp4" onError={() => setFailed(true)} />
    </video>
  );
}
