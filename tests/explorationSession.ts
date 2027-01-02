import { storageKey } from "../src/features/progress/storage/key";

// 잠금과 실제 보상을 검증하는 테스트에서만 스토어 초기화 전에 탐사 모드를 선택한다.
sessionStorage.setItem(storageKey + ":mode", "explore");
