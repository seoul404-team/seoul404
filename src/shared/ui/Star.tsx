// Figma '별 도트 · C'는 크기마다 도트를 따로 찍은 그림이다. 자리의 크기에 맞는 원본을 쓴다.
// 24px 이상은 큰 별(24칸)을 쓰고, 더 작아도 detailed면 큰 별을 줄여 쓴다.
const sources = {
  16: { won: "star-16", empty: "empty-18" },
  18: { won: "star-18", empty: "empty-18" },
  22: { won: "star-22", empty: "empty-22" },
  24: { won: "star-48", empty: "empty-48" },
  48: { won: "star-48", empty: "empty-48" },
  36: { won: "star-48", empty: "empty-48" },
  38: { won: "star-48", empty: "empty-48" },
};

type Props = { size: keyof typeof sources; won?: boolean; detailed?: boolean; alt?: string };

export function Star({ size, won = true, detailed, alt = "" }: Props) {
  return (
    <img
      className="v-star"
      src={`/v8/stars/${sources[detailed ? 48 : size][won ? "won" : "empty"]}.svg`}
      width={size}
      height={size}
      alt={alt}
    />
  );
}
