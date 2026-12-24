import type { CSSProperties, ReactNode } from "react";
import { popoColors } from "../../../shared/assets/popo";

const palette: Record<string, string> = {
  "#": "currentColor",
  s: "var(--popo-shadow, #383737)",
  e: "#000",
  w: "#faf9fa",
  l: "var(--popo-ears, #d4fc4f)",
  r: "#c82851",
  p: "#ff6770",
  g: "#fcba3b",
  y: "#fff0a1",
  o: "#bc612d",
  t: "#117686",
  m: "#36d5b0",
  a: "#95fbea",
  // 꾸미기 확정 시안의 갓과 선글라스 색
  W: "#fff",
  K: "#141416",
  L: "#d4fc4f",
  H: "#636366",
  B: "#48484a",
};

// 같은 색의 도트를 하나의 SVG 경로로 묶어 두고 방향을 바꿀 때 재사용합니다.
function sprite(x: number, y: number, pixels: string, scale = 1) {
  const paths: Record<string, string> = {};
  pixels
    .trim()
    .split("\n")
    .forEach((row, i) => {
      for (const match of row.trim().matchAll(/([^.])\1*/g)) {
        const [run, key] = match;
        const width = run.length * scale;
        paths[key] =
          (paths[key] ?? "") +
          `M${x + match.index * scale} ${y + i * scale}h${width}v${scale}h-${width}Z`;
      }
    });
  return Object.entries(paths).map(([key, d]) => <path key={key} fill={palette[key]} d={d} />);
}

// V8 프로필의 앉은 포포를 기준으로 정면부터 왼쪽을 거쳐 뒷모습까지 그립니다.
// 옷과 장신구는 몸체 도트의 절반 단위로 맞춥니다.
const poseRows: [x: number, rows: string][] = [
  [
    8,
    `
    .###......###
    .#ll#....#ll#
    .#ll######ll#
    .############
    .##www##www##
    .#weeewwweew#
    ##weeewweeew##
    ##weeewweeew##
    ##weeewweeew##
    .##www##www##
    ..##########
    ..##########
    ..##########
    .############.##
    .####s##s#######
    .####s##ss######
    ..###s##ss#####
  `,
  ],
  [
    6,
    `
    .##......###
    .#l#....#ll#
    .#l######ll#
    .###########
    .#ww#www#####
    #weewweeew###
    #weewweeew####
    #weewweeew####
    #weewweeew###
    .#ww#www#####
    ..##########
    ..##########
    ..###########
    ..############.##
    ..##s##s#########
    ..##s##ss#######
    ..##s##ss######
  `,
  ],
  [
    5,
    `
    .....###
    ....#ll#
    ...##ll#
    ..########
    .#www#####
    #weeew#####
    #weeew#####
    #weeew#####
    #weeew######
    .#www########
    ..###########
    ..############
    ..#############
    ..#############..##
    ...#s##########.###
    ...#s#s###########
    ...#s#s##########
  `,
  ],
  [
    4,
    `
    .##......###
    .#s#....#ss#
    .#s######ss#
    .###########
    .############
    #w###########
    #w############
    #w############
    #w###########
    .############
    ..##########
    ..###########
    ..############
    ..#############.##
    ..##s###ss########
    ..#s###s##########
    ..######ssss#####
  `,
  ],
  [
    8,
    `
    .###......###
    .#ss#....#ss#
    .#ss######ss#
    .############
    .############
    .############
    ##############
    ##############
    ##############
    .############
    ..##########
    ..##########
    ..##########
    .############.##
    .#####ss########
    .####s##########
    ..####sssss####
  `,
  ],
];
const poses = poseRows.map(([x, rows]) => sprite(x, 10, rows, 2));
// 선글라스 아래로 눈이 비치지 않게 한다.
const shaded = poseRows.map(([x, rows]) => sprite(x, 10, rows.replace(/[we]/g, "#"), 2));

// 꾸미기 확정 시안 3750:30144. 둥근 갓이라 어느 방향에서도 같은 모양을 쓴다.
const gat = [22, 19, 17, 18, 22].map((center) =>
  sprite(
    center - 14.5,
    0,
    `
    ...........KKKKKKK...........
    ...........KHKKKKK...........
    ...........KHKKKKK...........
    ...........KHKKKKK...........
    ..........KHKKKKKKK..........
    ..........KHKKKKKKK..........
    ..........KHKKKKKKK..........
    ..........KHKKKKKKK..........
    ..........KHKKKKKKK..........
    ..........KKKKKKKKK..........
    ..........KKKKKKKKK..........
    ..........BBBBBBBBB..........
    ......KKKKKKKKKKKKKKKKK......
    .KHHHHHHKKKKKKKKKKKKKKKKKKKK.
    KKKKKKKKKKKKKKKKKKKKKKKKKKKKK
    .KKKKKKKKKKKKKKKKKKKKKKKKKKK.
    ......KKKKKKKKKKKKKKKKK......`,
  ),
);

const knot = `
  ..ggg
  .yg.gy
  .g...g
  ..ggg
  .ttmtt
  .mawam
  .ttmtt
  ..gyg
  .rprpr
  .rprpr
  .rprpr
  rrprprr
`;
const norigae = [
  <>
    {sprite(
      12,
      30,
      `ggy..............ygg
    ..gggy........yggg
    .....gggyyygygg`,
    )}
    {sprite(19, 32, knot)}
  </>,
  <>
    {sprite(
      10,
      30,
      `gg.............yggg
    .ggg.......ygggg
    ...ggyyggggg`,
    )}
    {sprite(12, 32, knot)}
  </>,
  <>
    {sprite(
      8,
      30,
      `ggy............ygg
    ..gg.....ygggggg
    ....gggggg`,
    )}
    {sprite(5, 32, knot)}
  </>,
  sprite(
    8,
    30,
    `gy..............yggg
    .gggy......yggggg
    ....gggggggg`,
  ),
  sprite(
    12,
    30,
    `ggy..............ygg
    ..gggy........yggg
    .....gggggggggg`,
  ),
];

// 외계인 선글라스. 정면은 확정 시안 3750:30103의 도트와 착용 위치 그대로이고, 옆모습은 같은 렌즈로 맞췄다.
const lens = 4 / 3;
const glasses = [
  sprite(
    10,
    18,
    `
    WWW............WWW
    WKKWW........WWKKW
    WKLKKWW....WWKKLKW
    WKKKKKKW..WKKKKKKW
    .WKKKKKWWWWKKKKKW.
    ..WKKKKW..WKKKKW..
    ...WKKWW..WWKKW...
    ....WW......WW....`,
    lens,
  ),
  sprite(
    5,
    18,
    `
    WW..........WWW
    WKW.......WWKKW
    WLKW....WWKKLKW
    WKKKW..WKKKKKKW
    .WKKWWWWKKKKKW.
    .WKKW..WKKKKW..
    ..WWW..WWKKW...
    .........WW....`,
    lens,
  ),
  sprite(
    5,
    18,
    `
    .....WWW
    ...WWKKW
    .WWKKLKW
    WKKKKKKW
    WKKKKKW.
    WKKKKW..
    WWKKW...
    ..WW....`,
    lens,
  ),
  sprite(
    3,
    18,
    `
    .WW
    WKW
    WKW
    WKW
    .WW`,
    lens,
  ),
  null,
];

const hanbok = [
  sprite(
    10,
    29,
    `
    ..oooowwwgggwwwwoooooo
    .oggyygwwwgwwwggyyggggo
    oggggyyggwwwggyyyygggggo
    ogggggrrgwwgrrgggggggggo
    ogggggrpprrprrgggggggggo
    oggggoggrrrrggggggoggggo
    owwwwooogprpggoooowwwwwo
    ommmmotagrrrmaammmoammmo
    ottttotamrrrrammmmotttto
    .....tammrrrrammmmt
    ....ttammammammammmtt
    ...tmmmmmtmmtmmmmmmmt
    ...tttttttttttttttttt`,
  ),
  sprite(
    8,
    29,
    `
    ...oowwwggwwwwooooooo
    ..ogggwwwgwwwggyyggggo
    .oggyyggwwwggyyyygggggo
    .ogggrrgwwgrrgggggggggo
    .ogggrpprrprrgggggggggo
    .oggoggrrrrggggoggggggo
    .owwooogprpggoowwwwwwwo
    .ommoatgrrrmaamoammmmmo
    .ottoamrrrrammmotttttto
    ....tamrrrrammmmmmmt
    ....tamammammammmmmt
    ...tmmmtmmtmmmmmmmmmt
    ...tttttttttttttttttt`,
  ),
  sprite(
    7,
    29,
    `
    ..owwwoooooooooooooooo
    .owwwgggyygggggggggggo
    .owwgggyyyyggggggggggo
    .orrrggggggggggggggggo
    .orprggggggggggggggggo
    .orroggooooooooggggggo
    .orpoggoowwwwwwooooooo
    .orrotammoammmmomtmmmt
    .orrotammotttttotmmmmt
    ....tamammmmmmtmmmmmmt
    ....tamammmmtmmmmmmmmt
    ....tmmmtmmmmmmmmmmmmt
    ....tttttttttttttttttt`,
  ),
  sprite(
    7,
    29,
    `
    ..ooowwwwwwwwwwwwoooo
    .oggggggyyyyyyyygggggo
    oggggggyyyyyyyyyygggggo
    oggggggggggggggggyygggo
    oggggggggggggggggyygggo
    oggggggoggggggggggogggo
    owwwwwwooooooooooowwwwo
    ommmmaotamamaammmaomamo
    otttttotamammammmmottto
    .....tammmtmmtmmmmmmt
    ....tammmtmmtmmmmmmmt
    ...tmmmtmmtmmmmmmmmmmt
    ...ttttttttttttttttttt`,
  ),
  sprite(
    10,
    29,
    `
    ..oooowwwwwwwwwwwwoooo
    .oggggggyyyyyyyyggggggo
    oggggggyyyyyyyyyyggggggo
    oggggggggggggggggggggggo
    oggggggggggggggggggggggo
    oggggoggggggggggggoggggo
    owwwwooooooooooooowwwwwo
    ommmmotamamaamammaoammmo
    ottttotamammammmmmotttto
    .....tammmtmmtmmmmt
    ....ttammtmmtmmmmmmtt
    ...tmmmtmmtmmmmmmmmmt
    ...tttttttttttttttttt`,
  ),
];

const outfits: Record<string, ReactNode[]> = { 갓: gat, 노리개: norigae, 선글라스: glasses, 한복: hanbok };

type RoomPopoProps = { popoLabel: string; outfitLabel?: string; direction: number; outfit?: string; color: number };

export function RoomPopo({ direction, outfit, color, popoLabel, outfitLabel }: RoomPopoProps) {
  const { body, ears, feet } = popoColors[color] ?? popoColors[0];
  const mirror = direction > 4;
  const view = mirror ? 8 - direction : direction;
  const accessory = outfit && outfits[outfit]?.[view];
  return (
    <svg
      role="img"
      aria-label={popoLabel}
      aria-description={outfitLabel}
      width="100%"
      height="100%"
      viewBox="0 0 44 44"
      shapeRendering="crispEdges"
      color={body}
    >
      <g transform={mirror ? "translate(44 0) scale(-1 1)" : undefined}>
        <g style={{ "--popo-ears": ears, "--popo-shadow": feet } as CSSProperties}>
          {(outfit === "선글라스" ? shaded : poses)[view]}
        </g>
        {accessory}
      </g>
    </svg>
  );
}
