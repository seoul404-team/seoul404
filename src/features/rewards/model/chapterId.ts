import { chapters } from "../../games";

const chapterIds = chapters.map((_, index) => index + 1);

// 주소에 쓰는 표기만 허용한다. Number()는 01, 1e0, 0x1까지 모두 1로 바꾼다.
export function parseChapterId(value: string | undefined) {
  return chapterIds.find((id) => String(id) === value);
}
