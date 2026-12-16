import { Link } from "react-router";
import { Page } from "../../../shared/ui/Page";
import { paths } from "../../../shared/navigation/paths";
export const settings = {
  profile: "프로필 설정",
  emergency: "긴급 연락처",
  nationality: "국적 선택",
  language: "언어 설정",
  location: "위치 설정",
  account: "계정 연결",
  intro: "시작 이야기 다시 보기",
} as const;
export type Setting = keyof typeof settings;
export const settingKeys = Object.keys(settings) as Setting[];
export function MyPage() {
  return (
    <Page title="내 여권">
      {settingKeys.map((key) => (
        <Link key={key} to={paths[key]}>
          {settings[key]}
        </Link>
      ))}
    </Page>
  );
}
export function SettingPage({ name }: { name: Setting }) {
  return (
    <Page title={settings[name]} back={paths.my}>
      <p>마이 메뉴 이동 예시입니다. 설정값을 변경하지 않습니다.</p>
      {name === "emergency" && <Link to={paths.nationality}>국적 선택</Link>}
    </Page>
  );
}
