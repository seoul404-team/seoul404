import type { ReactNode } from "react";
import { popoColors } from "../../../shared/assets/popo";

const palette: Record<string, string> = {
  "#": "currentColor",
  s: "#383737",
  e: "#000",
  w: "#faf9fa",
  l: "#d4fc4f",
  k: "#181624",
  d: "#393549",
  h: "#68637e",
  b: "#394bc0",
  v: "#a2aefe",
  r: "#c82851",
  p: "#ff6770",
  g: "#fcba3b",
  y: "#fff0a1",
  o: "#bc612d",
  t: "#117686",
  m: "#36d5b0",
  a: "#95fbea",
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
const poses = [
  sprite(
    8,
    10,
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
    2,
  ),
  sprite(
    6,
    10,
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
    2,
  ),
  sprite(
    5,
    10,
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
    2,
  ),
  sprite(
    4,
    10,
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
    2,
  ),
  sprite(
    8,
    10,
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
    2,
  ),
];

const beads = `
  g
  y
  r
  p
  g
  y
  b
  v
  g
  y
`;
const gat = [22, 19, 17, 18, 22].map((center, i) => (
  <>
    {sprite(
      center - 17,
      0,
      `
      ...........kkkkkkkkkkkk
      ...........khhddddddddk
      ...........khhddkkkkkkk
      ...........khhddkkkkkkk
      ...........khdddkkkkkkk
      ..........kkhdddkkkkkkkk
      ..........khhdddkkkkkkkk
      ..........khddddkkkkkkkk
      ..........kddddkkkkkkkkk
      ..........kbbbbbbbbbbvbk
      ....kkkkkkkbbvvvvbbbbbbkkkkkkk
      ...kkkkkkkkkkkkkkkkkkkkkkkkkkkk
      .kkkhhhhhhhdddddddddddddddddddkkk
      kdddhhhddddddddddkkkkkkkkkkkkkkkkk
      .kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk
      .....kkkkkkkkkkkkkkkkkkkkkkkk
    `,
    )}
    {sprite(center - (i === 4 ? 14 : 13), 16, beads)}
    {i !== 3 && sprite(center + (i === 4 ? 13 : 11), 16, beads)}
  </>
));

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

const glasses = [
  sprite(
    9,
    19,
    `
    gggggggggggggggggggggggggg
    gkkkkkkkkkkkkkkkkkkkkkkkkg
    .kbwwbbbvvk....kbwwbbbvvk
    .kwwbbbvvbk....kwwbbbvvbk
    .kbbbbvvbbk....kbbbbvvbbk
    .kdddvddddk....kdddvddddk
    ..kddddddk......kddddddk
    ...kkkkkk........kkkkkk`,
  ),
  sprite(
    5,
    19,
    `
    ggggggggggggggggggggggggg
    gkkkkkkkkkkkkkkkkkkkkkkkg
    kwbbbvvk..kbwwbbbvvk...gg
    kbbbvvbk..kwwbbbvvbk
    kbbvvbbk..kbbbbvvbbk
    kdvddddk..kdddvddddk
    .kddddk....kddddddk
    ..kkkk......kkkkkk`,
  ),
  sprite(
    4,
    19,
    `
    ggggggggggggggggggg
    gkkkkkkkkkkkkkkkkkg
    kbwwbbbvvk.......gg
    kwwbbbvvbk
    kbbbbvvbbk
    kdddvddddk
    .kddddddk
    ..kkkkkk`,
  ),
  sprite(
    3,
    19,
    `
    gggggg
    gkkkkg
    kvk.gg
    kbk
    kdk
    kdk`,
  ),
  sprite(
    10,
    19,
    `
    gg....................gg
    g......................g`,
  ),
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

const outfits: Record<string, { views: ReactNode[]; box: string }> = {
  갓: { views: gat, box: "5 0 34 26" },
  노리개: { views: norigae, box: "12 30 20 14" },
  선글라스: { views: glasses, box: "9 19 26 8" },
  한복: { views: hanbok, box: "10 29 24 13" },
};

export function RoomAccessory({ name }: { name: string }) {
  const item = outfits[name];
  if (!item) return null;
  return (
    <svg aria-hidden="true" width="100%" height="100%" viewBox={item.box} shapeRendering="crispEdges">
      {item.views[0]}
    </svg>
  );
}

type RoomPopoProps = { direction: number; outfit?: string; color: number };

export function RoomPopo({ direction, outfit, color }: RoomPopoProps) {
  const mirror = direction > 4;
  const view = mirror ? 8 - direction : direction;
  const accessory = outfit && outfits[outfit]?.views[view];
  return (
    <svg
      role="img"
      aria-label="포포"
      aria-description={outfit}
      width="100%"
      height="100%"
      viewBox="0 0 44 44"
      shapeRendering="crispEdges"
      color={color && popoColors[color] ? popoColors[color].hex : "#000"}
    >
      <g transform={mirror ? "translate(44 0) scale(-1 1)" : undefined}>
        {poses[view]}
        {accessory}
      </g>
    </svg>
  );
}
