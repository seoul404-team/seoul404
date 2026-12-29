Object.assign(IM, {
  drBld: img("@media/drBld.webp@"),
  drDay: img("@media/drDay.webp@"),
  drEve: img("@media/drEve.webp@"),
  drNight: img("@media/drNight.webp@"),
  drObj: img("@media/drObj.webp@"),
});
/* 한강 드론쇼 */
{
  let y, vy, pp, nx, dead, life, bn, sn, far, sky, bk, fs, cl;
  /* 그림은 그림/드론쇼_원본/make.js. far = 배경이 왼쪽으로 흐른 도트, sky = 지난 빌딩 수를 천천히 따라감. 밤에서 시작해 7~9 낮, 16~18 노을, bk = 마지막 빌딩 종류 */
  const DS3 = { sp0: [0, 27, 27], sp1: [28, 27, 27], sp2: [56, 27, 27] };
  /* 빌딩 : 가로 36도트(테두리 포함). a 왼쪽, b 옥상 줄(도트), n 길이, up이면 위에 매달린 것 */
  const bld = (k, q, a, b, n, up, al) => {
    if (n <= 0 || al <= 0 || !IM.drBld.naturalWidth) return;
    const A = x.globalAlpha;
    x.globalAlpha = A * al;
    snap((z) => {
      const u = z * DOT,
        im = bigOf(IM.drBld, z),
        l = Math.round((k * 3 + q) * 37 * u),
        w = Math.round(36 * u),
        h = Math.round(Math.min(400, n) * u),
        X = Math.round(Math.round(a) * u),
        Y = Math.round(Math.round(b) * u);
      if (up) {
        x.translate(0, Y);
        x.scale(1, -1);
        x.drawImage(im, l, 0, w, h, X, 0, w, h);
      } else x.drawImage(im, l, 0, w, h, X, Y, w, h);
    });
    x.globalAlpha = A;
  };
  /* 드론 : 몸통 가운데가 (a,b)도트. tl = 기울기(세로줄마다 위아래로 밀어서 도트가 안 깨짐), c = [밝은, 몸, 그늘], fr = 날개 컷 */
  const drone = (a, b, tl, c, fr) => {
    a = Math.round(a);
    b = Math.round(b);
    const o = (X) => Math.round(X * tl),
      K = "#14152f";
    for (const e of [-1, 1]) {
      /* 팔, 모터, 날개 */ for (let X = 16; X < 25; X++) {
        const Y = b + o(e * X);
        dt2(a + e * X, Y - 2, 1, 4, K);
        dt2(a + e * X, Y - 1, 1, 2, "#8a93b4");
      }
      const m = a + e * 25,
        Y = b + o(e * 25);
      dt2(m - 3, Y - 5, 7, 8, K);
      dt2(m - 2, Y - 4, 5, 6, c[1]);
      dt2(m - 2, Y - 4, 5, 1, c[0]);
      dt2(m - 2, Y, 5, 2, c[2]);
      dt2(m - 1, Y - 8, 3, 3, K);
      if (fr) {
        dt2(m - 11, Y - 10, 23, 3, K);
        dt2(m - 10, Y - 9, 21, 1, "#f4f6fb");
      } else {
        dt2(m - 6, Y - 10, 13, 3, K);
        dt2(m - 5, Y - 9, 11, 1, "#c9d2e6");
      }
      dt2(m - 1, Y + 3, 3, 3, K);
      dt2(m, Y + 3, 1, 2, e < 0 ? "#ff5c5c" : "#8cdb3c");
    }
    for (let X = -18; X <= 18; X++) {
      const v = Math.abs(X),
        t = v > 17 ? 3 : v > 15 ? 2 : v > 12 ? 1 : 0,
        Y = b + o(X);
      dt2(a + X, Y - 5 + t, 1, 12 - t * 2, K);
      if (v < 18) {
        dt2(a + X, Y - 4 + t, 1, 10 - t * 2, c[1]);
        dt2(a + X, Y - 4 + t, 1, 1, c[0]);
        if (t < 3) dt2(a + X, Y + 3 - Math.min(t, 1), 1, 3 - t > 0 ? 3 - t : 1, c[2]);
      }
    }
    for (const X of [-10, 10]) {
      dt2(a + X - 1, b + o(X) + 6, 3, 5, K);
    }
    dt2(a - 14, b + 10, 9, 2, K);
    dt2(a + 6, b + 10, 9, 2, K);
    /* 앞쪽 불빛 */ dt2(a - 3, b - 2, 7, 5, K);
    dt2(a - 2, b - 1, 5, 3, ["#ff5c5c", "#8cdb3c", "#6db3ff"][Math.floor(T * 6) % 3]);
    dt2(a - 2, b - 1, 2, 1, "#fff");
  };
  /* 밤하늘 드론쇼 : 작은 드론 불빛이 모여 하트, 별, 물고기 모양을 만듦 */
  const SHOW = [
    [
      "..ooo...ooo..",
      ".o...o.o...o.",
      "o.....o.....o",
      "o...........o",
      ".o.........o.",
      "..o.......o..",
      "...o.....o...",
      "....o...o....",
      ".....o.o.....",
      "......o......",
    ],
    [
      "......o......",
      ".....o.o.....",
      ".....o.o.....",
      "oooooo.oooooo",
      ".o.........o.",
      "...o.....o...",
      "...o..o..o...",
      "..o.o...o.o..",
      "..o.......o..",
      ".............",
    ],
    [
      "....oooo....o",
      "..oo....o..oo",
      ".o.......oo.o",
      "o..o........o",
      "o...........o",
      ".o.......oo.o",
      "..oo....o..oo",
      "....oooo....o",
      ".............",
      ".............",
    ],
  ].map((m) => m.flatMap((r, j) => [...r].flatMap((c, i) => (c === "o" ? [[i * 4, j * 4]] : []))));
  const showAt = (al, fx0) => {
    if (al <= 0) return;
    const t = T / 7,
      n = Math.floor(t),
      u = t - n,
      A = SHOW[n % 3],
      B = SHOW[(n + 1) % 3],
      e = clamp((u - 0.72) / 0.28, 0, 1),
      q = e * e * (3 - 2 * e),
      N = Math.max(A.length, B.length);
    for (let k = 0; k < N; k++) {
      const p = A[k % A.length],
        w = B[k % B.length],
        X =
          fx0 +
          p[0] +
          (w[0] - p[0]) * q +
          (e > 0 && e < 1 ? Math.sin(k * 2.4) * 6 * Math.sin(e * Math.PI) : 0),
        Y = 104 + p[1] + (w[1] - p[1]) * q + Math.round(Math.sin(T * 1.5 + k) * 0.6);
      x.globalAlpha = al * (0.6 + 0.4 * Math.sin(T * 5 + k * 1.7));
      dt2(X, Y, 2, 2, ["#ff8ab0", "#8bf0e0", "#ffe08a"][(n + (q > 0.5 ? 1 : 0)) % 3]);
      x.globalAlpha = al * 0.9;
      dt2(X, Y, 1, 1, "#fff");
    }
    x.globalAlpha = 1;
  };
  /* 도트 불꽃 */
  const fire = (X, Y, q, c, sz) => {
    const e = 1 - (1 - q) * (1 - q);
    x.globalAlpha = clamp((1 - q) * 2, 0, 1);
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8,
        r = sz * e * (k % 2 ? 0.68 : 1);
      for (const [d, w, cc] of [
        [0, 2, c],
        [4, 1, "#fff6d0"],
        [8, 1, c],
      ]) {
        const z = r - d * e;
        if (z > 1) dt2(X + Math.cos(a) * z, Y + Math.sin(a) * z + q * q * 8, w, w, cc);
      }
    }
    x.globalAlpha = 1;
  };
  /* 틈: 처음 GAP0, 빌딩 하나마다 GAPD씩 줄어 GAP1까지. 반짝이: 빌딩 3~4개마다 하나, 틈 가장자리나 빌딩 사이에 */
  const GAP0 = 320,
    GAP1 = 165,
    GAPD = 8,
    PW = 56;
  games.push({
    instructions: {
      g: "드론을 띄워 빌딩 사이로 지나가요",
      m: "화면을 톡톡 누르면 위로 떠요",
      pc: "Space나 클릭으로 위로 떠요",
      w: "반짝이 3개를 먹으면 피버! 빌딩을 부수며 돌진해요",
    },
    id: "mg.flappy",
    dot: 1,
    title: "한강 드론쇼",
    bg: "#1a1540",
    goal: 180,
    unit: "점",
    fever: "한강 불꽃 돌진!",
    slot() {
      pix("spark");
    },
    fevSub: "톡톡 눌러서 빌딩을 부숴요!",
    hint: "누르면 위로 올라가요. 빌딩 사이로!",
    how: "반짝이 3개 = 피버! 빌딩을 부수며 돌진해요",
    pad: [{ t: "톡!" }],
    coach: {
      steps: [
        {
          t: "톡톡 누르면 위로 떠요",
          s: "세 번 눌러서 드론을 띄워 봐요",
          pc: "밝은 곳이나 Space를 세 번 눌러 봐요",
          enter() {
            this.n = 0;
          },
          holes: () => coTap({ x: 14, y: H * 0.45 - 130, w: W - 28, h: 190, at: [66, 150] }),
          act() {
            games[0].press();
            return ++this.n < 3 ? "more" : true;
          },
        },
        {
          t: "빌딩 사이로 지나가요",
          s: "반짝이 3개를 먹으면 피버! 빌딩을 부수며 돌진해요",
          enter() {
            pp = [{ x: W - 120, gp: 230, g: H * 0.3, ok: 0, k: 0, k2: 1, st: 1, sx: PW / 2, sy: H * 0.3 + 115 }];
          },
          holes: () => [{ x: W - 140, y: H * 0.3 - 20, w: 130, h: 270 }],
        },
        coGoal("하트를 지키며 점수를 모으면 별을 받아요", "빌딩에 부딪히거나 땅에 떨어지면 하트가 줄어요"),
      ],
      move(dt) {
        if (!games[0].go) return;
        vy += 900 * dt;
        y = Math.max(TOP + 90, y + vy * dt);
        if (y > H * 0.45) {
          y = H * 0.45;
          vy = 0;
        }
      },
    },
    init() {
      y = H * 0.45;
      vy = 0;
      pp = [];
      nx = 1.2;
      dead = 0;
      life = 3;
      bn = 0;
      sn = 2;
      this.go = 0;
      this.wait = 1.5;
      far = 0;
      sky = 0;
      bk = 0;
      fs = 5;
      cl = 0;
    },
    onFeverEnd() {
      vy = Math.min(vy, -120);
    },
    hurt() {
      life--;
      inv = HITT;
      shake = 1;
      bad();
      pop(life > 0 ? "쿵! 하트 -1" : "펑!", 80, y - 30, BAD, MID);
      if (life <= 0) {
        dead = 0.8;
        inv = 0;
      }
    },
    press() {
      if (dead) return;
      this.go = 1;
      feat();
      vy = -330;
      beep(600, 800, 0.05, "triangle", 0.06);
    },
    step(dt) {
      if (dead) {
        if ((dead -= dt) <= 0) end();
        return;
      }
      fs += ((this.go ? (FEV() ? 34 : 13) : 5) - fs) * Math.min(1, dt * 2.5);
      far += dt * fs;
      cl += dt * fs * 0.4;
      sky += clamp(bn - sky, 0, dt * 0.5);
      // 시작하면 잠깐 떠 있다가, 그 사이 안 누르면 저절로 한 번 떠오르며 출발한다.
      if (!this.go) {
        y = H * 0.45 + Math.sin(T * 3) * 8;
        if ((this.wait -= dt) <= 0) this.press();
        return;
      }
      const fv = FEV(),
        spd = fv ? 2.6 : 1;
      vy += 900 * dt;
      y += vy * dt;
      if (fv && (y > H - 50 || y < TOP + 56)) {
        y = clamp(y, TOP + 56, H - 50);
        vy = 0;
      }
      if ((nx -= dt * spd) <= 0) {
        nx = 1.7;
        if (!fv) bn++;
        const gp = Math.max(GAP1, GAP0 - (bn - 1) * GAPD),
          p = {
            x: W + PW,
            gp,
            g: rnd(TOP + 60, H - 70 - gp),
            ok: 0,
            k: (bk = (bk + 1 + Math.floor(Math.random() * 3)) % 4),
            k2: Math.floor(Math.random() * 4),
          };
        if (!fv && --sn <= 0) {
          sn = Math.floor(rnd(3, 5));
          p.st = 1;
          p.sx = PW / 2;
          p.sy = Math.random() < 0.5 ? p.g + 44 : p.g + gp - 44;
          if (Math.random() < 0.25) {
            p.sx += 102;
            const m = p.g + gp / 2;
            p.sy = m > (TOP + H) / 2 ? rnd(TOP + 50, m - 100) : rnd(m + 100, H - 80);
          }
        }
        pp.push(p);
      }
      for (const p of pp) {
        p.x -= 120 * dt * spd;
        if (
          fv &&
          !p.hit &&
          Math.abs(p.x + PW / 2 - 80) < PW / 2 + 14 &&
          (y - 14 < p.g || y + 14 > p.g + p.gp)
        ) {
          p.hit = 1;
          p.boom = 1;
          add(5);
          shake = 0.6;
          burst(p.x + PW / 2, y < p.g + p.gp / 2 ? p.g - 30 : p.g + p.gp + 30, PARTY, 22);
          pop("쾅! +10", p.x + PW / 2, y - 40, YEL, MID);
          beep(180, 900, 0.14, "square", 0.07);
        }
        if (p.st && !p.sg && Math.abs(p.x + p.sx - 80) < 24 && Math.abs(p.sy - y) < 30) {
          p.sg = 1;
          feed(0.34);
          beep(1200, 1800, 0.08, "triangle", 0.08);
          burst(80, y, ["#8bf0e0", "#fff"], 12);
          pop("반짝!", 80, y - 30, YEL, SMALL);
        }
        if (!p.ok && p.x + PW < 80) {
          p.ok = 1;
          add(10);
          good();
        }
        if (
          inv <= 0 &&
          !p.hit &&
          Math.abs(p.x + PW / 2 - 80) < PW / 2 + 14 &&
          (y - 14 < p.g || y + 14 > p.g + p.gp)
        ) {
          p.hit = 1;
          this.hurt();
          if (!dead) {
            y = p.g + p.gp / 2;
            vy = -120;
          }
        }
      }
      if (y > H - 20 || y < TOP) {
        if (inv <= 0) this.hurt();
        if (!dead) {
          y = clamp(y, TOP + 30, H - 50);
          vy = -200;
        }
      }
      pp = pp.filter((p) => p.x > -PW - 110);
    },
    draw() {
      const da = clamp((sky - 7) / 2, 0, 1),
        ev = clamp((sky - 16) / 2, 0, 1),
        nt =
          1 -
          da /* 하늘(160줄 위)은 건물과 강보다 천천히 흐름. 160줄은 구름도 건물도 없는 줄이라 경계가 안 보임 */,
        band = (im, v, a, b) => {
          if (im.naturalWidth)
            snap((s) => {
              const c = bigOf(im, s),
                w = c.width,
                o = ((Math.round(v * DOT * s) % w) + w) % w,
                t = Math.round(a * DOT * s),
                h = Math.min(c.height, Math.round(b * DOT * s)) - t;
              x.drawImage(c, o, t, w - o, h, 0, t, w - o, h);
              if (o) x.drawImage(c, 0, t, o, h, w - o, t, o, h);
            });
        },
        lay = (im, al) => {
          if (al > 0) {
            x.globalAlpha = al;
            band(im, cl, 0, 160);
            band(im, far, 160, 466);
            x.globalAlpha = 1;
          }
        };
      if (da < 1) lay(IM.drNight, 1);
      if (ev < 1) lay(IM.drDay, da);
      lay(IM.drEve, ev);
      for (let k = 0; k < 18; k++)
        if (Math.sin(T * 2.3 + k * 1.9) > 0.3)
          dt2(
            ((((k * 47 + 13 - far) % 225) + 225) % 225) - 9,
            324 + ((k * 37) % 136),
            3 + (k % 3) * 2,
            1,
            nt > 0.5 ? "#ffcf7a" : ev > 0.5 ? "#ffe2c0" : "#e8f8ff",
          );
      if (nt > 0) {
        for (let k = 0; k < 22; k++) {
          const z = Math.sin(T * 1.7 + k * 2.3);
          if (z > 0.2) dt2((k * 61 + 9) % 215, 44 + ((k * 23) % 96), 1, 1, z > 0.8 ? "#fff" : "#b8c4f0");
        }
        showAt(nt * (FEV() ? 0.35 : 0.9), 112);
      }
      if (FEV())
        for (let k = 0; k < 4; k++) {
          const t = T * 1.25 + k * 0.27,
            n = Math.floor(t);
          fire(
            20 + ((n * 71 + k * 53) % 175),
            70 + ((n * 43 + k * 67) % 120),
            t - n,
            ["#ff7ab0", "#ffe05c", "#8bf0e0", "#b58cff"][(n + k) % 4],
            26 + ((n + k) % 3) * 6,
          );
        }
      const D = (v) => v / DOT,
        bot = Math.ceil(D(VH));
      for (const p of pp) {
        if (p.boom) continue;
        const X = D(p.x) - 1,
          t = D(p.g),
          q = D(p.g + p.gp);
        for (const [z, al] of [
          [0, ev < 1 ? 1 : 0],
          [1, nt < 1 ? ev : 0],
          [2, nt],
        ]) {
          bld(p.k2, z, X, t, Math.round(t), 1, al);
          bld(p.k, z, X, q, bot - Math.round(q) + 1, 0, al);
        }
        /* 옥상 깜빡이 불 */ if (Math.sin(T * 6 + p.g) > 0)
          for (const u of [3, 30]) {
            dt2(X + u, Math.round(t) - 4, 3, 2, "#ff5c5c");
            dt2(X + u, Math.round(q) + 2, 3, 2, "#ff5c5c");
          }
        if (p.st && !p.sg)
          sheetAt(
            IM.drObj,
            DS3["sp" + [0, 1, 0, 2][Math.floor(T * 7) % 4]],
            p.x + p.sx,
            p.sy + (14 + Math.round(Math.sin(T * 4) * 1.5)) * DOT,
          );
      }
      if (FEV())
        for (let k = 0; k < 12; k++)
          dt2(
            D(((k * 83 - ((T * 2400) % 700) + 1400) % (W + 160)) - 160),
            D(TOP + 30 + ((k * 61) % (H - TOP - 60))),
            62,
            1,
            k % 3 ? "#ffffff" : "#fff3a8",
          );
      rideA(() => {
        const a = D(80),
          b = D(y),
          tl = clamp(vy / 2600, -0.12, 0.14),
          c = FEV()
            ? [
                ["#ffd0e0", "#ff7ab0", "#c94a80"],
                ["#fff6b8", "#ffe05c", "#d9a52e"],
                ["#d6fff6", "#6fe0d0", "#3aa8a0"],
                ["#e6d6ff", "#b58cff", "#7f58cc"],
              ][Math.floor(T * 9) % 4]
            : ["#ffffff", "#dfe3f2", "#a9b1cc"];
        /* 포포는 배경 도트 크기라서 드론에 쏙 앉아 윗몸만 보임 */ x.save();
        x.beginPath();
        x.rect(0, y - 110, W, 106);
        x.clip();
        cocoAt(80, y + 16, CAT2, 1, 1, 0, dead ? 7 : FEV() ? 0 : -1, 1);
        x.restore();
        drone(a, b, tl, c, Math.floor(T * 22) % 2);
      });
    },
    top() {
      hearts(life);
    },
  });
}
