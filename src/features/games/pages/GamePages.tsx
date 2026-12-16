import { useState } from "react";
import { Form, Link, useLoaderData, useNavigation } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Page } from "../../../shared/ui/Page";
import type { Game, Run } from "../model/run";
import { RunSummary } from "../ui/RunSummary";
export function TutorialPage() {
  const game = useLoaderData<Game>();
  return (
    <Page title={game.name} back={paths.exploration}>
      <p>조작 안내 후 플레이 화면으로 이동합니다.</p>
      <Link to={href.play(game.id)}>시작하기</Link>
    </Page>
  );
}
export function PlayPage() {
  const game = useLoaderData<Game>(),
    nav = useNavigation();
  const [runId] = useState(() => crypto.randomUUID());
  const [paused, setPaused] = useState(false);
  return (
    <Page title={game.name} back={paths.exploration}>
      <p>게임 대신 판정 결과를 선택해 이동을 확인합니다.</p>
      <button onClick={() => setPaused(!paused)}>
        {paused ? "계속하기" : "일시정지"}
      </button>
      {!paused && (
        <Form method="post" replace>
          <input type="hidden" name="runId" value={runId} />
          <button name="outcome" value="win" disabled={nav.state !== "idle"}>
            성공 예시
          </button>
          <button name="outcome" value="lose" disabled={nav.state !== "idle"}>
            실패 예시
          </button>
        </Form>
      )}
    </Page>
  );
}
export function ResultPage() {
  const run = useLoaderData<Run>();
  return (
    <Page title="게임 결과" back={paths.exploration}>
      <RunSummary run={run} />
      {run.firstClear ? (
        <Link to={href.cards(run.id)}>카드 두 장 보기</Link>
      ) : (
        <Link to={href.play(run.gameId)}>다시 하기</Link>
      )}
      <Link to={paths.collection}>도감에서 보기</Link>
    </Page>
  );
}
export function CardsPage() {
  const run = useLoaderData<Run>();
  return (
    <Page title="장소와 물건 카드" back={href.result(run.id)}>
      <Link to={href.place(run.placeId)}>해금된 장소 보기</Link>
      <Link to={paths.collection}>도감에서 보기</Link>
      {run.chapterCleared ? (
        <Link to={href.chapterClear(run.chapterId)}>챕터 완료</Link>
      ) : (
        <Link to={paths.exploration}>다음 게임</Link>
      )}
    </Page>
  );
}
