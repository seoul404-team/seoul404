import { expect, it } from "vitest";
import { searchSuggestions } from "./searchSuggestions";

const words = ["서울", "강남", "망원동", "망원시장", "강남 소품샵", "뉴강남", "Gangnam", "강남"];

it("글자를 만드는 중에도 추천하고 앞에서 시작하는 말을 먼저 보여 준다", () => {
  for (const typing of ["강", "강ㄴ", "강나", "강남", " 강남 "]) {
    expect(searchSuggestions(typing, words)).toEqual(["강남", "강남 소품샵", "뉴강남"]);
  }
  expect(searchSuggestions("gang", words)).toEqual(["Gangnam"]);
  expect(searchSuggestions("망원", words, 1)).toEqual(["망원동"]);
});

it("입력이 없거나 자음뿐이거나 맞는 말이 없으면 비운다", () => {
  for (const typing of ["", "  ", "ㄱ", "우주여행"]) expect(searchSuggestions(typing, words)).toEqual([]);
});
