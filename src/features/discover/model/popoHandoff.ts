// 시트 위의 포포와 내 위치의 포포는 서로 다른 요소다. 한쪽이 사라진 자리를 남겨 다른 쪽이 그곳에서 이어 달리게 한다.
export type PopoHandoff = {
  // 시트 위에서 왼쪽 자리부터 걸어간 거리
  walked: number;
  // 시트의 왼쪽 자리를 기준으로 내 위치에 있던 포포의 위치와 크기, 떠난 시각
  left?: { x: number; y: number; scale: number; at: number };
};
