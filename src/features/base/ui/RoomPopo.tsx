
import { numberOf } from "../model/decor";
import type { ReactNode } from "react";
import { popoColors } from "../../../shared/assets/popo";
import { popoUnified } from "./popoUnified";

function PixelLayer({ paths, ears, feet, body, shaded = false }: {
  paths: Record<string, string>; ears: string; feet: string; body: string; shaded?: boolean;
}) {
  return Object.entries(paths).map(([color, d]) => {
    const fill = color === "#d4fc4f" ? ears : color === "#383737" ? feet
      : shaded && (color === "#faf9fa" || color === "#000000") ? body : color;
    return <path key={color} fill={fill} d={d} />;
  });
}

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

// Each lens follows the visible eye in that direction. The rear view has no lenses.
function HeartSpecs({view}:{view:number}) {
  if(view===4)return null;
  if(view===3)return <g>{sprite(5,22,`rr`)}</g>;
  if(view===2)return <g>
    {sprite(7,19,`
      .pp.pp.
      ppppppp
      prwerrp
      preerrp
      .prrrp.
      ..prp..
      ...r...
    `)}
    {sprite(13,22,`
      rrrrrr
      ..rrr.
    `)}
  </g>;
  if(view===1)return <g>
    {sprite(8,19,`.pp.pp.
      ppppppp
      prwerrp
      preerrp
      .prrrp.
      ..prp..
      ...r...`)}
    {sprite(15,18,`.pp.pp.
      ppppppp
      prwerrp
      preerrp
      .prrrp.
      ..prp..
      ...r...`)}
    {sprite(24,21,`rrrrr`)}
  </g>;
  const front=`
    .ppp.ppp..
    ppppppppp.
    pprwweerp.
    prweeeerp.
    preeeerrp.
    .rreeerp..
    ..rreerp..
    ...rrrp...
    ....rp....
  `;
  return <g>
    {sprite(11,19,front)}
    {sprite(24,19,front)}
    {sprite(20,22,`rrrr`)}
  </g>;
}

type RoomPopoProps = { motion?:"home"|"edit"; popoLabel: string; coat?: string; outfitLabel?: string; direction: number; outfit?: string; color: number };

export function RoomPopo({ coat, direction, outfit, color, popoLabel, outfitLabel, motion }: RoomPopoProps) {
  const { body, ears, feet } = popoColors[color] ?? popoColors[0];
  const mirror = direction > 4;
  const view = mirror ? 8 - direction : direction;
  const accessory = outfit && outfits[outfit]?.[view];
  const index = outfit ? numberOf(outfit) : -1;
  const collar = index === 7 || index === 14;
  const x = [22,19,17,18,22][view];
  const heartSpecs=outfit==="하트 안경";
  const shadedEyes=outfit==="선글라스"||(heartSpecs&&view<3);
  const headInk=!!outfit && index>=4 && !collar && !heartSpecs;
  const ink=outfit && index>=4 && !heartSpecs ? <Ink colors={hats[index]} x={x-16} y={collar?27:index===6||index===11?7:0}/> : null;
  const headAccessory=outfit==="갓"||outfit==="선글라스"||heartSpecs;
  const headDecoration=heartSpecs?<HeartSpecs view={view}/>:accessory;
  const garmentIndex=coat==="한복"||outfit==="한복"?6:coat?numberOf(coat):-1;
  const kind=garmentIndex>=0&&garmentIndex<7?garmentIndex:7;
  const frames=popoUnified[view]?.[kind]??popoUnified[0][kind];
  const layer=(paths:Record<string,string>)=><PixelLayer paths={paths} ears={ears} feet={feet} body={body} shaded={shadedEyes}/>;
  const decoration=outfit==="한복"?null:<>{headAccessory&&headDecoration}</>;
  // Headwear sits behind the ears so the original silhouette remains readable.
  const headwear=headInk&&!collar?<g transform={`translate(${x} 0) scale(.82 1) translate(${-x} 0)`}>{ink}</g>:null;
  return <svg role="img" aria-label={popoLabel} aria-description={outfitLabel}
    width="100%" height="100%" viewBox="0 0 44 44" shapeRendering="crispEdges" color={body}>
    <g className={motion?"rm-popo-breath rm-popo-"+motion:undefined}>
      <g transform={mirror?"translate(44 0) scale(-1 1)":undefined}>
        <g className={motion==="home"?"rm-popo-neutral":undefined}>{headwear}{layer(frames[0])}{decoration}</g>
        {motion==="home"&&<g className="rm-popo-tilt-pose"><g transform={`rotate(-8 ${x} 29)`}>{headwear}</g>{layer(frames[1])}
          <g transform={"rotate(-12 "+[22,19,17,18,22][view]+" 29)"}>{decoration}</g>
        </g>}
        {outfit!=="한복"&&!headAccessory&&accessory}
        {outfit!=="한복"&&!headInk&&ink}
      </g>
    </g>
  </svg>;
}

// Studio inks — keep accessory and coat paths on Popo’s native 44-unit pixel grid.
type ColorPaths = Record<string,string>;
function Ink({colors,x,y}:{colors:ColorPaths;x:number;y:number}){return <g transform={"translate("+x+" "+y+")"}>{Object.entries(colors).map(([c,d])=><path key={c} fill={"#"+c} d={d}/>)}</g>}
const hats:Record<number,ColorPaths>={"4":{"322b3c":"M8 4h3v1h-3ZM22 4h3v1h-3ZM5 5h3v1h-3ZM11 5h3v1h-3ZM19 5h3v1h-3ZM25 5h3v1h-3ZM4 6h2v1h-2ZM13 6h2v1h-2ZM18 6h2v1h-2ZM27 6h2v1h-2ZM3 7h2v1h-2ZM13 7h6v1h-6ZM28 7h2v1h-2ZM3 8h1v1h-1ZM13 8h1v1h-1ZM18 8h1v1h-1ZM29 8h1v1h-1ZM2 9h1v1h-1ZM13 9h1v1h-1ZM18 9h1v1h-1ZM30 9h1v1h-1ZM2 10h1v1h-1ZM13 10h1v1h-1ZM18 10h1v1h-1ZM30 10h1v1h-1ZM2 11h1v1h-1ZM13 11h1v1h-1ZM18 11h1v1h-1ZM30 11h1v1h-1ZM3 12h1v1h-1ZM13 12h1v1h-1ZM18 12h1v1h-1ZM29 12h1v1h-1ZM3 13h2v1h-2ZM13 13h6v1h-6ZM28 13h2v1h-2ZM4 14h2v1h-2ZM13 14h2v1h-2ZM18 14h2v1h-2ZM27 14h2v1h-2ZM5 15h3v1h-3ZM11 15h3v1h-3ZM19 15h3v1h-3ZM25 15h3v1h-3ZM8 16h3v1h-3ZM22 16h3v1h-3Z","ff9caa":"M8 5h3v1h-3ZM22 5h3v1h-3ZM10 6h3v1h-3ZM20 6h7v1h-7ZM5 7h1v1h-1ZM10 7h3v1h-3ZM19 7h9v1h-9ZM4 8h9v1h-9ZM19 8h10v1h-10ZM3 9h10v1h-10ZM19 9h11v1h-11ZM3 10h10v1h-10ZM19 10h11v1h-11ZM3 11h10v1h-10ZM19 11h11v1h-11ZM4 12h9v1h-9ZM19 12h10v1h-10ZM5 13h8v1h-8ZM19 13h9v1h-9ZM6 14h7v1h-7ZM20 14h7v1h-7ZM8 15h3v1h-3ZM22 15h3v1h-3Z","fffae6":"M6 6h4v1h-4ZM6 7h4v1h-4Z","ff7d74":"M14 8h4v1h-4Z","ed5d54":"M14 9h3v1h-3ZM14 10h3v1h-3ZM14 11h3v1h-3Z","d94940":"M17 9h1v1h-1ZM17 10h1v1h-1ZM17 11h1v1h-1Z","cf3f36":"M14 12h4v1h-4Z"},"5":{"322b3c":"M16 0h1v1h-1ZM14 1h5v1h-5ZM14 2h5v1h-5ZM10 3h13v1h-13ZM8 4h3v1h-3ZM14 4h5v1h-5ZM22 4h3v1h-3ZM7 5h2v1h-2ZM14 5h5v1h-5ZM24 5h2v1h-2ZM6 6h2v1h-2ZM16 6h1v1h-1ZM25 6h2v1h-2ZM5 7h2v1h-2ZM26 7h2v1h-2ZM5 8h1v1h-1ZM27 8h1v1h-1ZM4 9h2v1h-2ZM27 9h2v1h-2ZM4 10h1v1h-1ZM28 10h1v1h-1ZM4 11h1v1h-1ZM28 11h1v1h-1ZM0 12h32v1h-32ZM0 13h1v1h-1ZM31 13h1v1h-1ZM0 14h1v1h-1ZM31 14h1v1h-1ZM0 15h1v1h-1ZM31 15h1v1h-1ZM0 16h32v1h-32ZM7 17h2v1h-2ZM24 17h2v1h-2Z","ffc55e":"M11 4h3v1h-3ZM19 4h3v1h-3ZM9 5h5v1h-5ZM19 5h5v1h-5ZM8 6h1v1h-1ZM12 6h4v1h-4ZM17 6h8v1h-8ZM7 7h2v1h-2ZM12 7h14v1h-14ZM6 8h3v1h-3ZM12 8h15v1h-15ZM6 9h3v1h-3ZM12 9h15v1h-15ZM5 10h23v1h-23ZM5 11h23v1h-23ZM1 14h29v1h-29ZM9 17h15v1h-15Z","ffdb74":"M9 6h3v1h-3ZM9 7h3v1h-3ZM9 8h3v1h-3ZM9 9h3v1h-3Z","ffe57e":"M1 13h30v1h-30Z","ebb14a":"M30 14h1v1h-1Z","e1a740":"M1 15h30v1h-30Z"},"6":{"322b3c":"M13 0h7v1h-7ZM10 1h4v1h-4ZM19 1h4v1h-4ZM8 2h2v1h-2ZM23 2h2v1h-2ZM6 3h2v1h-2ZM25 3h2v1h-2ZM5 4h2v1h-2ZM26 4h2v1h-2ZM4 5h2v1h-2ZM27 5h2v1h-2ZM4 6h1v1h-1ZM28 6h1v1h-1ZM3 7h1v1h-1ZM29 7h1v1h-1ZM3 8h1v1h-1ZM29 8h1v1h-1ZM0 9h7v1h-7ZM25 9h7v1h-7ZM0 10h1v1h-1ZM6 10h1v1h-1ZM25 10h1v1h-1ZM31 10h1v1h-1ZM0 11h1v1h-1ZM6 11h1v1h-1ZM25 11h1v1h-1ZM31 11h1v1h-1ZM0 12h1v1h-1ZM6 12h1v1h-1ZM25 12h1v1h-1ZM31 12h1v1h-1ZM0 13h1v1h-1ZM6 13h1v1h-1ZM25 13h1v1h-1ZM31 13h1v1h-1ZM0 14h1v1h-1ZM6 14h1v1h-1ZM25 14h1v1h-1ZM31 14h1v1h-1ZM0 15h1v1h-1ZM6 15h1v1h-1ZM25 15h1v1h-1ZM31 15h1v1h-1ZM0 16h1v1h-1ZM6 16h1v1h-1ZM25 16h1v1h-1ZM31 16h1v1h-1ZM0 17h7v1h-7ZM25 17h7v1h-7Z","73cead":"M14 1h5v1h-5ZM10 2h4v1h-4ZM19 2h4v1h-4ZM8 3h3v1h-3ZM22 3h3v1h-3ZM7 4h2v1h-2ZM24 4h2v1h-2ZM6 5h2v1h-2ZM25 5h2v1h-2ZM5 6h2v1h-2ZM26 6h2v1h-2ZM4 7h2v1h-2ZM27 7h2v1h-2ZM4 8h1v1h-1ZM28 8h1v1h-1ZM1 11h4v1h-4ZM26 11h4v1h-4ZM1 12h4v1h-4ZM26 12h4v1h-4ZM1 13h4v1h-4ZM26 13h4v1h-4ZM1 14h4v1h-4ZM26 14h4v1h-4ZM1 15h4v1h-4ZM26 15h4v1h-4Z","93eecd":"M1 10h5v1h-5ZM26 10h5v1h-5Z","5fba99":"M5 11h1v1h-1ZM30 11h1v1h-1ZM5 12h1v1h-1ZM30 12h1v1h-1ZM5 13h1v1h-1ZM30 13h1v1h-1ZM5 14h1v1h-1ZM30 14h1v1h-1ZM5 15h1v1h-1ZM30 15h1v1h-1Z","55b08f":"M1 16h5v1h-5ZM26 16h5v1h-5Z"},"7":{"322b3c":"M3 2h25v1h-25ZM3 3h1v1h-1ZM27 3h1v1h-1ZM3 4h1v1h-1ZM27 4h1v1h-1ZM3 5h1v1h-1ZM27 5h1v1h-1ZM3 6h1v1h-1ZM20 6h8v1h-8ZM3 7h1v1h-1ZM20 7h1v1h-1ZM26 7h2v1h-2ZM3 8h18v1h-18ZM26 8h2v1h-2ZM20 9h1v1h-1ZM26 9h1v1h-1ZM20 10h1v1h-1ZM26 10h1v1h-1ZM20 11h1v1h-1ZM26 11h1v1h-1ZM20 12h1v1h-1ZM26 12h1v1h-1ZM20 13h1v1h-1ZM26 13h1v1h-1ZM20 14h1v1h-1ZM26 14h1v1h-1ZM20 15h1v1h-1ZM26 15h1v1h-1ZM20 16h1v1h-1ZM26 16h1v1h-1ZM20 17h7v1h-7Z","ffe57e":"M4 3h23v1h-23ZM21 7h5v1h-5Z","ffc55e":"M4 4h22v1h-22ZM4 5h22v1h-22ZM4 6h16v1h-16ZM21 8h4v1h-4ZM21 9h4v1h-4ZM21 10h4v1h-4ZM21 11h4v1h-4ZM21 12h4v1h-4ZM21 15h4v1h-4Z","ebb14a":"M26 4h1v1h-1ZM26 5h1v1h-1ZM25 8h1v1h-1ZM25 9h1v1h-1ZM25 10h1v1h-1ZM25 11h1v1h-1ZM25 12h1v1h-1ZM25 15h1v1h-1Z","e1a740":"M4 7h16v1h-16ZM21 16h5v1h-5Z","ed5d54":"M21 13h5v1h-5ZM21 14h5v1h-5Z"},"8":{"e78140":"M6 1h1v1h-1ZM16 1h1v1h-1ZM26 1h1v1h-1ZM5 2h3v1h-3ZM15 2h3v1h-3ZM25 2h3v1h-3ZM4 3h5v1h-5ZM14 3h5v1h-5ZM24 3h5v1h-5ZM5 4h3v1h-3ZM15 4h3v1h-3ZM25 4h3v1h-3ZM6 5h1v1h-1ZM16 5h1v1h-1ZM26 5h1v1h-1Z","ffc55e":"M5 5h1v1h-1ZM7 5h1v1h-1ZM15 5h1v1h-1ZM17 5h1v1h-1ZM25 5h1v1h-1ZM27 5h1v1h-1ZM5 6h3v1h-3ZM15 6h3v1h-3ZM25 6h3v1h-3ZM4 7h5v1h-5ZM14 7h5v1h-5ZM24 7h5v1h-5ZM4 8h5v1h-5ZM14 8h5v1h-5ZM24 8h5v1h-5ZM3 9h7v1h-7ZM13 9h7v1h-7ZM23 9h7v1h-7ZM3 10h7v1h-7ZM13 10h7v1h-7ZM23 10h7v1h-7ZM2 11h1v1h-1ZM30 11h1v1h-1ZM2 12h1v1h-1ZM30 12h1v1h-1ZM4 13h10v1h-10ZM18 13h10v1h-10ZM4 14h10v1h-10ZM18 14h10v1h-10Z","322b3c":"M3 11h27v1h-27ZM3 12h1v1h-1ZM29 12h1v1h-1ZM3 13h1v1h-1ZM29 13h1v1h-1ZM3 14h1v1h-1ZM29 14h1v1h-1ZM3 15h1v1h-1ZM29 15h1v1h-1ZM3 16h27v1h-27Z","ffe57e":"M4 12h10v1h-10ZM18 12h11v1h-11Z","ed5d54":"M14 12h4v1h-4ZM14 13h4v1h-4ZM14 14h4v1h-4Z","ebb14a":"M28 13h1v1h-1ZM28 14h1v1h-1Z","e1a740":"M4 15h25v1h-25Z"},"9":{"75434a":"M16 0h1v1h-1ZM14 1h2v1h-2ZM17 1h2v1h-2ZM13 2h1v1h-1ZM19 2h1v1h-1ZM13 3h1v1h-1ZM19 3h1v1h-1ZM12 4h1v1h-1ZM20 4h1v1h-1ZM11 5h1v1h-1ZM13 5h1v1h-1ZM19 5h1v1h-1ZM21 5h1v1h-1ZM9 6h2v1h-2ZM12 6h2v1h-2ZM19 6h2v1h-2ZM22 6h2v1h-2ZM8 7h1v1h-1ZM24 7h1v1h-1ZM8 8h1v1h-1ZM24 8h1v1h-1ZM7 9h1v1h-1ZM25 9h1v1h-1ZM8 10h1v1h-1ZM24 10h1v1h-1ZM8 11h1v1h-1ZM13 11h1v1h-1ZM19 11h1v1h-1ZM24 11h1v1h-1ZM9 12h2v1h-2ZM12 12h2v1h-2ZM19 12h2v1h-2ZM22 12h2v1h-2ZM11 13h2v1h-2ZM20 13h2v1h-2ZM13 14h1v1h-1ZM19 14h1v1h-1ZM13 15h1v1h-1ZM19 15h1v1h-1ZM14 16h2v1h-2ZM17 16h2v1h-2ZM16 17h1v1h-1Z","ff9caa":"M16 1h1v1h-1ZM14 2h5v1h-5ZM14 3h5v1h-5ZM13 4h7v1h-7ZM14 5h5v1h-5ZM11 6h1v1h-1ZM14 6h2v1h-2ZM17 6h2v1h-2ZM21 6h1v1h-1ZM9 7h5v1h-5ZM19 7h5v1h-5ZM9 8h5v1h-5ZM19 8h5v1h-5ZM8 9h5v1h-5ZM20 9h5v1h-5ZM9 10h5v1h-5ZM19 10h5v1h-5ZM9 11h4v1h-4ZM20 11h4v1h-4ZM11 12h1v1h-1ZM14 12h2v1h-2ZM17 12h2v1h-2ZM21 12h1v1h-1ZM13 13h7v1h-7ZM14 14h5v1h-5ZM14 15h5v1h-5ZM16 16h1v1h-1Z","ffc55e":"M16 6h1v1h-1ZM14 7h5v1h-5ZM14 8h5v1h-5ZM13 9h7v1h-7ZM14 10h5v1h-5ZM14 11h5v1h-5ZM16 12h1v1h-1Z"},"10":{"322b3c":"M16 0h1v1h-1ZM14 1h5v1h-5ZM14 2h5v1h-5ZM10 3h13v1h-13ZM8 4h3v1h-3ZM14 4h5v1h-5ZM22 4h3v1h-3ZM7 5h2v1h-2ZM14 5h5v1h-5ZM24 5h2v1h-2ZM6 6h2v1h-2ZM16 6h1v1h-1ZM25 6h2v1h-2ZM5 7h2v1h-2ZM26 7h2v1h-2ZM5 8h1v1h-1ZM27 8h1v1h-1ZM4 9h2v1h-2ZM27 9h2v1h-2ZM4 10h1v1h-1ZM28 10h1v1h-1ZM4 11h1v1h-1ZM28 11h1v1h-1ZM3 12h26v1h-26ZM3 13h1v1h-1ZM28 13h1v1h-1ZM3 14h1v1h-1ZM28 14h1v1h-1ZM3 15h1v1h-1ZM28 15h1v1h-1ZM3 16h26v1h-26ZM7 17h2v1h-2ZM24 17h2v1h-2Z","ed5d54":"M11 4h3v1h-3ZM19 4h3v1h-3ZM9 5h5v1h-5ZM19 5h5v1h-5ZM8 6h1v1h-1ZM12 6h4v1h-4ZM17 6h8v1h-8ZM7 7h2v1h-2ZM12 7h14v1h-14ZM6 8h3v1h-3ZM12 8h15v1h-15ZM6 9h3v1h-3ZM12 9h15v1h-15ZM5 10h23v1h-23ZM5 11h23v1h-23ZM4 14h23v1h-23ZM9 17h15v1h-15Z","ff736a":"M9 6h3v1h-3ZM9 7h3v1h-3ZM9 8h3v1h-3ZM9 9h3v1h-3Z","ff7d74":"M4 13h24v1h-24Z","d94940":"M27 14h1v1h-1Z","cf3f36":"M4 15h24v1h-24Z"},"11":{"322b3c":"M13 0h7v1h-7ZM10 1h4v1h-4ZM19 1h4v1h-4ZM8 2h2v1h-2ZM23 2h2v1h-2ZM6 3h2v1h-2ZM25 3h2v1h-2ZM5 4h2v1h-2ZM26 4h2v1h-2ZM4 5h2v1h-2ZM27 5h2v1h-2ZM4 6h1v1h-1ZM28 6h1v1h-1ZM3 7h1v1h-1ZM29 7h1v1h-1ZM3 8h1v1h-1ZM29 8h1v1h-1ZM0 9h7v1h-7ZM25 9h7v1h-7ZM0 10h1v1h-1ZM6 10h1v1h-1ZM25 10h1v1h-1ZM31 10h1v1h-1ZM0 11h1v1h-1ZM6 11h1v1h-1ZM25 11h1v1h-1ZM31 11h1v1h-1ZM0 12h1v1h-1ZM6 12h1v1h-1ZM25 12h1v1h-1ZM31 12h1v1h-1ZM0 13h1v1h-1ZM6 13h1v1h-1ZM25 13h1v1h-1ZM31 13h1v1h-1ZM0 14h1v1h-1ZM6 14h1v1h-1ZM25 14h1v1h-1ZM31 14h1v1h-1ZM0 15h1v1h-1ZM6 15h1v1h-1ZM25 15h1v1h-1ZM31 15h1v1h-1ZM0 16h1v1h-1ZM6 16h1v1h-1ZM25 16h1v1h-1ZM31 16h1v1h-1ZM0 17h7v1h-7ZM25 17h7v1h-7Z","dce4ed":"M14 1h5v1h-5ZM10 2h4v1h-4ZM19 2h4v1h-4ZM8 3h3v1h-3ZM22 3h3v1h-3ZM7 4h2v1h-2ZM24 4h2v1h-2ZM6 5h2v1h-2ZM25 5h2v1h-2ZM5 6h2v1h-2ZM26 6h2v1h-2ZM4 7h2v1h-2ZM27 7h2v1h-2ZM4 8h1v1h-1ZM28 8h1v1h-1ZM1 11h4v1h-4ZM26 11h4v1h-4ZM1 12h4v1h-4ZM26 12h4v1h-4ZM1 13h4v1h-4ZM26 13h4v1h-4ZM1 14h4v1h-4ZM26 14h4v1h-4ZM1 15h4v1h-4ZM26 15h4v1h-4Z","fcffff":"M1 10h5v1h-5ZM26 10h5v1h-5Z","c8d0d9":"M5 11h1v1h-1ZM30 11h1v1h-1ZM5 12h1v1h-1ZM30 12h1v1h-1ZM5 13h1v1h-1ZM30 13h1v1h-1ZM5 14h1v1h-1ZM30 14h1v1h-1ZM5 15h1v1h-1ZM30 15h1v1h-1Z","bec6cf":"M1 16h5v1h-5ZM26 16h5v1h-5Z"},"12":{"322b3c":"M7 1h3v1h-3ZM23 1h3v1h-3ZM6 2h2v1h-2ZM9 2h2v1h-2ZM22 2h2v1h-2ZM25 2h2v1h-2ZM5 3h1v1h-1ZM11 3h1v1h-1ZM21 3h1v1h-1ZM27 3h1v1h-1ZM4 4h2v1h-2ZM11 4h2v1h-2ZM20 4h2v1h-2ZM27 4h2v1h-2ZM4 5h1v1h-1ZM12 5h1v1h-1ZM20 5h1v1h-1ZM28 5h1v1h-1ZM4 6h1v1h-1ZM12 6h1v1h-1ZM20 6h1v1h-1ZM28 6h1v1h-1ZM4 7h1v1h-1ZM12 7h1v1h-1ZM20 7h1v1h-1ZM28 7h1v1h-1ZM3 8h1v1h-1ZM13 8h1v1h-1ZM19 8h1v1h-1ZM29 8h1v1h-1ZM3 9h1v1h-1ZM13 9h1v1h-1ZM19 9h1v1h-1ZM29 9h1v1h-1ZM3 10h1v1h-1ZM13 10h1v1h-1ZM19 10h1v1h-1ZM29 10h1v1h-1ZM4 11h1v1h-1ZM12 11h1v1h-1ZM20 11h1v1h-1ZM28 11h1v1h-1ZM4 12h1v1h-1ZM12 12h1v1h-1ZM20 12h1v1h-1ZM28 12h1v1h-1ZM4 13h1v1h-1ZM12 13h1v1h-1ZM20 13h1v1h-1ZM28 13h1v1h-1ZM4 14h2v1h-2ZM11 14h2v1h-2ZM20 14h2v1h-2ZM27 14h2v1h-2ZM5 15h1v1h-1ZM11 15h1v1h-1ZM21 15h1v1h-1ZM27 15h1v1h-1ZM6 16h2v1h-2ZM9 16h2v1h-2ZM22 16h2v1h-2ZM25 16h2v1h-2ZM7 17h3v1h-3ZM23 17h3v1h-3Z","fffae6":"M8 2h1v1h-1ZM24 2h1v1h-1ZM6 3h2v1h-2ZM9 3h2v1h-2ZM22 3h2v1h-2ZM25 3h2v1h-2ZM6 4h1v1h-1ZM10 4h1v1h-1ZM22 4h1v1h-1ZM26 4h1v1h-1ZM5 5h2v1h-2ZM10 5h2v1h-2ZM21 5h2v1h-2ZM26 5h2v1h-2ZM5 6h2v1h-2ZM10 6h2v1h-2ZM21 6h2v1h-2ZM26 6h2v1h-2ZM5 7h2v1h-2ZM10 7h2v1h-2ZM21 7h2v1h-2ZM26 7h2v1h-2ZM4 8h2v1h-2ZM11 8h2v1h-2ZM20 8h2v1h-2ZM27 8h2v1h-2ZM4 9h2v1h-2ZM11 9h2v1h-2ZM20 9h2v1h-2ZM27 9h2v1h-2ZM4 10h2v1h-2ZM11 10h2v1h-2ZM20 10h2v1h-2ZM27 10h2v1h-2ZM5 11h2v1h-2ZM10 11h2v1h-2ZM21 11h2v1h-2ZM26 11h2v1h-2ZM5 12h2v1h-2ZM10 12h2v1h-2ZM21 12h2v1h-2ZM26 12h2v1h-2ZM5 13h2v1h-2ZM10 13h2v1h-2ZM21 13h2v1h-2ZM26 13h2v1h-2ZM6 14h1v1h-1ZM10 14h1v1h-1ZM22 14h1v1h-1ZM26 14h1v1h-1ZM6 15h2v1h-2ZM9 15h2v1h-2ZM22 15h2v1h-2ZM25 15h2v1h-2ZM8 16h1v1h-1ZM24 16h1v1h-1Z","ff9caa":"M8 3h1v1h-1ZM24 3h1v1h-1ZM7 4h3v1h-3ZM23 4h3v1h-3ZM7 5h3v1h-3ZM23 5h3v1h-3ZM7 6h3v1h-3ZM23 6h3v1h-3ZM7 7h3v1h-3ZM23 7h3v1h-3ZM6 8h5v1h-5ZM22 8h5v1h-5ZM6 9h5v1h-5ZM22 9h5v1h-5ZM6 10h5v1h-5ZM22 10h5v1h-5ZM7 11h3v1h-3ZM23 11h3v1h-3ZM7 12h3v1h-3ZM23 12h3v1h-3ZM7 13h3v1h-3ZM23 13h3v1h-3ZM7 14h3v1h-3ZM23 14h3v1h-3ZM8 15h1v1h-1ZM24 15h1v1h-1Z"},"13":{"348076":"M8 2h3v1h-3ZM5 3h9v1h-9ZM3 4h13v1h-13ZM3 5h13v1h-13ZM2 6h14v1h-14ZM3 7h12v1h-12ZM3 8h13v1h-13ZM5 9h9v1h-9ZM15 9h1v1h-1ZM8 10h3v1h-3ZM15 10h2v1h-2ZM15 11h2v1h-2ZM15 12h2v1h-2ZM15 13h2v1h-2ZM15 14h2v1h-2ZM15 15h2v1h-2ZM15 16h2v1h-2ZM15 17h2v1h-2Z","b6e372":"M21 3h3v1h-3ZM18 4h9v1h-9ZM16 5h13v1h-13ZM16 6h13v1h-13ZM15 7h15v1h-15ZM16 8h13v1h-13ZM16 9h13v1h-13ZM18 10h9v1h-9ZM21 11h3v1h-3Z"},"14":{"322b3c":"M8 4h3v1h-3ZM22 4h3v1h-3ZM5 5h3v1h-3ZM11 5h3v1h-3ZM19 5h3v1h-3ZM25 5h3v1h-3ZM4 6h2v1h-2ZM13 6h2v1h-2ZM18 6h2v1h-2ZM27 6h2v1h-2ZM3 7h2v1h-2ZM13 7h6v1h-6ZM28 7h2v1h-2ZM3 8h1v1h-1ZM13 8h1v1h-1ZM18 8h1v1h-1ZM29 8h1v1h-1ZM2 9h1v1h-1ZM13 9h1v1h-1ZM18 9h1v1h-1ZM30 9h1v1h-1ZM2 10h1v1h-1ZM13 10h1v1h-1ZM18 10h1v1h-1ZM30 10h1v1h-1ZM2 11h1v1h-1ZM13 11h1v1h-1ZM18 11h1v1h-1ZM30 11h1v1h-1ZM3 12h1v1h-1ZM13 12h1v1h-1ZM18 12h1v1h-1ZM29 12h1v1h-1ZM3 13h2v1h-2ZM13 13h6v1h-6ZM28 13h2v1h-2ZM4 14h2v1h-2ZM13 14h2v1h-2ZM18 14h2v1h-2ZM27 14h2v1h-2ZM5 15h3v1h-3ZM11 15h3v1h-3ZM19 15h3v1h-3ZM25 15h3v1h-3ZM8 16h3v1h-3ZM22 16h3v1h-3Z","ed5d54":"M8 5h3v1h-3ZM22 5h3v1h-3ZM10 6h3v1h-3ZM20 6h7v1h-7ZM5 7h1v1h-1ZM10 7h3v1h-3ZM19 7h9v1h-9ZM4 8h9v1h-9ZM19 8h10v1h-10ZM3 9h10v1h-10ZM14 9h3v1h-3ZM19 9h11v1h-11ZM3 10h10v1h-10ZM14 10h3v1h-3ZM19 10h11v1h-11ZM3 11h10v1h-10ZM14 11h3v1h-3ZM19 11h11v1h-11ZM4 12h9v1h-9ZM19 12h10v1h-10ZM5 13h8v1h-8ZM19 13h9v1h-9ZM6 14h7v1h-7ZM20 14h7v1h-7ZM8 15h3v1h-3ZM22 15h3v1h-3Z","fffae6":"M6 6h4v1h-4ZM6 7h4v1h-4Z","ff7d74":"M14 8h4v1h-4Z","d94940":"M17 9h1v1h-1ZM17 10h1v1h-1ZM17 11h1v1h-1Z","cf3f36":"M14 12h4v1h-4Z"},"15":{"ff9caa":"M5 1h1v1h-1ZM11 1h1v1h-1ZM21 1h1v1h-1ZM27 1h1v1h-1ZM3 2h5v1h-5ZM9 2h5v1h-5ZM19 2h5v1h-5ZM25 2h5v1h-5ZM2 3h2v1h-2ZM7 3h8v1h-8ZM18 3h2v1h-2ZM23 3h8v1h-8ZM2 4h2v1h-2ZM7 4h8v1h-8ZM18 4h2v1h-2ZM23 4h8v1h-8ZM1 5h15v1h-15ZM17 5h15v1h-15Z","fffae6":"M4 3h3v1h-3ZM20 3h3v1h-3ZM4 4h3v1h-3ZM20 4h3v1h-3Z","ed5d54":"M0 6h32v1h-32ZM0 7h32v1h-32ZM0 8h32v1h-32ZM4 9h9v1h-9ZM20 9h9v1h-9ZM5 10h7v1h-7ZM21 10h7v1h-7ZM6 11h5v1h-5ZM22 11h5v1h-5ZM7 12h3v1h-3ZM23 12h3v1h-3ZM8 13h1v1h-1ZM24 13h1v1h-1Z"},"16":{"322b3c":"M16 0h1v1h-1ZM14 1h5v1h-5ZM14 2h5v1h-5ZM10 3h13v1h-13ZM8 4h3v1h-3ZM14 4h5v1h-5ZM22 4h3v1h-3ZM7 5h2v1h-2ZM14 5h5v1h-5ZM24 5h2v1h-2ZM6 6h2v1h-2ZM16 6h1v1h-1ZM25 6h2v1h-2ZM5 7h2v1h-2ZM26 7h2v1h-2ZM5 8h1v1h-1ZM27 8h1v1h-1ZM4 9h2v1h-2ZM27 9h2v1h-2ZM4 10h1v1h-1ZM28 10h1v1h-1ZM4 11h1v1h-1ZM28 11h1v1h-1ZM3 12h26v1h-26ZM3 13h1v1h-1ZM28 13h1v1h-1ZM3 14h1v1h-1ZM28 14h1v1h-1ZM3 15h1v1h-1ZM28 15h1v1h-1ZM3 16h26v1h-26ZM7 17h2v1h-2ZM24 17h2v1h-2Z","779ede":"M11 4h3v1h-3ZM19 4h3v1h-3ZM9 5h5v1h-5ZM19 5h5v1h-5ZM8 6h1v1h-1ZM12 6h4v1h-4ZM17 6h8v1h-8ZM7 7h2v1h-2ZM12 7h14v1h-14ZM6 8h3v1h-3ZM12 8h15v1h-15ZM6 9h3v1h-3ZM12 9h15v1h-15ZM5 10h23v1h-23ZM5 11h23v1h-23ZM4 14h23v1h-23ZM9 17h15v1h-15Z","8db4f4":"M9 6h3v1h-3ZM9 7h3v1h-3ZM9 8h3v1h-3ZM9 9h3v1h-3Z","97befe":"M4 13h24v1h-24Z","638aca":"M27 14h1v1h-1Z","5980c0":"M4 15h24v1h-24Z"},"17":{"fffae6":"M27 0h1v1h-1ZM25 1h5v1h-5ZM25 2h5v1h-5ZM24 3h7v1h-7ZM25 4h5v1h-5ZM25 5h5v1h-5ZM27 6h1v1h-1ZM4 14h23v1h-23Z","322b3c":"M14 2h5v1h-5ZM10 3h4v1h-4ZM19 3h4v1h-4ZM8 4h3v1h-3ZM22 4h3v1h-3ZM7 5h2v1h-2ZM24 5h1v1h-1ZM6 6h2v1h-2ZM25 6h2v1h-2ZM5 7h2v1h-2ZM26 7h2v1h-2ZM5 8h1v1h-1ZM27 8h1v1h-1ZM4 9h2v1h-2ZM27 9h2v1h-2ZM4 10h1v1h-1ZM28 10h1v1h-1ZM4 11h1v1h-1ZM28 11h1v1h-1ZM3 12h26v1h-26ZM3 13h1v1h-1ZM28 13h1v1h-1ZM3 14h1v1h-1ZM28 14h1v1h-1ZM3 15h1v1h-1ZM28 15h1v1h-1ZM3 16h26v1h-26ZM7 17h2v1h-2ZM24 17h2v1h-2Z","ed5d54":"M14 3h5v1h-5ZM11 4h11v1h-11ZM9 5h15v1h-15ZM8 6h1v1h-1ZM12 6h13v1h-13ZM7 7h2v1h-2ZM12 7h14v1h-14ZM6 8h3v1h-3ZM12 8h15v1h-15ZM6 9h3v1h-3ZM12 9h15v1h-15ZM5 10h23v1h-23ZM5 11h23v1h-23ZM9 17h15v1h-15Z","ff736a":"M9 6h3v1h-3ZM9 7h3v1h-3ZM9 8h3v1h-3ZM9 9h3v1h-3Z","ffffff":"M4 13h24v1h-24Z","ebe6d2":"M27 14h1v1h-1Z","e1dcc8":"M4 15h24v1h-24Z"},"18":{"405581":"M14 1h3v1h-3ZM11 2h3v1h-3ZM17 2h3v1h-3ZM10 3h2v1h-2ZM19 3h2v1h-2ZM6 4h5v1h-5ZM20 4h5v1h-5ZM3 5h3v1h-3ZM9 5h1v1h-1ZM19 5h3v1h-3ZM25 5h3v1h-3ZM2 6h2v1h-2ZM8 6h1v1h-1ZM18 6h2v1h-2ZM27 6h2v1h-2ZM1 7h2v1h-2ZM8 7h1v1h-1ZM17 7h2v1h-2ZM28 7h2v1h-2ZM1 8h1v1h-1ZM8 8h1v1h-1ZM17 8h1v1h-1ZM29 8h1v1h-1ZM0 9h1v1h-1ZM30 9h1v1h-1ZM0 10h1v1h-1ZM30 10h1v1h-1ZM0 11h1v1h-1ZM30 11h1v1h-1ZM1 12h1v1h-1ZM29 12h1v1h-1ZM1 13h2v1h-2ZM28 13h2v1h-2ZM2 14h2v1h-2ZM28 14h1v1h-1ZM3 15h3v1h-3ZM9 15h3v1h-3ZM19 15h3v1h-3ZM25 15h3v1h-3ZM6 16h3v1h-3ZM22 16h3v1h-3Z","fffae6":"M14 2h3v1h-3ZM12 3h7v1h-7ZM11 4h9v1h-9ZM6 5h3v1h-3ZM10 5h9v1h-9ZM22 5h3v1h-3ZM4 6h4v1h-4ZM9 6h9v1h-9ZM20 6h7v1h-7ZM3 7h5v1h-5ZM9 7h8v1h-8ZM19 7h9v1h-9ZM2 8h6v1h-6ZM9 8h8v1h-8ZM18 8h11v1h-11ZM1 9h29v1h-29ZM1 10h29v1h-29ZM1 11h29v1h-29ZM2 12h27v1h-27ZM3 13h25v1h-25ZM4 14h24v1h-24ZM6 15h3v1h-3ZM22 15h3v1h-3Z"},"19":{"322b3c":"M15 0h3v1h-3ZM13 1h3v1h-3ZM17 1h3v1h-3ZM12 2h2v1h-2ZM19 2h2v1h-2ZM12 3h1v1h-1ZM20 3h1v1h-1ZM11 4h2v1h-2ZM20 4h2v1h-2ZM11 5h1v1h-1ZM21 5h1v1h-1ZM11 6h2v1h-2ZM20 6h2v1h-2ZM12 7h1v1h-1ZM20 7h1v1h-1ZM12 8h2v1h-2ZM19 8h2v1h-2ZM13 9h3v1h-3ZM17 9h3v1h-3ZM15 10h3v1h-3ZM15 11h3v1h-3ZM15 12h3v1h-3ZM15 13h3v1h-3ZM15 14h3v1h-3ZM15 15h3v1h-3ZM15 16h3v1h-3Z","b6e372":"M16 1h1v1h-1ZM14 2h2v1h-2ZM17 2h2v1h-2ZM13 3h3v1h-3ZM17 3h3v1h-3ZM13 4h1v1h-1ZM19 4h1v1h-1ZM12 5h4v1h-4ZM17 5h4v1h-4ZM13 6h3v1h-3ZM17 6h3v1h-3ZM13 7h7v1h-7ZM14 8h5v1h-5ZM16 9h1v1h-1Z","fffae6":"M16 2h1v1h-1ZM16 3h1v1h-1ZM14 4h5v1h-5ZM16 5h1v1h-1ZM16 6h1v1h-1Z"}};
