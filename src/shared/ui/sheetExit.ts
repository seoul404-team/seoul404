import { useLayoutEffect, type RefObject } from "react";
import "./sheetExit.scss";

const motion: KeyframeAnimationOptions = { duration: 260, easing: "cubic-bezier(.4, 0, .7, 1)", fill: "forwards" };
// 시트 위로 나와 있는 그림까지 화면 밖으로 내려가게 한다.
const below = "translateY(calc(100% + 60px))";

const canMove = (element: Element) => typeof element.animate === "function" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === false;

// 끌다가 놓은 자리에서 이어서 내려가도록 지금 보이는 위치를 읽는다.
function current(element: Element) {
  const { transform } = getComputedStyle(element);
  return transform === "none" ? "translateY(0)" : transform;
}

function copy(element: HTMLElement) {
  const ghost = element.cloneNode(true) as HTMLElement;
  const copies = ghost.querySelectorAll<HTMLElement>("*");
  const scrolled: (() => void)[] = [];
  element.querySelectorAll<HTMLElement>("*").forEach((source, i) => {
    const { scrollTop, scrollLeft } = source;
    if (scrollTop || scrollLeft) scrolled.push(() => copies[i].scrollTo({ top: scrollTop, left: scrollLeft, behavior: "instant" }));
    // 캔버스는 복제해도 그림이 비어 있다.
    if (source instanceof HTMLCanvasElement && source.width && source.height) {
      (copies[i] as HTMLCanvasElement).getContext("2d")?.drawImage(source, 0, 0);
    }
  });
  ghost.inert = true;
  ghost.setAttribute("aria-hidden", "true");
  return { ghost, restoreScroll: () => scrolled.forEach(run => run()) };
}

// 화면에서 지워지는 시트의 마지막 모습만 남겨 아래로 내려 보낸다. 닫는 처리와 다음 조작은 기다리지 않는다.
// 시트를 지우기 직전에 불러야 한다. replacedBy에 맞는 시트가 같은 자리에 바로 열리면 남기지 않는다.
export function leaveSheet(sheet: HTMLElement, replacedBy?: string) {
  const parent = sheet.parentElement;
  if (!parent || !canMove(sheet)) return;
  const modal = sheet instanceof HTMLDialogElement;
  const panel = modal ? sheet.querySelector(":scope > article") : sheet;
  if (!panel || (modal && typeof sheet.showPopover !== "function")) return;
  const from = current(panel);
  const { backgroundColor } = getComputedStyle(sheet);
  const sheetTop = getComputedStyle(sheet).getPropertyValue("--sheet-top");
  const height = sheet.offsetHeight;
  const { ghost, restoreScroll } = copy(sheet);

  queueMicrotask(() => {
    // 개발 모드에서 효과만 다시 실행된 경우와 화면 전체가 바뀐 경우에는 남길 것이 없다.
    if (sheet.isConnected || !parent.isConnected) return;
    if (replacedBy && parent.querySelector(`:scope > :is(${replacedBy}):not(.sheet-exit)`)) return;
    let root = ghost;
    if (modal) {
      if (document.querySelector("dialog:modal")) return;
      // 열린 창과 같은 최상위 층에 그려야 하단 탭에 가려지지 않는다.
      root = document.createElement("div");
      root.popover = "manual";
      ghost.setAttribute("open", "");
      root.append(ghost);
    } else {
      // 지도의 시트 높이 기준이 먼저 바뀌어도 닫히던 크기를 지킨다.
      Object.assign(ghost.style, { top: "auto", bottom: "0", height: height + "px" });
      ghost.style.setProperty("--sheet-top", sheetTop);
    }
    root.classList.add("sheet-exit");
    parent.append(root);
    if (modal) root.showPopover();
    restoreScroll();
    if (modal) ghost.animate([{ backgroundColor }, { backgroundColor: "transparent" }], motion);
    const moving = modal ? ghost.querySelector(":scope > article")! : ghost;
    const remove = () => root.remove();
    moving.animate([{ transform: from }, { transform: below }], motion).finished.then(remove, remove);
  });
}

export function useSheetExit(ref: RefObject<HTMLElement | null>, replacedBy?: string) {
  useLayoutEffect(() => {
    const sheet = ref.current;
    return sheet ? () => leaveSheet(sheet, replacedBy) : undefined;
  }, [ref, replacedBy]);
}

// 닫으면 화면이 바뀌는 시트는 다 내려간 뒤에 done을 부른다.
export function slideAway(sheet: HTMLElement | null, done: () => void) {
  if (!sheet || !canMove(sheet)) return done();
  const finish = () => { if (sheet.isConnected) done(); };
  sheet.animate([{ transform: current(sheet) }, { transform: below }], motion).finished.then(finish, finish);
}
