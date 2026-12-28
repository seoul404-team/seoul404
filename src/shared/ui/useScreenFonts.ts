import { useLayoutEffect, useRef } from "react";

// 같은 URL에서 바뀌는 온보딩 장면과 언어 선택도 각각 첫 표시를 검사한다.
export function useScreenFonts(screen: string | undefined, lang: string, onReady?: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const initial = useRef(true);
  useLayoutEffect(() => {
    const first = initial.current;
    initial.current = false;
    if (!ref.current || !screen) return;
    return settleScreenFonts(ref.current, first, onReady);
  }, [screen, lang, onReady]);
  return ref;
}

// 첫 레이아웃 전에는 fonts.ready가 이미 끝난 이전 Promise일 수 있다.
// 실제 화면에서 쓰는 글꼴만 요청하도록 레이아웃을 먼저 계산한다.
export function settleScreenFonts(shell: HTMLElement, initial = true, onReady?: () => void) {
  const fonts = shell.ownerDocument.fonts;
  if (!fonts) return onReady?.();

  delete shell.dataset.fontsFallback;
  // 준비된 글꼴로 이동할 때는 탭과 기존 화면을 한 프레임도 가리지 않는다.
  if (!initial) {
    void shell.offsetHeight;
    if (fonts.status === "loaded") return onReady?.();
  }
  shell.dataset.fontsPending = "";
  let timer: number | undefined;
  let waiting = true;
  function cleanup() {
    waiting = false;
    window.cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    delete shell.dataset.fontsPending;
  }

  function reveal() {
    if (!waiting) return;
    cleanup();
    onReady?.();
  }

  // WebKit의 요청 등록과 백그라운드 탭의 첫 표시를 기다린 뒤 시간을 잰다.
  const frame = window.requestAnimationFrame(() => {
    void shell.offsetHeight;
    void fonts.ready.then(reveal, reveal);
    // 지연 시 현재 화면의 줄바꿈과 버튼 위치를 고정한다.
    timer = window.setTimeout(() => {
      shell.dataset.fontsFallback = "";
      reveal();
    }, 2500);
  });
  return () => {
    cleanup();
    delete shell.dataset.fontsFallback;
  };
}
