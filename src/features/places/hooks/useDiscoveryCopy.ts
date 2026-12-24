import { discoveryCopy } from "../../../shared/i18n/discovery";
import { useGameStore } from "../../progress";

export function useDiscoveryCopy() {
  return discoveryCopy(useGameStore().state.language);
}
