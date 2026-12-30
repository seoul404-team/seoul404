// 한글은 자모로 풀어 비교해 "강나"처럼 글자를 만드는 중에도 "강남"을 찾는다.
const letters = (text: string) => text.trim().toLowerCase().normalize("NFD");

export function searchSuggestions(query: string, words: string[], limit = 6) {
  // 마지막에 홀로 남은 자음·모음은 아직 만들지 않은 글자이므로 뺀다.
  const typed = letters(query.trim().replace(/[ㄱ-ㅣ]+$/, ""));
  if (!typed) return [];
  const found = [...new Set(words)].filter(word => letters(word).includes(typed));
  const starts = found.filter(word => letters(word).startsWith(typed));
  return [...starts, ...found.filter(word => !starts.includes(word))].slice(0, limit);
}
