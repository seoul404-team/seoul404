import { Link } from "react-router";
import { Page } from "../../../shared/ui/Page";
import { paths } from "../../../shared/navigation/paths";
export function EndingPage() {
  return (
    <Page title="서울 데이터 복구 완료">
      <Link to={paths.recap}>내 기록 돌아보기</Link>
      <Link to={paths.base}>이어하기</Link>
    </Page>
  );
}
export function RecapPage() {
  return (
    <Page title="내 기록" back={paths.ending}>
      <Link to={paths.share}>공유 카드 미리보기</Link>
      <Link to={paths.base}>기지로</Link>
    </Page>
  );
}
export function SharePage() {
  return (
    <Page title="공유 카드" back={paths.recap}>
      <p>카드 미리보기 경로입니다. 외부로 전송되는 데이터는 없습니다.</p>
    </Page>
  );
}
