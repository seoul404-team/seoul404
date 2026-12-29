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

// 문서 전체에는 이전 화면이나 미리 받는 글꼴도 들어 있다. 일반 전환에서는
// 실제로 그리는 글자와 굵기를 기준으로 확인하고, 새 다운로드를 시작하지 않는다.
function screenFontCheck(shell: HTMLElement, fonts: FontFaceSet) {
  const runs = new Map<string, { families: string[]; text: string }>();
  function add(element: Element, text: string, pseudo?: string) {
    if (!text.trim()) return;
    const style = getComputedStyle(element, pseudo);
    if (!element.getClientRects().length && style.display !== "contents") return;
    const font = `${style.fontStyle} ${style.fontWeight} 16px ${style.fontFamily}`;
    const run = runs.get(font);
    if (run) run.text += text;
    else runs.set(font, { families: style.fontFamily.split(",").map(fontName), text });
  }

  const walker = shell.ownerDocument.createTreeWalker(shell, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement) add(node.parentElement, node.textContent ?? "");
  }
  for (const input of shell.querySelectorAll("input, textarea")) {
    if (input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) {
      if (input.value) add(input, input.value);
      else add(input, input.placeholder, "::placeholder");
    }
  }
  if (!runs.size) return;
  return () => {
    const loading = new Set<string>();
    for (const face of fonts) if (face.status === "loading") loading.add(fontName(face.family));
    for (const [font, { families, text }] of runs) {
      if (families.some(family => loading.has(family)) && !fonts.check(font, text)) return false;
    }
    return true;
  };
}

function fontName(family: string) {
  return family.trim().replace(/^["']|["']$/g, "").toLowerCase();
}

// 첫 레이아웃 전에는 fonts.ready가 이미 끝난 이전 Promise일 수 있다.
// 실제 화면에서 쓰는 글꼴만 요청하도록 레이아웃을 먼저 계산한다.
export function settleScreenFonts(shell: HTMLElement, initial = true, onReady?: () => void) {
  const fonts = shell.ownerDocument.fonts;
  if (!fonts) return onReady?.();

  delete shell.dataset.fontsFallback;
  // 준비된 글꼴로 이동할 때는 탭과 기존 화면을 한 프레임도 가리지 않는다.
  let readyForText: (() => boolean) | undefined;
  if (!initial) {
    void shell.offsetHeight;
    if (fonts.status === "loaded") return onReady?.();
    readyForText = screenFontCheck(shell, fonts);
    if (readyForText?.()) return onReady?.();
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
    if (readyForText) {
      const check = readyForText;
      const fontSettled = () => { if (waiting && check()) reveal(); };
      for (const face of fonts) {
        if (face.status === "loading") void face.loaded.then(fontSettled, fontSettled);
      }
    }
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
