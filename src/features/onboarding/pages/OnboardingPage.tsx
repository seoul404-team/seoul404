import { Form } from "react-router";
import { Page } from "../../../shared/ui/Page";
export function OnboardingPage() {
  return (
    <Page title="어디서 시작할까요?">
      <p>
        화면 이동을 확인하는 데모입니다. 여행 날짜 입력과 첫 안내를 두 가지 시작
        방식으로 간소화했습니다.
      </p>
      <Form method="post" replace>
        <button name="dates" value="saved">
          날짜 저장 예시 · 발견으로
        </button>
        <button name="dates" value="skip">
          그냥 보기 · 기지로
        </button>
      </Form>
    </Page>
  );
}
