Object.assign(IM, {
  sbT2: img("@media/sbT2.webp@"),
  sbT9: img("@media/sbT9.webp@"),
  sbTK: img("@media/sbTK.webp@"),
  sbTD: img("@media/sbTD.webp@"),
  sbObj: img("@media/sbObj.webp@"),
  sbWall: img("@media/sbWall.webp@"),
});
/* 6. 막차 잡기 */
{
  let y, vy, jn, ob, nx, sp, dist, st, life, ph, pt, wo, tr, lv, y0, dr, bo, px, say, it, nX, ps, gk, tl;
  /* 실제로 이어지는 길. 숫자는 그 역부터 타는 호선이고, 바뀌는 역이 환승역이다. 성수(10번째) = 400m = 목표, 끝까지 가면 강남역으로 돌아온다 */
  const GAP = 40,
    GO = 10,
    RT = [],
    LC = {
      1: "#0052a4",
      2: "#00a84d",
      3: "#ef7c1c",
      4: "#00a5de",
      5: "#996cac",
      7: "#747f00",
      8: "#e6186c",
      9: "#bdb092",
      K: "#e8a200",
      D: "#d4003b",
    },
    LN = (l) => ({ K: "수인분당선", D: "신분당선" })[l] || l + "호선";
  [
    [2, "강남 역삼"],
    ["K", "선릉 선정릉 강남구청 압구정로데오 서울숲"],
    [2, "왕십리 한양대 뚝섬 성수 건대입구 구의 강변 잠실나루 잠실 잠실새내"],
    [9, "종합운동장 봉은사 삼성중앙 선정릉 언주"],
    ["D", "신논현"],
  ].forEach(([l, t]) => t.split(" ").forEach((n, k) => RT.push({ n, l, t: k === 0 && RT.length > 0 })));
  const stA = (i) => RT[((i % RT.length) + RT.length) % RT.length],
    nxT = (i) => {
      do i++;
      while (!stA(i).t);
      return i;
    };
  /* 배경은 피그마 '3-3 막차 잡기'(그림/막차_원본층/make.js로 만듦). 벽은 215x466도트 한 칸을 반복하고, 415줄이 포포가 달리는 바닥 줄(gy). 화면 아래에 맞춰 놓아서 낮은 화면은 천장이 잘림
   SB : 조각 그림 자리 [왼쪽, 위, 폭, 높이]. st+호선+역이름 = 역명판 */
  const SB = {
    pillar: [0, 0, 22, 233],
    ad0: [23, 0, 94, 150],
    ad1: [118, 0, 94, 150],
    ad2: [213, 0, 94, 150],
    ad3: [308, 0, 94, 150],
    ad4: [403, 0, 94, 150],
    ad5: [498, 0, 94, 150],
    ad6: [0, 234, 94, 150],
    ad7: [95, 234, 94, 150],
    ad8: [190, 234, 94, 150],
    ad9: [285, 234, 94, 150],
    ad10: [380, 234, 94, 150],
    ad11: [475, 234, 94, 150],
    vend: [0, 385, 74, 123],
    lock: [75, 385, 90, 116],
    map: [166, 385, 144, 86],
    sg2: [311, 385, 132, 77],
    sgK: [444, 385, 132, 77],
    sgT: [0, 509, 161, 77],
    cart: [162, 509, 54, 55],
    seat: [217, 509, 114, 53],
    case: [332, 509, 34, 53],
    st2강남: [367, 509, 158, 51],
    st2역삼: [0, 587, 158, 51],
    stK선릉: [159, 587, 158, 51],
    stK선정릉: [318, 587, 158, 51],
    stK강남구청: [477, 587, 158, 51],
    stK압구정로데오: [0, 639, 158, 51],
    stK서울숲: [159, 639, 158, 51],
    st2성수: [318, 639, 158, 51],
    st2잠실: [477, 639, 158, 51],
    st2왕십리: [0, 691, 158, 51],
    st2한양대: [159, 691, 158, 51],
    st2뚝섬: [318, 691, 158, 51],
    st2건대입구: [477, 691, 158, 51],
    st2구의: [0, 743, 158, 51],
    st2강변: [159, 743, 158, 51],
    st2잠실나루: [318, 743, 158, 51],
    st2잠실새내: [477, 743, 158, 51],
    st9종합운동장: [0, 795, 158, 51],
    st9봉은사: [159, 795, 158, 51],
    st9삼성중앙: [318, 795, 158, 51],
    st9선정릉: [477, 795, 158, 51],
    st9언주: [0, 847, 158, 51],
    stD신논현: [159, 847, 158, 51],
    clock: [318, 847, 49, 50],
    bin: [368, 847, 40, 50],
    sign: [409, 847, 42, 45],
    pg0: [452, 847, 42, 42],
    pg1: [495, 847, 42, 42],
    pg2: [538, 847, 42, 42],
    pg3: [581, 847, 42, 42],
    fence: [0, 899, 56, 38],
    cone: [57, 899, 40, 36],
    bag: [98, 899, 48, 35],
    box: [147, 899, 40, 33],
    vent: [188, 899, 72, 28],
  };
  const CUT = {},
    cut = (k, a, b, wx) => {
      if (!IM.sbObj.naturalWidth) return;
      snap((s) => {
        const q = SB[k];
        let c = CUT[k];
        if (!c || c.s !== s) {
          const n = document.createElement("canvas"),
            g = n.getContext("2d");
          n.width = Math.round(q[2] * s * DOT);
          n.height = Math.round(q[3] * s * DOT);
          g.imageSmoothingEnabled = false;
          g.drawImage(IM.sbObj, q[0], q[1], q[2], q[3], 0, 0, n.width, n.height);
          c = CUT[k] = { s, c: n };
        }
        x.drawImage(
          c.c,
          wx === undefined ? Math.round(a * s) : Math.round(a * s) - Math.round(wx * s),
          Math.round(b * s),
        );
      });
    };
  /* 벽의 노선 띠 색 : 테두리, 밝은 줄, 가운데, 그늘 */
  const BD = {
    2: ["#154254", "#4ab391", "#16865f", "#166353"],
    K: ["#895435", "#ffda66", "#edaf36", "#bd8035"],
    9: ["#5f5238", "#ddd2b3", "#b5a377", "#8f7c50"],
    D: ["#6b1a33", "#f27c94", "#cc2450", "#931c3f"],
  };
  /* 노선도 글씨(갈무리 도트)와 호선 표시. 2, 9호선은 동그라미, 분당선과 신분당선은 알약 모양. 색은 벽의 노선 띠(BD)와 같음. a,b 가운데(도트) */
  const LG = {
    2: [
      ".#####.",
      "#######",
      "##...##",
      "##...##",
      "....###",
      "...###.",
      "..###..",
      ".###...",
      "###....",
      "#######",
      "#######",
    ],
    9: [
      ".#####.",
      "#######",
      "##...##",
      "##...##",
      "##...##",
      "#######",
      ".######",
      ".....##",
      "##...##",
      "#######",
      ".#####.",
    ],
    K: [
      ".#...#..####.#.",
      ".#####..#....##",
      ".#...#..####.#.",
      "#######........",
      "...#......###..",
      ".#.......#...#.",
      ".#####....###..",
    ],
    D: [
      "..#..#...#...#..####.#.",
      "..#..#...#####..#....##",
      ".#.#.#...#...#..####.#.",
      "#...##..#######........",
      ".....#.....#......###..",
      ".#.......#.......#...#.",
      ".#####...#####....###..",
    ],
  };
  const disc = (a, b, r, c) => {
    for (let j = -r; j <= r; j++) {
      const h = Math.round(Math.sqrt((r + 0.45) ** 2 - j * j) - 0.5);
      dt2(a - h, b + j, h * 2 + 1, 1, c);
    }
  };
  const mark = (l, a, b, ring) => {
    const g = LG[l],
      c = BD[l],
      w = g[0].length,
      h = g.length,
      k = { "#": "#ffffff" };
    if (w < 9) {
      if (ring) disc(a, b, 10, ring);
      disc(a, b, 9, "#14152f");
      disc(a, b, 8, c[3]);
      disc(a, b - 1, 7, c[2]);
      dt2(a - 3, b - 8, 7, 1, c[1]);
    } else {
      const W = w + 8,
        x0 = a - (W >> 1);
      if (ring) dfill(x0 - 1, b - 8, W + 2, 17, ring, 4);
      dfill(x0, b - 7, W, 15, "#14152f", 4);
      dfill(x0 + 1, b - 6, W - 2, 13, c[3], 3);
      dfill(x0 + 1, b - 6, W - 2, 12, c[2], 3);
      dt2(x0 + 5, b - 6, W - 10, 1, c[1]);
    }
    dmap(g, a - (w >> 1), b - (h >> 1), k);
  };
  /* 벽에 거는 것들의 윗줄(도트). 자판기, 보관함, 의자는 벽 아래 359줄에 닿음 */
  const WY = {
    ad: 163,
    vend: 236,
    lock: 243,
    seat: 306,
    map: 185,
    clock: 154,
    vent: 163,
    sg: 125,
    pillar: 126,
    st: 256,
  };
  /* 장애물 [부딪히는 반폭, 높이]. 그림보다 조금 작게 봐줌 */
  const HB = {
    bag: [30, 34],
    box: [29, 32],
    cone: [24, 35],
    sign: [27, 42],
    fence: [35, 38],
    bin: [28, 50],
    cart: [29, 50],
    case: [22, 50],
  };
  /* 폰처럼 화면이 길면 장면을 최대 40도트 올림(포포가 점프 버튼 바로 위에서 달리지 않게). 아래 빈 곳은 바닥 타일로 채움 */ /* 폰 아래 빈 곳 바닥 : 벽 그림 맨 아래 타일 두 줄(엇갈린 줄눈)을 잘라 44도트 무늬로 이어 붙임 */ let FLO =
    null;
  const flo = () => {
    if (FLO) return FLO;
    const im = IM.sbWall;
    if (!im.naturalWidth) return null;
    const c = document.createElement("canvas");
    c.width = im.naturalWidth;
    c.height = 44;
    const g = c.getContext("2d");
    g.drawImage(im, 0, 443, c.width, 1, 0, 0, c.width, 1);
    g.drawImage(im, 0, 422, c.width, 21, 0, 1, c.width, 21);
    g.drawImage(im, 0, 443, c.width, 22, 0, 22, c.width, 22);
    c.naturalWidth = c.width;
    return (FLO = c);
  };
  const LF = () => Math.max(0, Math.min(40, Math.round(VH / DOT) - 420)),
    gy = () => VH - (51 + LF()) * DOT,
    gb = (d) => VH - (466 + LF() - d) * DOT,
    DR = [33, 143, 253, 363],
    fly = (b) => {
      if (!b.f) {
        b.f = 0.001;
        b.fy = 0;
        b.vx = rnd(-160, 260);
        b.vy = rnd(-620, -420);
      }
    };
  const O = (k) => cut(k, (-SB[k][2] * DOT) / 2, -SB[k][3] * DOT);
  /* 벽 채우기 : 오른쪽 화면 밖에 미리 놓음. 역명판은 그 역에 닿을 때 포포 옆을 지나가게 */
  const deco = () => {
    ps = Math.max(ps, st + 1);
    while (nX < wo + W + 60) {
      const m = ph === 2 ? 1.9 : 1,
        L = wo + (ps * GAP - dist) * 45 * m + 10;
      if (nX + 370 > L) {
        if (L > wo + W + 60) break;
        const a = stA(ps),
          X = Math.max(nX, L);
        it.push({ k: "st" + a.l + a.n, X, y: WY.st, ar: a.l });
        nX = X + 350;
        ps++;
        continue;
      }
      const put = (k, y) => {
          it.push({ k, X: nX, y });
          nX += (SB[k][2] + 14) * DOT;
        },
        ad = () => put("ad" + ((gk * 5 + (gk % 12) + it.length) % 12), WY.ad),
        l = stA(st).l,
        nt = stA(nxT(st)).l;
      [
        () => {
          ad();
          ad();
        },
        () => {
          put("clock", WY.clock);
          ad();
        },
        () => {
          put("vend", WY.vend);
          put("lock", WY.lock);
        },
        () => {
          put("map", WY.map);
        },
        () => {
          put(
            nt === "K" && l !== "K" ? "sgT" : l === "K" ? "sgK" : l === 2 ? "sg2" : "vent",
            l === 2 || l === "K" ? WY.sg : WY.vent,
          );
          put("vent", WY.vent);
        },
        () => {
          put("seat", WY.seat);
        },
      ][gk % 6]();
      gk++;
      if (gk % 2) put("pillar", WY.pillar);
      nX += 20;
    }
    it = it.filter((o) => o.X - wo > -320);
  };
  games.push({
    instructions: {
      g: "강남역에서 성수역까지 막차를 타고 가요",
      m: "화면을 누르면 점프, 공중에서 한 번 더!",
      pc: "Space로 점프, 공중에서 한 번 더!",
      w: "환승역에 닿으면 저절로 지하철을 타요! 그때 연타하면 더 빨라요",
    },
    id: "mg.run",
    title: "막차 잡기",
    bg: "#1f5f4e",
    goal: 400,
    unit: "m",
    fever: "환승 피버!!",
    fevSub: "지하철 타고 슝슝!",
    fevDur: 3.4,
    fevEnd: "이번 역에서 내려요!",
    fevBye: "다시 달려요!",
    noGauge: 1,
    fevTxtY: TOP + 112,
    ramp: [42, 1.65],
    fevY: 254,
    hint: "누르면 점프, 공중에서 한 번 더!",
    pad: [{ t: "점프", c: "#8bdc2f" }],
    coach: {
      steps: [
        {
          t: "누르면 점프해요",
          s: "직접 눌러 봐요",
          pc: "밝은 곳이나 Space를 눌러 봐요",
          holes: () => coTap({ x: 16, y: gy() - 190, w: 108, h: 206 }),
          act: () => games[0].press(),
        },
        {
          t: "공중에서 한 번 더 뛸 수 있어요",
          s: "점프한 다음 바로 또 눌러 봐요",
          pc: "점프한 다음 바로 또 눌러 봐요",
          holes: () => coTap({ x: 16, y: gy() - 190, w: 108, h: 206 }),
          act() {
            games[0].press();
            return jn > 1 || "more";
          },
        },
        coGoal("하트를 지키며 멀리 가면 별을 받아요", "장애물에 부딪히면 하트가 줄어요. 환승역에서는 저절로 지하철을 타요. 그때 연타하면 더 빨라요"),
      ],
      /* 두 번 누를 틈이 있게 조금 느리게 뛴다 */
      move(dt) {
        vy += 1750 * dt * 0.6;
        y += vy * dt * 0.6;
        if (y >= 0) y = vy = jn = 0;
      },
    },
    init() {
      y = 0;
      vy = 0;
      jn = 0;
      ob = [];
      nx = 1.2;
      sp = 250;
      dist = 0;
      st = 0;
      life = 3;
      ph = 0;
      pt = 9;
      wo = 0;
      tr = -600;
      lv = 0;
      y0 = 0;
      dr = 0;
      bo = 0;
      px = 0;
      say = 0;
      tl = "K";
      it = [{ k: "st2강남", X: 150, y: WY.st, ar: 2 }];
      nX = 500;
      ps = 1;
      gk = 0;
      deco();
    },
    onFeverEnd() {
      ph = 3;
      pt = 0;
      bo = 0;
      ob.forEach(fly);
    },
    press() {
      if (ph === 2) {
        bo = Math.min(1, bo + 0.3);
        beep(220 + bo * 260, 420 + bo * 300, 0.07, "square", 0.035);
        return;
      }
      if (ph) return;
      if (jn < 2) {
        vy = jn ? -560 : -640;
        jn++;
        beep(330 + jn * 90, 700, 0.12);
      }
    },
    down() {
      hit(0);
      key[0] = false;
    },
    /* ph : 0 달리기, 1 올라타기, 2 지하철, 3 뛰어내리기. 포포와 지하철은 한 번도 멈추지 않는다
    tr : 포포가 타는 문의 화면 위치(70 = 포포 옆), wo : 뒤 벽이 흘러간 거리, px : 문에서 안쪽으로 걸어간 거리 */
    step(dt) {
      pt += dt;
      bo = Math.max(0, bo - dt * 0.9);
      const base = 240 + Math.min(175, T * 2.8);
      sp = ph === 2 ? base * (1.45 + bo * 0.75) : base;
      dist += (sp * dt) / 45;
      wo += sp * dt * (ph === 2 ? 1.9 : 1);
      S = Math.max(S, Math.floor(dist + 1e-6));
      let op = 0;
      if (ph === 1) {
        tr += (70 - tr) * Math.min(1, dt * 14);
        op = pt < 0.2 ? 1 : 0;
        if (pt >= 0.4) {
          ph = 2;
          pt = 0;
          beep(160, 620, 0.5, "sawtooth", 0.045);
        }
      } else if (ph === 2) {
        const e = fevT < 0.45;
        tr += ((e ? 70 : 104 + Math.sin(T * 2.6) * 9) - tr) * Math.min(1, dt * (e ? 9 : 3));
        op = fevT < 0.12 ? 1 : 0;
      } else if (ph === 3) {
        tr += (70 - tr) * Math.min(1, dt * 14);
        op = 1;
        if (pt >= 0.3) {
          ph = 0;
          pt = 0;
          lv = 1;
          y = 0;
          vy = 0;
          jn = 0;
          nx = 0.9;
        }
      } else if (lv) {
        tr = 70 + 90 * pt + 620 * pt * pt;
        if (tr > W + 980) {
          lv = 0;
          tr = -600;
        }
      } else {
        if (tr <= -470) tl = stA(nxT(st)).l;
        const left = ((nxT(st) * GAP - dist) * 45) / sp,
          q = clamp((1.7 - left) / 1.45, 0, 1);
        tr = -470 + 540 * (1 - (1 - q) ** 2);
        op = q > 0.7 ? 1 : 0;
        if (q > 0 && !say) {
          say = 1;
          pop(LN(stA(nxT(st)).l) + "이 와요!", W / 2, 202, "#fff", MID);
          beep(520, 660, 0.25, "triangle", 0.07);
        }
        if (!q) say = 0;
      }
      deco();
      dr += (op - dr) * Math.min(1, dt * 18);
      px += ((ph === 2 && fevT > 0.45 ? 118 : 0) - px) * Math.min(1, dt * 9);
      const s = Math.floor(dist / GAP + 1e-6);
      if (s > st) {
        st = s;
        const a = stA(st);
        if (a.t) {
          G.fever = LN(a.l) + " 환승!";
          if (FEV()) fevT = 0;
          else {
            ph = 1;
            pt = 0;
            y0 = y;
            y = 0;
            vy = 0;
            jn = 0;
            ob.forEach(fly);
          }
          fev = 0;
          feed(1);
        } else {
          if ((!FEV() && !say) || st === GO)
            pop(
              st === GO ? "성수역 도착!" : a.n + "역",
              W / 2,
              st === GO ? 344 : 192,
              YEL,
              st === GO ? MID : MID,
            );
          beep(784, 1047, 0.2, "triangle", 0.07);
        }
      }
      if (!ph) {
        vy += 1750 * dt;
        y += vy * dt;
      }
      if (y >= 0) {
        y = 0;
        vy = 0;
        jn = 0;
      }
      if (ph !== 1 && ph !== 3 && (nx -= dt) <= 0) {
        const r = Math.random();
        nx = rnd(1.25, 2) * Math.max(0.76, (250 / sp) * 1.15);
        if (r < 0.2 && T > 13) ob.push({ k: "bird", x: W + 40, h: rnd(92, 120) });
        else if (T > 26 && Math.random() < 0.18) ob.push({ k: "cone", x: W + 50 }, { k: "box", x: W + 108 });
        else
          ob.push({
            k: pick(
              T < 12
                ? ["bag", "box", "cone", "sign"]
                : T < 24
                  ? ["bag", "box", "cone", "sign", "fence", "bin"]
                  : ["bag", "box", "cone", "sign", "fence", "bin", "cart", "case"],
            ),
            x: W + 50,
          });
      }
      for (const b of ob) {
        if (b.f) {
          b.f += dt;
          b.x += b.vx * dt;
          b.fy += b.vy * dt;
          b.vy += 900 * dt;
          continue;
        }
        b.x -= sp * dt * (b.k === "bird" ? 1.2 : 1);
        if (ph) {
          if (b.x < W - 30) {
            fly(b);
            burst(b.x, gy() - 30, PARTY, 8);
            beep(200, 700, 0.1, "square", 0.04);
          }
          continue;
        }
        const hitp =
          b.k === "bird"
            ? Math.abs(b.x - 70) < 27 && -y + 66 > b.h - 12 && -y < b.h + 10
            : Math.abs(b.x - 70) < HB[b.k][0] && -y < HB[b.k][1];
        if (hitp && !b.dead && inv <= 0) {
          life--;
          inv = HITT;
          shake = 1;
          bad();
          pop("아야!", 80, gy() - 100, BAD);
          if (life <= 0) {
            feat();
            return end();
          }
        }
      }
      ob = ob.filter((b) => b.x > -60 && !b.dead && !(b.f > 1.2));
    },
    draw() {
      const F = FEV(),
        cur = stA(st),
        lc = LC[cur.l],
        g0 = gb(0);
      x.fillStyle = "#243350";
      x.fillRect(0, 0, W, VH);
      strip(IM.sbWall, wo / DOT, g0);
      if (LF()) {
        const tl = flo();
        if (tl)
          for (let k = 0; gb(466) + k * 44 * DOT < VH; k++) {
            x.save();
            x.beginPath();
            x.rect(0, gb(466), W, VH);
            x.clip();
            strip(tl, wo / DOT, gb(466) + k * 44 * DOT);
            x.restore();
          }
      }
      const box = (u, v, w, h, c) =>
        snap((s) => {
          x.fillStyle = c;
          const t = Math.round(v * s);
          x.fillRect(Math.round(u * s), t, Math.round(w * s), Math.round((v + h) * s) - t);
        });
      BD[cur.l].forEach((c, k) => box(0, gb([272, 273, 274, 286][k]), W, [17, 1, 12, 2][k] * DOT, c));
      for (const o of it) {
        cut(o.k, o.X, gb(o.y), wo);
        if (o.ar)
          for (const [u, v, w, h] of [
            [0, 279, 11, 3],
            [6, 275, 3, 3],
            [8, 277, 3, 3],
            [10, 279, 3, 3],
            [8, 281, 3, 3],
            [6, 283, 3, 3],
          ])
            snap((s) => {
              x.fillStyle = o.ar === "K" ? "#5a3a26" : "#fffadb";
              x.fillRect(
                Math.round((o.X + (164 + u) * DOT) * s) - Math.round(wo * s),
                Math.round(gb(v) * s),
                Math.round(w * DOT * s),
                Math.round(h * DOT * s),
              );
            });
      }
      if (F || ph) {
        x.globalAlpha = 0.08;
        x.fillStyle = lc;
        x.fillRect(0, 0, W, gb(359));
        x.globalAlpha = 1;
      }
      /* 열차 : 한 량 430x134도트를 두 량 이어서. 앞 량의 둘째 문(가운데 160도트)이 tr. 문 색은 타는 호선(tl) 색 */
      const im = IM["sbT" + tl];
      if (tr > -470 && tr < W + 980 && im.naturalWidth) {
        const sk = Math.round(Math.sin(T * (ph === 2 ? 38 : 26)) * (ph === 2 ? 1 : 0.6)) * DOT,
          ty = gb(274) + sk,
          LX = tr - 160 * DOT,
          CW = 430 * DOT;
        /* 열차에서 [u,v,w,h]도트를 잘라 du만큼 밀어 그리기 */
        const part = (ox, u, v, w, h, du) =>
          snap((s) => {
            const k = s * DOT,
              B = bigOf(im, s),
              l = Math.round(u * k),
              t = Math.round(v * k),
              r = Math.min(B.width, Math.round((u + w) * k)),
              e = Math.min(B.height, Math.round((v + h) * k));
            if (r > l)
              x.drawImage(
                B,
                l,
                t,
                r - l,
                e - t,
                Math.round(ox * s) + l + Math.round(du * k),
                Math.round(ty * s) + t,
                r - l,
                e - t,
              );
          });
        for (const ox of [LX - CW, LX])
          if (ox < W && ox + CW > 0) {
            part(ox, 0, 0, 430, 134, 0);
            if (dr > 0.02)
              for (const d of DR) {
                const q = (v, h, c) => box(ox + d * DOT, ty + v * DOT, 34 * DOT, h * DOT, c);
                q(30, 77, "#ffe3a0");
                q(30, 5, "#fffadb");
                q(52, 2, "#c69769");
                q(54, 30, "#61819a");
                q(84, 4, "#3c566e");
                q(88, 19, "#586e8a");
                q(104, 3, "#ffcf46");
              }
          }
        if (ph === 2 || (ph === 1 && pt >= 0.2) || (ph === 3 && pt < 0.06))
          rideA(() => {
            x.save();
            x.beginPath();
            for (const [u, v, w, h] of [
              [143, 30, 34, 77],
              [186, 40, 26, 28],
              [218, 40, 26, 28],
            ])
              x.rect(LX + u * DOT, ty + v * DOT, w * DOT, h * DOT);
            x.clip();
            const u = px / 118;
            cocoAt(
              tr + px,
              ty +
                (106 - u * 28) * DOT -
                (ph === 2 ? Math.abs(Math.sin(T * (9 + bo * 14))) * (3 + bo * 6) : 0),
              CAT2,
              1,
              1,
              0,
              u > 0.1 && u < 0.9 ? 3 + (Math.floor(T * 9) % 2) : u < 0.5 ? 2 : -1,
              1,
            );
            x.restore();
          });
        const k = Math.round(dr * 14);
        for (const ox of [LX - CW, LX])
          if (ox < W && ox + CW > 0)
            for (const d of DR)
              if (k || d === 143) {
                part(ox, d + k, 30, 16 - k, 77, -k);
                part(ox, d + 18, 30, 16 - k, 77, k);
                if (!k) part(ox, d + 16, 30, 2, 77, 0);
              }
      }
      if (ph === 2) {
        for (let k = 0; k < 12 + bo * 16; k++)
          box(
            ((k * 71 - ((T * 1500) % 600) + 1200) % (W + 120)) - 120,
            TOP + 96 + ((k * 53) % (H - 240)),
            54 * DOT,
            DOT,
            "rgb(255 255 255/.7)",
          );
        txt("연타하면 더 빨라요!", W / 2, gb(262), 20, bo > 0.05 ? YEL : "#fff", {
          st: INK,
          k: 1 + bo * 0.25,
        });
      }
      for (const b of ob) {
        const p = b.k === "bird";
        at(
          b.x,
          p ? gy() - b.h + (b.f ? b.fy : 0) : gy() + 6 + (b.f ? b.fy : 0),
          () => (p ? bird(T) : O(b.k)),
          1,
          1,
          b.f ? b.f * 9 : 0,
        );
      }
      /* 달리던 그대로 올라타고 뛰어내린다 */
      const ou = ph === 1 ? clamp(pt / 0.2, 0, 1) : ph === 3 ? 1 - clamp((pt - 0.06) / 0.24, 0, 1) : 0,
        run = 3 + (Math.floor(T * 9) % 2),
        E = gy() + 3 - gb(380);
      if ((ph === 1 && pt < 0.2) || (ph === 3 && pt >= 0.06)) {
        ell(70, gy() + 4 - ou * 20, 24, 5, "rgb(0 0 0/.25)");
        cocoAt(
          70 + (tr - 70) * ou,
          gy() + 3 + (ph === 1 ? y0 * (1 - ou) : 0) - ou * E - Math.sin(ou * Math.PI) * 24,
          CAT2,
          1,
          1,
          0,
          2,
          1,
        );
      }
      if (!ph) {
        ell(70, gy() + 4, 24, 5, "rgb(0 0 0/.25)");
        cocoAt(70, gy() + y + 3, CAT2, y < 0 ? -1 : 1, 1, 0, y < 0 ? 2 : run, 1); /* 점프 그림만 좌우 반전 */
      }
    },
    top() {
      hearts(life);
      /* 작은 노선도 : 포포는 제자리, 역이 왼쪽으로 지나간다 */
      const p = dist / GAP,
        X0 = 56,
        SG = 40,
        ly = 83,
        cur = stA(st);
      let n = st + 1;
      while (!stA(n).t && n < st + 30) n++;
      dfill(12, 50, 191, 46, "rgb(12 8 32/.35)", 4);
      dbox(12, 49, 191, 45, PAPER, EDGE);
      const bw = LG[cur.l][0].length < 9 ? 19 : LG[cur.l][0].length + 8;
      mark(cur.l, 17 + (bw >> 1), 62);
      txt(cur.n, (17 + bw + 4) * DOT, 62 * DOT + 7.5, cur.n.length > 5 ? 17 : 20, "#14152f", { al: "left", max: 112 });
      txt(stA(n).n + " 환승까지 " + (n - st) + "역", W - 32, 62 * DOT + 5, 11.5, "#555c74", {
        max: 122,
        sans: 1,
        w: 700,
        al: "right",
      });
      x.save();
      x.beginPath();
      x.rect(14 * DOT, 50 * DOT, 187 * DOT, 43 * DOT);
      x.clip();
      const qx = (i) => X0 + Math.round((i - p) * SG),
        i0 = Math.max(0, st - 2);
      /* 노선 : 벽의 띠처럼 테두리, 밝은 줄, 가운데, 그늘 */
      for (let i = i0; i < st + 7; i++) {
        const c = BD[stA(i).l],
          l = qx(i),
          w = qx(i + 1) - l;
        [
          [-3, 7, "#14152f"],
          [-2, 5, c[2]],
          [-2, 1, c[1]],
          [2, 1, c[3]],
        ].forEach(([v, h, k]) => dt2(l, ly + v, w, h, k));
      }
      if (i0 === 0) dt2(qx(0) - 1, ly - 2, 1, 5, "#14152f");
      for (let i = i0; i < st + 7; i++) {
        const a = stA(i),
          q = qx(i);
        if (a.t) mark(a.l, q, ly - 1, PAPER);
        else {
          disc(q, ly, 5, "#14152f");
          disc(q, ly, 4, BD[a.l][1]);
          disc(q, ly, 3, i === GO ? "#ffe05c" : "#ffffff");
        }
      }
      if (ph === 2) {
        /* 타는 동안은 작은 지하철 */ const c = BD[cur.l],
          u = X0 - 15,
          v = ly - 12 + (Math.floor(T * 14) % 2);
        dfill(u, v, 32, 13, "#14152f", 3);
        dfill(u + 1, v + 1, 30, 11, "#e8eef4", 2);
        dt2(u + 1, v + 8, 30, 2, c[2]);
        dt2(u + 1, v + 10, 30, 1, "#aebccb");
        for (const k of [3, 10, 17]) dt2(u + k, v + 3, 5, 4, "#2c4a6e");
        dt2(u + 24, v + 3, 5, 4, "#ffe3a0");
        dt2(u + 30, v + 7, 1, 2, "#ffe05c");
        for (const k of [4, 23]) dt2(u + k, v + 12, 5, 2, "#14152f");
      } else cocoAt(X0 * DOT, (ly + 5) * DOT, CAT2 / 2, 1, 1, 0, 3 + (Math.floor(T * 9) % 2), 2);
      x.restore();
    },
  });
}
