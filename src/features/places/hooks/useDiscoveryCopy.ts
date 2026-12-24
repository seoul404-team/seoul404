import { discoveryCopy } from "../../../shared/i18n/discovery";
import { useEffect } from "react";
import { useGameStore } from "../../progress";
import { loadProse } from "../data/placeProse";

export function useDiscoveryCopy() {
  const { language } = useGameStore().state;
  // 상세를 열기 전에 장소 설명 번역을 미리 받는다.
  useEffect(() => { void loadProse(language); }, [language]);
  return discoveryCopy(language);
}
