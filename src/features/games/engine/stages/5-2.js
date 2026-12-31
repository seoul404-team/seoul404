/* 7. 달고나 */
{
  let pts,
    idx,
    tol,
    left,
    crack,
    round,
    cool,
    lick,
    lastP,
    down,
    lastT = 0,
    spd = 0;
  const BG = img("@media/5-2-1.webp@"),
    TB = img("@media/5-2-2.webp@"),
    CK = img("@media/5-2-3.webp@"),
    ND = img("@media/5-2-5.webp@");
  let tod = 0,
    gk = "",
    gb = null;
  /* 달고나에 눌린 홈 : 215x220 (가운데 107,110) 1도트 = 1px 그림. 모양이 바뀌거나 더 잘랐을 때만 다시 그림 */
  const LC = document.createElement("canvas");
  LC.width = 215;
  LC.height = 220;
  const lc = LC.getContext("2d");
  const dot = (p) => [Math.round(107 + p[0] / DOT), Math.round(110 + p[1] / DOT)];
  const walk = (a, b, fn) => {
    let n = 0;
    for (let i = a; i < b; i++) {
      const [p, q] = dot(pts[i]),
        [u, v] = dot(pts[i + 1]),
        m = Math.max(Math.abs(u - p), Math.abs(v - q));
      for (let k = 0; k < m; k++)
        fn(Math.round(p + ((u - p) * k) / m), Math.round(q + ((v - q) * k) / m), n++);
    }
  };
  const groove = () => {
    const k = round + "/" + NP + "/" + pts[1] + "/" + idx;
    if (k === gk) return;
    const K = round + "/" + tol;
    if (!gb || gb.K !== K) {
      gb = { K, m: new Uint8Array(215 * 220) };
      const r = (tol * 0.75) / DOT,
        R = Math.ceil(r);
      walk(0, NP, (a, b) => {
        for (let v = -R; v <= R; v++)
          for (let u = -R; u <= R; u++) if (u * u + v * v <= r * r) gb.m[(b + v) * 215 + a + u] = 1;
      });
    }
    gk = k;
    const m = gb.m,
      o = lc.createImageData(215, 220),
      d = o.data,
      P = (x, y, c) => {
        const i = (y * 215 + x) * 4;
        d[i] = c >> 16;
        d[i + 1] = (c >> 8) & 255;
        d[i + 2] = c & 255;
        d[i + 3] = 255;
      },
      on = (x, y) => m[y * 215 + x];
    for (let y = 1; y < 219; y++)
      for (let x = 1; x < 214; x++)
        if (on(x, y)) {
          const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5,
            f = h - Math.floor(h);
          P(
            x,
            y,
            !on(x - 1, y) || !on(x, y - 1)
              ? 0xb06c1c
              : !on(x + 1, y) || !on(x, y + 1)
                ? 0xffdf92
                : f > 0.985
                  ? 0xc07a1e
                  : f < 0.012
                    ? 0xf4c05a
                    : 0xdb9529,
          );
        }
    /* 앞으로 자를 선 = 점선, 자른 선 = 깊게 파인 홈 */
    walk(idx, NP, (a, b, n) => {
      if (n % 7 < 4) {
        P(a, b, 0x7a4412);
        P(a + 1, b, 0x7a4412);
        P(a, b + 1, 0x7a4412);
        P(a + 1, b + 1, 0xf2bc58);
      }
    });
    walk(0, idx, (a, b) => {
      for (let v = -1; v < 3; v++)
        for (let u = -1; u < 3; u++)
          if (!((u < 0 || u > 1) && (v < 0 || v > 1))) P(a + u, b + v, u + v > 2 ? 0xffe6a8 : 0x8a4c14);
    });
    walk(0, idx, (a, b) => {
      P(a, b, 0x3c1c06);
      P(a + 1, b, 0x3c1c06);
      P(a, b + 1, 0x3c1c06);
      P(a + 1, b + 1, 0x5a2e0a);
    });
    lc.putImageData(o, 0, 0);
  };
  const spr = (im, u, w, h, X, Y, v = 0) =>
    snap((s) => {
      const k = s * DOT,
        r = (n) => Math.round(n * k);
      x.drawImage(
        bigOf(im, s),
        r(u),
        r(v),
        r(u + w) - r(u),
        r(v + h) - r(v),
        r(X),
        r(Y),
        r(X + w) - r(X),
        r(Y + h) - r(Y),
      );
    });
  /* 도트 화살표 */
  const arrow = (a, b, r) => {
    const c = Math.cos(r),
      q = Math.sin(r),
      IN = (u, v, g) => {
        const f = u * c + v * q,
          n = -u * q + v * c;
        return f > -4 - g && f < 6 + g * 1.6 && Math.abs(n) <= (6 - f) * 0.62 + g * 1.3;
      };
    for (const [g, k] of [
      [1.1, "#fff6e0"],
      [0, "#e8342e"],
    ])
      for (let v = -8; v < 9; v++) {
        let st = null;
        for (let u = -8; u < 10; u++) {
          const i = u < 9 && IN(u, v, g);
          if (i && st === null) st = u;
          if (!i && st !== null) {
            dt2(a + st, b + v, u - st, 1, k);
            st = null;
          }
        }
      }
  };
  const SH = [
    [
      "동그라미",
      (n) => {
        const a = n * 6.2832;
        return [Math.sin(a) * 80, -Math.cos(a) * 80];
      },
    ],
    [
      "별",
      (n) => {
        const k = n * 10,
          i = Math.floor(k) % 10,
          f = k % 1,
          p = (j) => {
            const a = j * 0.62832,
              r = j % 2 ? 42 : 98;
            return [Math.sin(a) * r, -Math.cos(a) * r];
          };
        const a = p(i),
          b = p((i + 1) % 10);
        return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      },
    ],
    [
      "하트",
      (n) => {
        const a = n * 6.2832;
        return [
          80 * Math.sin(a) ** 3,
          -(65 * Math.cos(a) - 25 * Math.cos(2 * a) - 10 * Math.cos(3 * a) - 5 * Math.cos(4 * a)),
        ];
      },
    ],
    [
      "남산타워",
      (n) =>
        poly(n, [
          [0, -105],
          [10, -60],
          [34, -52],
          [26, -28],
          [12, -24],
          [14, 50],
          [44, 90],
          [-44, 90],
          [-14, 50],
          [-12, -24],
          [-26, -28],
          [-34, -52],
          [-10, -60],
        ]),
    ],
    [
      "집",
      (n) =>
        poly(n, [
          [0, -92],
          [92, -18],
          [62, -18],
          [62, 80],
          [-62, 80],
          [-62, -18],
          [-92, -18],
        ]),
    ],
    [
      "우산",
      (n) =>
        poly(n, [
          [0, -92],
          [46, -76],
          [82, -38],
          [92, 4],
          [6, 4],
          [6, 70],
          [-8, 86],
          [-30, 80],
          [-32, 60],
          [-20, 62],
          [-14, 70],
          [-6, 62],
          [-6, 4],
          [-92, 4],
          [-82, -38],
          [-46, -76],
        ]),
    ],
    [
      "궁궐",
      (n) =>
        poly(n, [
          [40, -104],
          [56, -84],
          [86, -76],
          [80, -62],
          [56, -62],
          [56, -40],
          [84, -30],
          [118, -24],
          [110, -6],
          [80, -6],
          [80, 64],
          [104, 64],
          [104, 86],
          [32, 86],
          [32, 34],
          [18, 14],
          [0, 8],
          [-18, 14],
          [-32, 34],
          [-32, 86],
          [-104, 86],
          [-104, 64],
          [-80, 64],
          [-80, -6],
          [-110, -6],
          [-118, -24],
          [-84, -30],
          [-56, -40],
          [-56, -62],
          [-80, -62],
          [-86, -76],
          [-56, -84],
          [-40, -104],
        ]),
    ],
    [
      "눈꽃",
      (n) =>
        poly(n, [
          [-8, -118],
          [8, -118],
          [8, -75],
          [19, -86],
          [30, -74],
          [8, -52],
          [8, -24],
          [16.8, -18.9],
          [41, -32.9],
          [49.1, -63],
          [65, -59.5],
          [61, -44.4],
          [98.2, -65.9],
          [106.2, -52.1],
          [69, -30.6],
          [84, -26.5],
          [79.1, -11],
          [49, -19.1],
          [24.8, -5.1],
          [24.8, 5.1],
          [49, 19.1],
          [79.1, 11],
          [84, 26.5],
          [69, 30.6],
          [106.2, 52.1],
          [98.2, 65.9],
          [61, 44.4],
          [65, 59.5],
          [49.1, 63],
          [41, 32.9],
          [16.8, 18.9],
          [8, 24],
          [8, 52],
          [30, 74],
          [19, 86],
          [8, 75],
          [8, 118],
          [-8, 118],
          [-8, 75],
          [-19, 86],
          [-30, 74],
          [-8, 52],
          [-8, 24],
          [-16.8, 18.9],
          [-41, 32.9],
          [-49.1, 63],
          [-65, 59.5],
          [-61, 44.4],
          [-98.2, 65.9],
          [-106.2, 52.1],
          [-69, 30.6],
          [-84, 26.5],
          [-79.1, 11],
          [-49, 19.1],
          [-24.8, 5.1],
          [-24.8, -5.1],
          [-49, -19.1],
          [-79.1, -11],
          [-84, -26.5],
          [-69, -30.6],
          [-106.2, -52.1],
          [-98.2, -65.9],
          [-61, -44.4],
          [-65, -59.5],
          [-49.1, -63],
          [-41, -32.9],
          [-16.8, -18.9],
          [-8, -24],
          [-8, -52],
          [-30, -74],
          [-19, -86],
          [-8, -75],
        ]),
    ],
  ];
  const poly = (n, v) => {
    let L = [],
      s = 0;
    v.forEach((p, i) => {
      const q = v[(i + 1) % v.length],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      L.push(l);
      s += l;
    });
    let t = n * s;
    for (let i = 0; i < v.length; i++) {
      if (t <= L[i] || i === v.length - 1) {
        const f = Math.min(1, t / L[i]),
          p = v[i],
          q = v[(i + 1) % v.length];
        return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
      }
      t -= L[i];
    }
  };
  const CY = () => Math.round((VH + 100) / 2);
  let NP = 180;
  // 판마다: [모양, 선 두께, 시간, 점 개수]. 뒤로 갈수록 모양이 복잡
  const LVS = [
    ["하트", 28, 28, 180],
    ["별", 25, 28, 180],
    ["우산", 23, 30, 200],
    ["궁궐", 21, 42, 300],
    ["눈꽃", 20, 52, 440],
  ];
  let st0,
    stamp = 0;
  const STP = 0.85;
  /* 누르개 : 가운데 (a,b) 도트, 반지름 r. 은색 판과 나무 손잡이 */
  const presser = (a, b, r) => {
    const row = (q, c, dy = 0) => {
      for (let j = -q; j <= q; j++) {
        const h = Math.round(Math.sqrt((q + 0.45) ** 2 - j * j) - 0.5);
        dt2(a - h, b + j + dy, h * 2 + 1, 1, c);
      }
    };
    row(r, "#14152f");
    row(r - 1, "#7c88a8");
    row(r - 3, "#d4dbe8", -1);
    row(r - 5, "#b4bed2");
    row(r - 6, "#c8d0e0");
    for (let i = 0; i < 40; i++) {
      const t = -2.9 + i * 0.04;
      dt2(a + Math.round(Math.cos(t) * (r - 3)), b - 1 + Math.round(Math.sin(t) * (r - 3)), 1, 1, "#ffffff");
    }
    /* 판에 새긴 이번 모양 */ const k = (r - 12) / 100 / DOT;
    for (let i = 0; i < NP; i += 2) {
      const p = pts[i];
      dt2(a + Math.round(p[0] * k), b + Math.round(p[1] * k), 1, 1, "#7c88a8");
      dt2(a + Math.round(p[0] * k), b + 1 + Math.round(p[1] * k), 1, 1, "#eef2fa");
    }
    row(10, "#14152f");
    row(9, "#a8642a");
    row(6, "#d99a55", -1);
    dt2(a - 4, b - 6, 3, 2, "#ffd8a0");
  };
  games.push({
    instructions: {
      g: "달고나 모양이 깨지지 않게 떼어내요",
      m: "빨간 점부터 손가락으로 선을 따라 그어요",
      pc: "Space로 바늘을 놓고 방향키로 그려요",
      w: "갈수록 선이 좁아지고, 너무 빨리 그으면 금이 가요",
      f: "drag",
    },
    id: "mg.dalgona",
    dot: 1,
    title: "달고나 뽑기",
    bg: "#7a4516",
    goal: 1200,
    unit: "점",
    hint: "빨간 점부터 손가락으로 천천히 그어요",
    pad: [],
    keyboard: [["Space", "바늘 놓기·떼기"], ["← ↑ ↓ →", "선 긋기"]],
    coach: {
      steps: [
        {
          t: "빨간 점부터 선을 따라 그어요",
          s: "손가락을 떼지 말고 천천히 따라가 봐요",
          pc: "Space로 시작하고 방향키로 선을 따라가요",
          miss: "빨간 점에서 시작해 선을 따라가 봐요",
          enter() {
            down = false;
          },
          holes() {
            return [
              { x: W / 2 - 150, y: CY() - 150, w: 300, h: 300, k: 0, at: [150 + pts[idx][0], 150 + pts[idx][1]] },
            ];
          },
          drag: {
            down(a, b) {
              down = Math.hypot(pts[idx][0] - a + W / 2, pts[idx][1] - b + CY()) < tol * 1.6;
              return down ? null : false;
            },
            move(a, b) {
              if (!down) return null;
              a -= W / 2;
              b -= CY();
              const near = (k) => Math.hypot(pts[k][0] - a, pts[k][1] - b);
              /* 반대 방향으로 그어도 된다 */
              if (idx === 0 && near(0) < 8) return null;
              if (idx === 0 && near(NP - 8) < 9 && near(NP - 8) < near(8)) pts.reverse();
              let far = Infinity;
              const limit = Math.min(NP, idx + 9);
              for (let k = idx; k <= limit; k++) {
                const d = near(k);
                if (d >= far) continue;
                far = d;
                if (d < tol) idx = k;
              }
              if (idx > NP * 0.2) return true;
              if (far < tol * 2) return null;
              down = false;
              return false;
            },
            up() {
              down = false;
            },
          },
        },
        coGoal("끝까지 떼어내면 점수와 별을 받아요", "선을 벗어나면 금이 가고 하트가 줄어요. 갈수록 선이 좁아지고, 너무 빨라도 금이 가요"),
      ],
      move(dt) {
        stamp = Math.max(0, stamp - dt);
      },
    },
    init() {
      round = 0;
      crack = 0;
      tod = 0;
      this.next();
    },
    lim() {
      return Math.max(380, 900 - (round - 3) * 70);
    },
    next() {
      const L =
          round < 5
            ? LVS[round]
            : [
                SH[(round * 3) % SH.length][0],
                Math.max(11, 19 - (round - 5) * 1.5),
                Math.max(20, 46 - (round - 5) * 3),
                320,
              ],
        s = SH.find((v) => v[0] === L[0]);
      if (round === 5) pop("이제부터 진짜 어려워요!", W / 2, TOP + 120, "#fff", MID);
      this.needle = null;
      this.nm = s[0];
      NP = L[3];
      if (round) pop("이번엔 " + L[0] + "!", W / 2, TOP + 84, "#fff", MID);
      pts = Array.from({ length: NP + 1 }, (_, i) => s[1]((i / NP) % 1).map((v) => v * 1.12));
      idx = 0;
      stamp = 1.3;
      tol = L[1];
      left = st0 = L[2];
      cool = 0;
      lick = 0;
      down = false;
    },
    keyInput(direction, drag = this) {
      if (stamp > 0 || cool > 0) return;
      if (!direction) {
        if (this.needle) return this.resetInput();
        const [a, b] = pts[idx];
        const start = [W / 2 + a, CY() + b];
        drag.down(...start);
        this.needle = start;
        return;
      }
      if (!this.needle || !down) return;
      const [dx, dy] = direction;
      const [a, b] = this.needle;
      this.needle = [a + 3 * dx, b + 3 * dy];
      const result = drag.move(...this.needle);
      if (drag !== this) coachResult(result);
      if (!down) this.needle = null;
    },
    resetInput() {
      this.needle = null;
      down = false;
    },
    down(a, b) {
      this.needle = null;
      down = true;
      lastP = [a, b];
      lastT = performance.now();
      spd = 0;
      this.tr(a, b);
    },
    move(a, b) {
      if (!down) return;
      const now = performance.now(),
        dm = (now - lastT) / 1000;
      lastT = now;
      if (dm > 0) {
        spd = spd * 0.6 + (Math.hypot(a - lastP[0], b - lastP[1]) / dm) * 0.4;
        if (round >= 3 && spd > this.lim() && cool <= 0 && idx > 0) {
          crack++;
          cool = 0.7;
          down = false;
          shake = 1;
          bad();
          pop(crack >= 3 ? "와장창!" : "너무 빨라서 금이 갔어!", W / 2, CY() - 60, BAD, MID);
          if (crack >= 3) {
            feat();
            end();
          }
          return;
        }
      }
      const [p, q] = lastP,
        n = Math.max(1, Math.ceil(Math.hypot(a - p, b - q) / 5));
      for (let i = 1; i <= n && down; i++) this.tr(p + ((a - p) * i) / n, q + ((b - q) * i) / n);
      lastP = [a, b];
    },
    up() {
      down = false;
    },
    tr(a, b) {
      if (cool > 0 || mode !== "play" || stamp > 0) return;
      a -= W / 2;
      b -= CY();
      let bi = -1,
        bd = 1e9,
        md = 1e9;
      for (let i = Math.max(0, idx - 8); i <= Math.min(NP, idx + 9); i++) {
        const d = Math.hypot(pts[i][0] - a, pts[i][1] - b);
        md = Math.min(md, d);
        if (i >= idx && d < bd) {
          bd = d;
          bi = i;
        }
      }
      if (idx === 0) {
        if (this.needle && Math.hypot(pts[0][0] - a, pts[0][1] - b) < 8) return;
        const rv = Math.min(
            ...[5, 6, 7, 8, 9, 10, 11, 12].map((k) => Math.hypot(pts[NP - k][0] - a, pts[NP - k][1] - b)),
          ),
          fw = Math.min(...[5, 6, 7, 8, 9, 10, 11, 12].map((k) => Math.hypot(pts[k][0] - a, pts[k][1] - b)));
        if (rv < 9 && rv < fw) {
          pts.reverse();
          return;
        }
        if (md > tol * 1.4) {
          down = false;
          return;
        }
      }
      if (bd < tol) {
        if (bi > idx) {
          idx = bi;
          if (Math.random() < 0.3) burst(W / 2 + pts[idx][0], CY() + pts[idx][1], "#8a5212", 2);
        }
      } else if (md > tol * 1.8 && lick <= 0) {
        crack++;
        cool = 0.7;
        down = false;
        shake = 1;
        bad();
        pop(crack >= 3 ? "와장창!" : "금이 갔어!", W / 2, CY() - 60, BAD, MID);
        if (crack >= 3) {
          feat();
          end();
          return;
        }
      }
      if (idx >= NP - 3) {
        add(300 + Math.ceil(left) * 10 + Math.max(0, round - 4) * 100);
        round++;
        good();
        burst(W / 2, CY(), PARTY, 30);
        pop(this.nm + " 성공!", W / 2, CY(), YEL, TALL);
        this.next();
      }
    },
    step(dt) {
      tod += clamp((round >= 6 ? 2 : round >= 3 ? 1 : 0) - tod, -dt * 0.5, dt * 0.5);
      if (stamp > 0) {
        const o = stamp;
        stamp -= dt;
        if (o > STP && stamp <= STP) {
          shake = 0.5;
          beep(180, 90, 0.16, "square", 0.08);
          pop("꾹!", W / 2, CY() - 40, "#fff", TALL);
          burst(W / 2, CY() + 60, ["#ffe6a8", "#f0b443"], 12);
        }
        if (stamp > 0) return;
        stamp = 0;
      }
      cool -= dt;
      lick -= dt;
      left -= dt;
      if (left <= 0) {
        pop("시간 끝!", W / 2, CY(), BAD, MID);
        end();
      }
    },
    draw() {
      const cy = Math.round(CY() / DOT),
        ti = Math.floor(tod),
        tf = tod - ti;
      x.fillStyle = "#8fb8e0";
      x.fillRect(0, 0, W, VH);
      const sc = (t) => {
        /* 그림보다 위는 그림 맨 윗줄을 이어 그림 */
        if (BG.naturalWidth) x.drawImage(BG, t * 215, 0, 215, 1, 0, (cy - 332) * DOT, W, 61 * DOT);
        spr(BG, t * 215, 215, 162, 0, cy - 272);
        spr(TB, t * 215, 215, 380, 0, cy - 110);
      };
      sc(ti);
      if (tf > 0) {
        x.globalAlpha = tf;
        sc(ti + 1);
        x.globalAlpha = 1;
      }
      const sh = cool > 0 && crack ? Math.round(Math.sin(T * 50) * 1.6) : 0;
      spr(CK, Math.min(3, crack) * 211, 211, 211, 2 + sh, cy - 105);
      if (crack < 3 && stamp <= STP) {
        groove();
        snap((z) => {
          const k = z * DOT,
            y = Math.round((cy - 110) * k);
          x.imageSmoothingEnabled = false;
          x.drawImage(LC, Math.round(sh * k), y, Math.round(215 * k), Math.round((cy + 110) * k) - y);
        });
      }
      const D = (p) => {
          const [u, v] = dot(p);
          return [u, v + cy - 110];
        },
        p = pts[Math.min(idx, NP)],
        [u, v] = D(p);
      if (crack < 3 && stamp <= 0) {
        if (idx < 12) {
          for (let k = 0; k < 3; k++) {
            const j = Math.floor((T * 26 + k * 9) % 30) + 4,
              [e, f] = D(pts[j]);
            arrow(e, f, Math.atan2(pts[j + 2][1] - pts[j][1], pts[j + 2][0] - pts[j][0]));
          }
        }
        const r = Math.sin(T * 8) > 0 ? 5 : 4;
        for (const [q, c] of [
          [r + 1, "#14152f"],
          [r, "#ffffff"],
          [r - 1.5, "#e8342e"],
        ])
          for (let j = -6; j <= 6; j++) {
            const h = Math.sqrt((q + 0.3) ** 2 - j * j);
            if (h > 0) dt2(u - Math.round(h - 0.5), v + j, Math.round(h - 0.5) * 2 + 1, 1, c);
          }
        if (idx < 12) txt("여기서 시작!", W / 2 + pts[0][0], (v + 21) * DOT, 21, "#fff", { st: "#7a2a08" });
        /* 바늘 : 누르는 동안은 손끝, 아니면 다음 자리 위에서 까딱 */
        const tip = this.needle || lastP;
        const nx = down && tip ? Math.round(tip[0] / DOT) : u + 2,
          ny = down && tip ? Math.round(tip[1] / DOT) : v - 2 - (Math.sin(T * 4) > 0 ? 1 : 0);
        if (this.needle) focusBox(this.needle[0] - 9, this.needle[1] - 9, 18, 18);
        if (!down && pts[Math.min(NP, idx + 14)][0] > p[0])
          snap((s) => {
            x.translate(Math.round((u - 1) * s * DOT), 0);
            x.scale(-1, 1);
            const m = bigOf(ND, s);
            x.drawImage(m, 0, Math.round((ny - 45) * s * DOT));
          });
        else spr(ND, 0, 46, 46, nx, ny - 45);
      }
      if (stamp > 0) {
        const t = 1.3 - stamp,
          h = t < 0.45 ? (1 - t / 0.45) ** 2 : t < 0.7 ? 0 : ((t - 0.7) / 0.6) ** 2,
          sx = Math.round(h * 230),
          r = Math.round(70 + h * 8),
          a = 108 + sx,
          b = cy - Math.round(h * 10); /* 오른쪽 옆에서 쓱 들어와 꾹 누르고 다시 옆으로 */
        if (h < 1) {
          x.globalAlpha = 0.3 * (1 - h);
          for (let j = -74; j <= 74; j++) {
            const w = Math.round(Math.sqrt(74.5 ** 2 - j * j) - 0.5);
            dt2(108 - w, cy + 4 + j, w * 2 + 1, 1, "#5a2e0a");
          }
          x.globalAlpha = 1;
        }
        presser(a, b, r);
        snap((z) => {
          const k = z * DOT;
          x.imageSmoothingEnabled = false;
          /* 발은 누르개 오른쪽 가장자리를 잡음 */ x.drawImage(
            bigOf(paw(1), z),
            Math.round((a + r - 14) * k),
            Math.round((b - 23) * k),
          );
        });
      }
      stat(round + 1 + "판", 128);
      if (round >= 3 && down && spd > this.lim() * 0.75)
        txt("천천히!", W / 2, CY() + 184, 26, "#ff8a80", { st: INK });
      gbar(left / st0, "time", 5 / st0);
    },
    top() {
      hearts(3 - crack);
    },
  });
}
