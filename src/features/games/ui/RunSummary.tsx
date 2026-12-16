import { resultTitle, type Run } from "../model/run";
export function RunSummary({ run }: { run: Run }) {
  return (
    <div>
      <h2>{resultTitle(run)}</h2>
      <p>이번 판의 별 · {run.stars}개</p>
    </div>
  );
}
