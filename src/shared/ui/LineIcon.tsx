const icons = import.meta.glob<string>("./icons/*.svg", {
  eager: true,
  import: "default",
  query: "?inline",
});

// V8 3455:51134 · 아이콘 · 선 (Iconify Lucide).
// 그룹으로 내보낸 SVG는 바깥 여백이 빠지므로 원본 24px 안의 경계를 복원한다.
const frame = [24, 24] as const;
const bounds = {
  store: [21.5045, 20.5, -0.5],
  pill: frame,
  search: [19.5, 19.5],
  "chevron-right": frame,
  pause: [15.5, 19.5],
  "chevron-down": frame,
  "locate-fixed": [21.5, 21.5],
  "map-pin-off": [21.5, 21.5],
  "map-pin": [17.5, 21.5],
  lock: frame,
  "lock-open": frame,
  bookmark: frame,
} as const;

export function LineIcon({ name, size = 24 }: { name: keyof typeof bounds; size?: number }) {
  const large = name === "locate-fixed" && size === 32;
  const [width, height, offset = 0] = bounds[name];
  const scale = size / 24;
  const src = icons[`./icons/${large ? "locate-fixed-32" : name}.svg`];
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
        backgroundImage: `url("${src}")`,
        backgroundSize: large ? "auto" : `${width * scale}px ${height * scale}px`,
        backgroundPosition: large ? "center" : `center ${((24 - height) / 2 + offset) * scale}px`,
        backgroundRepeat: "no-repeat",
      }}
    />
  );
}
