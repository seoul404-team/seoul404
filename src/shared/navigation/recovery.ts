const recoveryKey = "seoul404:screen-recovery";

export function reloadScreen(automatic: boolean) {
  try {
    window.sessionStorage.setItem(recoveryKey, window.location.href);
  } catch {
    // 복구 표시를 저장할 수 없으면 직접 누른 재시도만 허용한다.
    if (automatic) return false;
  }
  window.location.reload();
  return true;
}

// 새 문서에서도 같은 화면이 실패하면 자동으로 다시 열지 않는다.
export function recoveringScreen() {
  try {
    const target = window.sessionStorage.getItem(recoveryKey);
    window.sessionStorage.removeItem(recoveryKey);
    return target === window.location.href;
  } catch {
    return false;
  }
}
