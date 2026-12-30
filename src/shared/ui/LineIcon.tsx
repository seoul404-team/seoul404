const icons = import.meta.glob<string>("./icons/*.svg", {
  eager: true,
  import: "default",
  query: "?inline",
});

// V8 3455:51134 · 아이콘 · 선 (Iconify Lucide).
// 그룹으로 내보낸 SVG는 바깥 여백이 빠지므로 원본 24px 안의 경계를 복원한다.
const frame = [24, 24] as const;
const bounds = {
  search: [19.5, 19.5],
  "chevron-left": frame,
  "chevron-right": frame,
  "locate-fixed": [21.5, 21.5],
  "map-pin": [17.5, 21.5],
  lock: frame,
  "lock-open": frame,
  list: frame,
  close: frame,
  check: frame,
  plus: frame,
  minus: frame,
  undo: frame,
  dice: frame,
  external: frame,
  download: frame,
  "chevrons-left": frame,
  "chevrons-right": frame,
} as const;

// 크기는 24와 16이고, 마이 목록만 20, 페이지 번호 양쪽 화살표만 12다. 줄이면 선이 얇아지므로 20, 16, 12는 같은 굵기(1.5)로 따로 그린 "-20", "-16", "-12" 그림을 쓴다.
type Medium = "bookmark" | "flag" | "globe" | "volume" | "map-pin" | "star" | "user";
type Small = "chevron-right" | "chevron-down" | "play" | "map-pin" | "locate-fixed" | "lock" | "close" | "rotate" | "external";
type Tiny = "chevron-left" | "chevron-right";
type Props = { name: keyof typeof bounds; size?: 24 } | { name: Medium; size: 20 } | { name: Small; size: 16 } | { name: Tiny; size: 12 };

export function LineIcon({ name, size = 24 }: Props) {
  const [width, height] = size !== 24 ? [size, size] : bounds[name as keyof typeof bounds];
  const src = icons[`./icons/${name}${size !== 24 ? `-${size}` : ""}.svg`];
  return (
    <span
      aria-hidden="true"
      className="line-icon"
      data-icon={name}
      style={{
        width: size,
        height: size,
        display: "inline-block",
        flexShrink: 0,
        // 그림은 모양만 쓰고 색은 옆 글자 색을 따라간다.
        backgroundColor: "currentColor",
        maskImage: `url("${src}")`,
        maskSize: `${width}px ${height}px`,
        maskPosition: `center ${(size - height) / 2}px`,
        maskRepeat: "no-repeat",
      }}
    />
  );
}
