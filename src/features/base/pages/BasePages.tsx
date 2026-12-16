import { Link } from "react-router";
import { Page } from "../../../shared/ui/Page";
import { paths } from "../../../shared/navigation/paths";
import { customizeState } from "../../../shared/navigation/state";
export function BasePage() {
  return (
    <Page title="포포의 기지">
      <Link to={paths.exploration}>게임하기</Link>
      <Link to={paths.customize} state={customizeState("outfit")}>
        포포 입히기
      </Link>
      <Link to={paths.customize} state={customizeState("items")}>
        물건 놓기
      </Link>
      <Link to={paths.recovery}>서울 데이터 복구</Link>
      <Link to={paths.tripDates}>여행 날짜 변경</Link>
    </Page>
  );
}
export function TripDatesPage() {
  return (
    <Page title="여행 날짜" back={paths.base}>
      <p>
        여행 날짜를 직접 편집하는 화면입니다. 데모에서는 날짜를 저장하지
        않습니다.
      </p>
    </Page>
  );
}
export function RecoveryPage() {
  return (
    <Page title="서울 데이터 복구" back={paths.base}>
      <p>데모에서는 예시 챕터 2개를 완료하면 엔딩이 열립니다.</p>
      <Link to={paths.exploration}>탐사 맵으로</Link>
      <Link to={paths.ending}>엔딩 확인</Link>
    </Page>
  );
}
