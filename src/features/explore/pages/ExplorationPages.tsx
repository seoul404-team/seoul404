import { useState } from "react";
import { Link, useLoaderData, useLocation } from "react-router";
import { Page } from "../../../shared/ui/Page";
import { href, paths } from "../../../shared/navigation/paths";
import { chapterState } from "../../../shared/navigation/state";
import type { Chapter } from "../api/exploration";
type Completed = { chapter: Chapter; next?: string };
function Games({ chapter }: { chapter: Chapter }) {
  return (
    <>
      {chapter.open ? (
        chapter.games.map((g) => (
          <Link key={g.id} to={href.tutorial(g.id)}>
            {g.name}
          </Link>
        ))
      ) : (
        <p>앞 챕터를 먼저 완료해 주세요.</p>
      )}
      {chapter.cleared && (
        <Link to={href.chapterClear(chapter.id)}>챕터 완료 기록</Link>
      )}
    </>
  );
}
export function MapPage() {
  const all = useLoaderData<Chapter[]>();
  const { state } = useLocation();
  const [id, setId] = useState<string | undefined>(state?.chapterId);
  const selected =
    all.find((c) => c.id === id) ??
    all.find((c) => c.open && !c.cleared) ??
    all[0];
  return (
    <Page title="탐사 맵" back={paths.base}>
      <div className="choices">
        {all.map((c) => (
          <button
            key={c.id}
            aria-pressed={selected?.id === c.id}
            onClick={() => setId(c.id)}
          >
            {c.name}
          </button>
        ))}
      </div>
      {selected && <Games chapter={selected} />}
      <Link to={paths.gameList}>전체 게임 목록</Link>
    </Page>
  );
}
export function GameListPage() {
  const all = useLoaderData<Chapter[]>();
  return (
    <Page title="게임 목록" back={paths.exploration}>
      {all.map((c) => (
        <div key={c.id}>
          <h2>{c.name}</h2>
          <Games chapter={c} />
        </div>
      ))}
    </Page>
  );
}
export function ClearPage() {
  const { chapter } = useLoaderData<Completed>();
  return (
    <Page title={chapter.name + " 챕터 완료"} back={paths.exploration}>
      <Link to={href.comic(chapter.id)}>컷툰 보기</Link>
    </Page>
  );
}
export function ComicPage() {
  const { chapter, next } = useLoaderData<Completed>();
  return (
    <Page title={chapter.name + " 이야기"} back={paths.exploration}>
      {next ? (
        <Link to={paths.exploration} state={chapterState(next)}>
          다음 챕터
        </Link>
      ) : (
        <Link to={paths.recovery}>복구 회로 보기</Link>
      )}
    </Page>
  );
}
