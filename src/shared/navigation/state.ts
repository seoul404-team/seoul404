// 히스토리에만 남는 UI 선택값. 직접 접속 시에는 반드시 기본값을 사용합니다.
export type Focus = { kind: "place" | "course"; id: string };
export function mapState(kind: Focus["kind"], id: string) {
  return { focus: { kind, id } };
}
export function readFocus(state: unknown): Focus | null {
  const value = (state as { focus?: Partial<Focus> } | null)?.focus;
  if (
    !value ||
    (value.kind !== "place" && value.kind !== "course") ||
    typeof value.id !== "string" ||
    !value.id
  )
    return null;
  return { kind: value.kind, id: value.id };
}
export type CustomizeTab = "outfit" | "items" | "furniture" | "wall" | "floor";
export function customizeState(tab: CustomizeTab) {
  return { tab };
}
export function chapterState(chapterId: string) {
  return { chapterId };
}
