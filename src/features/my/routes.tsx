import type { Screen } from "../../shared/navigation/screen";
import { MyPage, SettingPage, settingKeys } from "./pages/MyPages";
export const myRoutes: Screen[] = [
  { id: "my", Component: MyPage },
  ...settingKeys.map((key) => ({
    id: key,
    Component: () => <SettingPage name={key} />,
  })),
];
