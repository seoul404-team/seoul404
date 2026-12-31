Object.assign(IM, {
  carp: img("@media/carp.webp@"),
  stream: img("@media/stream.webp@"),
});
/* 을지로 : 청계천 동전 */
{
  let ph, ax, pw, co, tg, life, cb, fev, tt, rip, carp, cn;
  const SK = W / 215,
    SY = () => VH - 745; /* 도트 크기, 그림 위쪽을 잘라낸 만큼 */
  const wy = () => SY() + 232 * SK,
    wb = () => SY() + 412 * SK;
  const dd = (a, b, w, h, c) => {
    x.fillStyle = c;
    x.fillRect(a * SK, SY() + b * SK, w * SK + 0.3, h * SK + 0.3);
  };
  const FC = ["#1c6f96", "#2a9cc4", "#49c6e6", "#8fe6f4", "#2387b0"];
  const TG = [
    [50, 80, "#e2453c"],
    [36, 150, "#ffe05c"],
    [25, 300, "#8cdb3c"],
  ];
  /* 과녁, 잉어, 물결, 동전, 게이지는 배경과 같은 215x466 도트 판(L)에 그려서 배경 그림에 딱 맞춰 얹음. 잉어는 그림/청계천_잉어/make.js */
  const CB = {
    j0: [0, 48, 48],
    j1: [49, 48, 48],
    j2: [98, 48, 48],
    j3: [147, 48, 48],
    j4: [196, 48, 48],
    j5: [245, 48, 48],
    j6: [294, 48, 48],
    s0: [343, 36, 19],
    s1: [380, 36, 19],
    s2: [417, 36, 19],
    s3: [454, 36, 19],
    d0: [491, 38, 26],
    d1: [530, 38, 26],
    d2: [569, 38, 26],
    k0: [608, 18, 15],
    k1: [627, 18, 15],
    w0: [646, 34, 15],
    w1: [681, 34, 15],
  };
  const L = document.createElement("canvas"),
    l = L.getContext("2d");
  L.width = 215;
  L.height = 466;
  let wd, ko, dk, dkT, sh, shT, shN;
  const px_ = (a, b, w, h, c) => {
      l.fillStyle = c;
      l.fillRect(Math.round(a), Math.round(b), w, h);
    },
    DY_ = (b) => (b - SY()) / SK;
  /* 도트 타원(채움)과 물결 고리 */
  const oval = (g, a, b, p, q, c) => {
    g.fillStyle = c;
    for (let j = -q; j <= q; j++) {
      const i = Math.round(p * Math.sqrt(Math.max(0, 1 - (j / (q + 0.45)) ** 2)));
      g.fillRect(a - i, b + j, 2 * i + 1, 1);
    }
  };
  const ring = (a, b, p, q, c, gap = 0) => {
    const n = Math.max(12, Math.round(p * 3.2));
    for (let i = 0; i < n; i++) {
      if (gap && Math.floor(i / 3) % gap === 0) continue;
      const g = (i / n) * Math.PI * 2;
      px_(a + Math.cos(g) * p, b + Math.sin(g) * q, 1, 1, c);
    }
  };
  /* 물에 뜬 과녁 : 색 [바탕, 밝은 면, 그림자, 옆면] */
  const TC = {
      80: ["#e2453c", "#ff8a78", "#b92f2c", "#7d1f28"],
      150: ["#ffcf3f", "#fff0a0", "#dd9a2a", "#9a5f1c"],
      300: ["#7fd13a", "#cdf58c", "#4f9f2a", "#2f6a24"],
    },
    TGC = {};
  const tgt = (p, v) => {
    const id = p + "_" + v;
    if (TGC[id]) return TGC[id];
    const q = Math.round(p / 1.4),
      c = (TGC[id] = document.createElement("canvas")),
      g = c.getContext("2d"),
      a = p + 2,
      b = q + 2,
      [m, h, d, e] = TC[v],
      th = p > 22 ? 5 : p > 13 ? 4 : 3;
    c.width = 2 * p + 5;
    c.height = 2 * q + 5 + th;
    oval(g, a, b + th, p + 1, q + 1, "#14152f");
    g.fillStyle = "#14152f";
    g.fillRect(0, b, 2 * p + 5, th);
    oval(g, a, b + th - 1, p, q, e);
    g.fillStyle = e;
    g.fillRect(1 + 1, b, 2 * p + 1, th - 1);
    oval(g, a, b, p + 1, q + 1, "#14152f");
    const f = (k, x1, x2) => {
      const P = Math.max(1, Math.round(p * k)),
        Q = Math.max(1, Math.round(q * k));
      oval(g, a, b, P, Q, x2);
      oval(g, a, b - (Q > 3 ? 1 : 0), P, Math.max(1, Q - (Q > 3 ? 1 : 0)), x1);
    };
    f(1, m, d);
    g.fillStyle = h;
    for (let j = -q + 1; j < -q * 0.25; j++) {
      const i = Math.round(p * Math.sqrt(Math.max(0, 1 - (j / (q + 0.45)) ** 2)));
      g.fillRect(a - i + 1, b + j, p > 16 ? 3 : 2, 1);
    }
    if (p > 9) {
      f(0.74, "#fff6e0", "#dcc8a2");
      f(0.5, m, d);
      f(0.26, "#fff6e0", "#e8d4ae");
    } else {
      f(0.62, "#fff6e0", "#dcc8a2");
      f(0.3, m, d);
    }
    oval(g, a, b, p > 22 ? 2 : 1, 1, "#e2453c");
    return c;
  };
  const spr_ = (k, a, b, fl) => {
    const q = CB[k];
    if (!IM.carp.naturalWidth) return;
    l.save();
    l.translate(Math.round(a - (fl ? -q[1] / 2 : q[1] / 2)), Math.round(b - q[2] / 2));
    if (fl) l.scale(-1, 1);
    l.drawImage(IM.carp, q[0], 0, q[1], q[2], 0, 0, q[1], q[2]);
    l.restore();
  };
  /* 물방울 */
  const wet = (a, b, n, v) => {
    for (let i = 0; i < n; i++) {
      const g = -Math.PI * (0.12 + (0.76 * (i + Math.random() * 0.7)) / n);
      wd.push({
        x: a / SK + rnd(-5, 5),
        y: DY_(b),
        vx: Math.cos(g) * v * rnd(0.4, 0.9),
        vy: Math.sin(g) * v * rnd(0.6, 1.2),
        l: rnd(0.35, 0.65),
        z: i % 3 ? 1 : 2,
        c: ["#ffffff", "#bff2fa", "#8fe6f4", "#49c6e6"][i % 4],
      });
    }
  };
  /* 흰뺨검둥오리 가족(dk) : 엄마 뒤로 새끼 셋이 물을 건넘. 동전이 내려앉은 자리에 있으면 꽥 하고 튕김(하트는 그대로)
   쉬리(sh) : 가끔 지나가는 행운의 물고기. 맞히면 500점 */
  const DKN = 3,
    kid = (i) => [dk.x - dk.d * (27 + i * 18) * SK, dk.y + (5 + Math.sin(T * 1.3 + i * 1.7) * 1.5) * SK];
  const onDuck = (a, b) => {
    if (!dk) return 0;
    if (((a - dk.x) / 30) ** 2 + ((b - dk.y) / 20) ** 2 < 1) return 1;
    for (let i = 0; i < DKN; i++) {
      const [p, q] = kid(i);
      if (((a - p) / 15) ** 2 + ((b - q) / 13) ** 2 < 1) return 2;
    }
    return 0;
  };
  const wild = (dt) => {
    if (dk) {
      dk.q -= dt;
      dk.x += dk.d * dk.v * (dk.q > 0 ? 2.6 : 1) * dt;
      if (dk.d > 0 ? dk.x > W + (27 + DKN * 18 + 12) * SK : dk.x < -(27 + DKN * 18 + 12) * SK) {
        dk = null;
        dkT = rnd(12, 20);
      }
    } else if (cn > 2 && (dkT -= dt) < 0) {
      const d = Math.random() < 0.5 ? 1 : -1;
      let y;
      for (let i = 0; i < 20; i++) {
        y = rnd(wy() + 50, wb() - 36);
        if (!sh || Math.abs(y - sh.y) > 50) break;
      }
      dk = { x: d > 0 ? -34 : W + 34, y, d, v: rnd(30, 38), q: 0 };
    }
    if (sh) {
      sh.x += sh.d * sh.v * dt;
      if (sh.x < -34 || sh.x > W + 34) {
        sh = null;
        shT = rnd(20, 32);
      }
    } else if (cn > 2 && (shT -= dt) < 0) {
      const d = Math.random() < 0.5 ? 1 : -1;
      let y;
      for (let i = 0; i < 20; i++) {
        y = rnd(wy() + 40, wb() - 40);
        if (!dk || Math.abs(y - dk.y) > 50) break;
      }
      sh = { x: d > 0 ? -30 : W + 30, y, d, v: rnd(42, 54) };
      [1320, 1760].forEach((f, i) => setTimeout(() => beep(f, f, 0.09, "sine", 0.05), i * 80));
      if (!shN++) pop("행운의 쉬리! 맞히면 500점", W / 2, wy() + 6, YEL, MID);
    }
  };
  const wake = (a, b, w, d) => {
    for (let i = 0; i < 4; i++) {
      const e = (Math.floor(T * 5) + i * 2) % 6;
      px_(
        a - d * (w + 2 + i * 4) - (d > 0 ? 3 : 0),
        b + (i % 2 ? 2 : -1) - (e > 3 ? 1 : 0),
        3,
        1,
        i % 2 ? "#4f9fc0" : "#9fdcec",
      );
    }
    px_(a - w + 1, b + 1, 2 * w - 3, 1, "#7fc4dc");
  };
  const duckD = () => {
    const a = Math.round(dk.x / SK),
      b = Math.round(DY_(dk.y)),
      q = dk.q > 0,
      h = q ? Math.round(Math.abs(Math.sin(dk.q * 13)) * 4) : 0;
    for (let i = DKN - 1; i >= 0; i--) {
      const [p, c] = kid(i),
        u = Math.round(p / SK),
        v = Math.round(DY_(c));
      l.globalAlpha = 0.4;
      oval(l, u, v + 7, 8, 2, "#0a0e22");
      l.globalAlpha = 1;
      wake(u, v + 6, 6, dk.d);
      spr_(
        "k" + (Math.floor(T * 4 + i) % 2),
        u,
        v - (q ? Math.round(Math.abs(Math.sin(dk.q * 11 + i)) * 5) : 0),
        dk.d < 0,
      );
    }
    l.globalAlpha = 0.45;
    oval(l, a, b + 11, 17, 3, "#0a0e22");
    l.globalAlpha = 1;
    wake(a - dk.d * 3, b + 10, 13, dk.d);
    spr_(q ? "d2" : "d" + (Math.floor(T * 2.5) % 2), a, b - h, dk.d < 0);
  };
  const shiriD = () => {
    const a = sh.x / SK,
      b = DY_(sh.y) + Math.sin(T * 4) * 1.5;
    l.globalAlpha = 0.4;
    oval(l, Math.round(a), Math.round(b) + 7, 13, 2, "#0a0e22");
    l.globalAlpha = 1;
    spr_("w" + (Math.floor(T * 9) % 2), a, b, sh.d < 0);
    for (let i = 0; i < 5; i++) {
      const z = (T * 1.1 + i * 0.2) % 1,
        u = a - sh.d * (z * 24 - 10) + Math.sin(i * 4) * 5,
        v = b - 8 + ((i * 7) % 15) - z * 4,
        w = z > 0.2 && z < 0.6 ? 1 : 0;
      px_(u - w, v, 2 * w + 1, 1, i % 2 ? "#fff6c8" : "#ffd257");
      if (w) px_(u, v - 1, 1, 3, i % 2 ? "#fff6c8" : "#ffd257");
    }
  };
  /* 동전 : 돌면서 폭이 바뀜 */
  const coinD = (a, b, t) => {
    const w = [6, 5, 3, 1, 0, 1, 3, 5][Math.floor(t * 26) % 8];
    a = Math.round(a);
    b = Math.round(b);
    if (w < 1) {
      px_(a - 1, b - 6, 3, 13, "#14152f");
      px_(a, b - 5, 1, 11, "#ffe88a");
      return;
    }
    oval(l, a, b, w + 1, 7, "#14152f");
    oval(l, a, b, w, 6, "#d9962a");
    oval(l, a - (w > 3 ? 1 : 0), b - 1, Math.max(1, w - 1), 5, "#ffd24a");
    if (w > 3) {
      oval(l, a, b, w - 2, 3, "#eab03a");
      px_(a - 1, b - 2, 2, 5, "#a8681c");
      px_(a - w + 1, b - 3, 1, 3, "#fff6c8");
    }
  };
  games.push({
    instructions: {
      g: "청계천 과녁에 동전을 던져 소원을 빌어요",
      m: "과녁 쪽을 꾹 누르고, 노란 점이 과녁에 오면 손을 떼요",
      pc: "방향키로 조준하고 Enter로 던져요",
      w: "빗나가면 하트가 줄어요. 처음 두 번은 연습!",
      f: "hold",
    },
    id: "mg.coin",
    title: "청계천 소원 동전",
    bg: "#1c1d2b",
    goal: 1200,
    unit: "점",
    hint: "작은 과녁일수록 점수가 커요!",
    pad: [],
    keyboard: [["← ↑ ↓ →", "조준"], ["Enter", "던지기"]],
    coach: {
      steps: [
        {
          t: "꾹 누르고, 노란 점이 과녁에 오면 떼요",
          s: "과녁 쪽을 누른 채 기다렸다가 손을 떼 봐요",
          pc: "방향키로 과녁에 맞추고 Enter를 눌러요",
          miss: "아까워요! 노란 점이 과녁에 왔을 때 떼 봐요",
          holes: () => [
            { x: 8, y: wy() + 4, w: W - 16, h: wb() - wy() - 8, k: 0, at: [tg[0].x - 8, tg[0].y - wy()] },
          ],
          drag: {
            down: (a, b) => games[0].down(a, b),
            move: (a) => games[0].move(a),
            up() {
              games[0].up();
              cn = 0;
            },
          },
        },
        coGoal("하트를 지키며 점수를 모으면 별을 받아요", "빗나가면 하트가 줄어요. 처음 두 번은 연습이에요. 작은 과녁일수록 점수가 커요"),
      ],
      move(dt) {
        const was = ph;
        games[0].step(dt);
        if (was === "fly" && ph === "end") return cb > 0;
      },
    },
    init() {
      wd = [];
      dk = sh = null;
      dkT = rnd(2, 5);
      shT = rnd(9, 16);
      shN = 0;
      ko = [0, 1].map((i) => ({
        x: rnd(40, 170),
        y: rnd(255, 395),
        d: i ? 1 : -1,
        v: rnd(7, 12),
        p: rnd(0, 9),
      }));
      life = 3;
      cb = 0;
      fev = 0;
      rip = [];
      carp = null;
      cn = 0;
      this.next();
    },
    next() {
      const k = Math.max(0.5, 1 - Math.max(0, cn - 8) * 0.025),
        v = Math.min(80, 12 + (cn - 6) * 4);
      ph = "aim";
      this.aimY = null;
      tt = 0;
      co = null;
      const used = [];
      tg = TG.map((t) => {
        let p;
        for (let k = 0; k < 40; k++) {
          p = { x: rnd(56, W - 56), y: rnd(wy() + 34, wb() - 44) };
          if (used.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 105)) break;
        }
        used.push(p);
        return {
          ...p,
          r: t[0] * k,
          v: t[1],
          c: t[2],
          vx: cn > 6 ? v * rnd(0.8, 1.2) * (Math.random() < 0.5 ? -1 : 1) : 0,
        };
      });
    },
    sw(v) {
      const p = (tt * v) % 2;
      return p < 1 ? p : 2 - p;
    },
    keyInput(direction, drag = this) {
      if (ph === "aim") {
        drag.down(W / 2, wb());
        if (ph !== "pow") return;
        this.aimY = (wy() + wb()) / 2;
      }
      if (ph !== "pow" || this.aimY == null) return;
      if (!direction) {
        drag.up();
        return;
      }
      const [dx, dy] = direction;
      drag.move(ax + dx * 6);
      this.aimY = clamp(this.aimY + dy * 6, wy(), wb());
    },
    resetInput() {
      if (this.aimY != null && ph === "pow") ph = "aim";
      this.aimY = null;
    },
    down(a, b) {
      if (ph !== "aim" || b < TOP + 40 || life <= 0) return;
      ax = clamp(a, 30, W - 30);
      ph = "pow";
      tt = 0;
      beep(500, 600, 0.07);
    },
    move(a) {
      if (ph === "pow") ax = clamp(a, 30, W - 30);
    },
    up() {
      if (ph !== "pow") return;
      pw = this.aimY == null ? this.sw(0.76) : (wb() - this.aimY) / (wb() - wy());
      this.aimY = null;
      ph = "fly";
      tt = 0;
      cn++;
      feat();
      co = { x0: W / 2, y0: VH - 50, x1: ax, y1: wb() - (wb() - wy()) * pw };
      beep(700, 1300, 0.3, "triangle", 0.08);
    },
    cpos(q) {
      return [
        co.x0 + (co.x1 - co.x0) * q,
        co.y0 - 40 + (co.y1 - co.y0 + 40) * q - Math.sin(q * Math.PI) * 90,
      ];
    },
    fpos() {
      const q = carp.t / 1.4;
      return [carp.x, carp.y0 - Math.sin(q * Math.PI) * 140];
    },
    step(dt) {
      tt += dt;
      wild(dt);
      for (const p of wd) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 190 * dt;
        p.l -= dt;
      }
      wd = wd.filter((p) => p.l > 0);
      for (const k of ko) {
        k.x += k.d * k.v * dt;
        if (k.x < -24 || k.x > 239) {
          k.d *= -1;
          k.y = rnd(255, 395);
          k.v = rnd(7, 12);
        }
      }
      for (const t of tg) if (t.h > 0) t.h -= dt;
      rip.forEach((r) => (r.t += dt));
      rip = rip.filter((r) => r.t < 1.2);
      for (const t of tg) {
        t.x += t.vx * dt;
        if (t.x < t.r + 12 || t.x > W - t.r - 12) {
          t.vx *= -1;
          t.x = clamp(t.x, t.r + 12, W - t.r - 12);
        }
      }
      if (!carp && cn > 0 && Math.random() < dt * 0.3) {
        carp = { x: rnd(70, W - 70), y0: rnd(wy() + 90, wb()), t: 0, f: Math.random() < 0.5 };
        rip.push({ x: carp.x, y: carp.y0, t: 0 });
        wet(carp.x, carp.y0, 14, 75);
        beep(300, 700, 0.12, "sine", 0.05);
      }
      if (carp && (carp.t += dt) > 1.4) {
        rip.push({ x: carp.x, y: carp.y0, t: 0 });
        wet(carp.x, carp.y0, 18, 85);
        beep(420, 140, 0.14, "sine", 0.06);
        carp = null;
      }
      if (ph === "fly") {
        const q = Math.min(1, tt / 0.55),
          [a, b] = this.cpos(q);
        if (carp && carp.t > 0.15 && carp.t < 1.25) {
          const [fx, fy] = this.fpos();
          if (Math.hypot(a - fx, b - fy) < 22) {
            ph = "end";
            tt = 0;
            cb = 0;
            fev = 0;
            bad();
            shake = 0.6;
            burst(a, b, ["#ffd24a", "#ff9a3c"], 14);
            pop("물고기한테 튕겼다!", a, b - 30, BAD, MID);
            return;
          }
        }
        if (q >= 1) {
          const big = fev > 0 ? 1.4 : 1;
          let hit = null;
          if (sh && ((co.x1 - sh.x) / 32) ** 2 + ((co.y1 - sh.y) / 20) ** 2 < 1) {
            hit = { x: sh.x, y: sh.y, v: 500, c: "#ffd257", r: 0 };
            sh = null;
            shT = rnd(20, 32);
          }
          const od = !hit && onDuck(co.x1, co.y1);
          if (od) {
            ph = "end";
            tt = 0;
            cb = 0;
            fev = 0;
            dk.q = 0.9;
            wet(co.x1, co.y1, 12, 70);
            rip.push({ x: co.x1, y: co.y1, t: 0 });
            burst(co.x1, co.y1, ["#ffd24a", "#f0e2c4", "#8a694b"], 12);
            [0, 150].forEach((i) =>
              setTimeout(
                () =>
                  od > 1 ? beep(1500, 1900, 0.07, "square", 0.04) : beep(430, 250, 0.12, "sawtooth", 0.07),
                i,
              ),
            );
            pop(od > 1 ? "삐약!" : "꽥!", co.x1, co.y1 - 34, YEL, MID);
            return;
          }
          if (!hit)
            for (const t of tg)
              if (Math.hypot(co.x1 - t.x, (co.y1 - t.y) * 1.4) < t.r * big + 8 && (!hit || t.v > hit.v))
                hit = t;
          ph = "end";
          tt = 0;
          rip.push({ x: co.x1, y: co.y1, t: 0 });
          if (hit) {
            hit.h = 0.45;
            wet(hit.x, hit.y, 8, 60);
          } else wet(co.x1, co.y1, 18, 80);
          if (hit) {
            cb++;
            slotT = T;
            const p = hit.v * (fev > 0 ? 2 : 1);
            add(p);
            good();
            pop(
              (hit.v === 500 ? "쉬리 " : fev > 0 ? "피버 " : "") + "+" + p,
              co.x1,
              co.y1 - 30,
              YEL,
              hit.v > 200 ? MID : MID,
            );
            burst(hit.x, hit.y, [hit.c, "#fff"], 16);
            if (fev > 0) fev--;
            else if (cb >= 3 && cb % 3 === 0) {
              fev = 3;
              pop("소원 피버! 3번 동안 2배", W / 2, wy() + 6, MINT, MID);
              [660, 880, 1100].forEach((f, i) => setTimeout(() => beep(f, f, 0.12, "square", 0.06), i * 90));
            }
          } else {
            cb = 0;
            fev = 0;
            bad();
            if (cn > 2) {
              life--;
              shake = 0.6;
              pop("퐁당… 하트 -1", co.x1, co.y1 - 30, BAD, MID);
            } else pop("연습이에요, 괜찮아요!", co.x1, co.y1 - 30, "#fff", MID);
          }
        }
      }
      if (ph === "end" && tt > 0.45) {
        if (life <= 0) return end();
        this.next();
      }
    },
    scene() {
      const im = IM.stream;
      x.fillStyle = "#0a0e22";
      x.fillRect(0, 0, W, VH);
      if (im.naturalWidth) x.drawImage(im, 0, SY(), W, 466 * SK);
      const q = Math.floor(T * 14);
      /* 폭포: 세로줄이 한 도트씩 흘러내림 */
      for (let a = 70; a < 143; a++) {
        const in_ = a < 72 || a > 140 ? 3 : 0;
        for (let b = 177 + in_; b < 211; b++) {
          const v = (a * 73 + Math.floor((b - q + 9999) / 4) * (31 + (a % 7))) % 23;
          if (v < 9) dd(a, b, 1, 1, FC[v % 5]);
        }
      }
      for (let k = 0; k < 70; k++) {
        const a = 52 + ((k * 37 + Math.floor(T * 9) * 13) % 110),
          b = 211 + ((k * 17 + Math.floor(T * 9) * 5) % 12);
        if (Math.abs(a - 107) < 58 - (b - 211) * 3) dd(a, b, 1, 1, k % 3 ? "#bff2fa" : "#fff");
      }
      /* 물결 */
      for (let k = 0; k < 26; k++) {
        const a = ((k * 47 + Math.floor(T * (3 + (k % 4)))) % 229) - 14,
          b = 232 + ((k * 29) % 176);
        dd(a, b, 6 + (k % 5), 1, k % 3 ? "rgb(86 170 190/.55)" : "rgb(140 220 235/.6)");
      }
      /* 가로등 불빛 일렁임 */
      for (const a of [12, 60, 148, 200])
        for (let k = 0; k < 5; k++)
          if ((k + Math.floor(T * 4)) % 3)
            dd(a - 1 + ((k + Math.floor(T * 4)) % 2), 216 + k * 4, 3, 1, "rgb(255 205 120/.75)");
      if (fev > 0) {
        x.fillStyle = "rgb(60 220 200/.16)";
        x.fillRect(0, SY() + 212 * SK, W, 200 * SK);
      }
    },
    draw() {
      this.scene();
      l.clearRect(0, 0, 215, 466);
      const big = fev > 0 ? 1.4 : 1,
        lab = [];
      /* 물속에서 헤엄치는 잉어 그림자 */
      for (const k of ko) {
        l.globalAlpha = 0.38;
        spr_("s" + (Math.floor(T * 5 + k.p) % 4), k.x, k.y + Math.sin(T * 0.7 + k.p) * 4, k.d < 0);
      }
      l.globalAlpha = 1;
      /* 물결 고리 */
      for (const r of rip) {
        const u = r.t / 1.2;
        for (let q = 0; q < 3; q++) {
          const p = 4 + r.t * 30 + q * 6 - 3;
          if (u < 0.9 - q * 0.12)
            ring(
              r.x / SK,
              DY_(r.y),
              p,
              p / 1.7,
              u < 0.35 ? "#dff8ff" : u < 0.65 ? "#7fc4dc" : "#3f7fa4",
              u < 0.4 ? 0 : u < 0.65 ? 4 : 2,
            );
        }
      }
      const OB = [...tg];
      if (dk) OB.push({ y: dk.y + 6, go: duckD });
      if (sh) OB.push({ y: sh.y, go: shiriD });
      for (const t of OB.sort((a, b) => a.y - b.y)) {
        if (t.go) {
          t.go();
          continue;
        }
        const p = Math.max(6, Math.round((t.r * big) / SK)),
          q = Math.round(p / 1.4),
          a = Math.round(t.x / SK),
          hh = t.h > 0 ? t.h / 0.45 : 0,
          bob =
            Math.round(Math.sin(T * 2.2 + t.x * 0.02 + t.v) * 1.2) + Math.round(Math.sin(hh * Math.PI) * 3),
          b = Math.round(DY_(t.y)) + bob,
          c = tgt(p, t.v);
        /* 물에 비친 그림자와 찰랑이는 물가 */
        l.globalAlpha = 0.5;
        oval(l, a, b + 5 - bob, p + 3, q + 2, "#0a0e22");
        l.globalAlpha = 1;
        for (let i = 0; i < 5; i++) {
          const g = Math.PI * (0.12 + 0.19 * i) + Math.sin(T * 1.6 + i) * 0.05,
            e = 3 + (Math.floor(T * 2 + i) % 2) * 2;
          px_(
            a + Math.cos(g) * (p + e) - 2,
            b + 4 - bob + Math.sin(g) * (q + e),
            4,
            1,
            i % 2 ? "#4f9fc0" : "#9fdcec",
          );
        }
        l.drawImage(c, a - p - 2, b - q - 2);
        if (fev > 0)
          for (let i = 0; i < 5; i++) {
            const z = (T * 0.9 + i * 0.2) % 1,
              g = i * 2.4 + t.v;
            px_(
              a + Math.cos(g) * p * 0.9,
              b - z * 18 + Math.sin(g) * q * 0.5,
              z < 0.5 ? 2 : 1,
              z < 0.5 ? 2 : 1,
              i % 2 ? "#fff3a0" : "#8bf0e0",
            );
          }
        if (hh > 0) {
          const z = 1 - hh;
          for (let i = 0; i < 8; i++) {
            const g = (i / 8) * Math.PI * 2 + 0.2,
              d = p * 0.5 + z * (p * 0.8 + 8),
              u = a + Math.cos(g) * d,
              v = b + Math.sin(g) * d * 0.7,
              w = z < 0.6 ? 1 : 0;
            px_(u - w, v, 2 * w + 1, 1, "#fff6c8");
            px_(u, v - w, 1, 2 * w + 1, "#fff6c8");
          }
          if (hh > 0.55) ring(a, b, p + 2, q + 2, "#ffffff");
        }
        lab.push([t.v * (fev > 0 ? 2 : 1), t.x, SY() + (b - q) * SK - 6]);
      }
      /* 튀어 오르는 잉어 : 물 위로 나온 부분만 보임 */
      if (carp) {
        const [fx, fy] = this.fpos(),
          u = carp.t / 1.4,
          wl = Math.round(DY_(carp.y0)),
          a = fx / SK,
          b = DY_(fy) + 9;
        l.globalAlpha = 0.45 * (1 - Math.sin(u * Math.PI) * 0.5);
        oval(l, Math.round(a), wl + 1, 9 + Math.round(Math.sin(u * Math.PI) * 4), 3, "#0a0e22");
        l.globalAlpha = 1;
        l.save();
        l.beginPath();
        l.rect(0, 0, 215, wl + 3);
        l.clip();
        spr_(
          "j" + Math.min(6, Math.floor(u * 7)),
          a + (carp.f ? -1 : 1) * (u - 0.5) * 10,
          b - 9 * Math.sin(u * Math.PI),
          carp.f,
        );
        l.restore();
        if (u < 0.2 || u > 0.85)
          for (let i = 0; i < 9; i++)
            px_(
              a - 12 + i * 3,
              wl + 1 - (Math.floor(T * 20 + i * 5) % 4),
              2,
              2,
              i % 2 ? "#ffffff" : "#bff2fa",
            );
        else
          for (let i = 0; i < 5; i++) {
            const z = (T * 2.4 + i * 0.2) % 1;
            px_(a - 8 + i * 4, b + 10 + z * 16, 1, 2, "#bff2fa");
          }
      }
      for (const p of wd) px_(p.x, p.y, p.z, p.z, p.c);
      /* 힘 게이지 */
      const pw_ = ph === "pow",
        yb = pw_ ? DY_(this.aimY ?? (wb() - (wb() - wy()) * this.sw(0.76))) : 0;
      if (pw_) {
        const t0 = Math.round(DY_(wy())),
          t1 = Math.round(DY_(wb())),
          Y = Math.round(yb),
          X = 196;
        px_(X, t0 + 1, 12, t1 - t0 - 2, "#14152f");
        px_(X + 1, t0, 10, t1 - t0, "#14152f");
        px_(X + 1, t0 + 2, 10, t1 - t0 - 4, "#dfe6ff");
        px_(X + 2, t0 + 3, 8, t1 - t0 - 6, "#1c2348");
        for (let y = t1 - 4; y > Y; y--) {
          const z = (t1 - y) / (t1 - t0);
          px_(X + 2, y, 8, 1, z < 0.33 ? "#ffe05c" : z < 0.66 ? "#ffb52e" : "#ff7a3c");
          px_(X + 3, y, 2, 1, z < 0.33 ? "#fff6b0" : z < 0.66 ? "#ffdc88" : "#ffb08a");
        }
        for (let y = t0 + 14; y < t1 - 6; y += 14) px_(X + 2, y, 3, 1, "#5a6596");
        for (let i = 0; i < 5; i++) px_(X - 7 + i, Y - 4 + i, 1, 9 - 2 * i, "#14152f");
        for (let i = 0; i < 4; i++) px_(X - 6 + i, Y - 3 + i, 1, 7 - 2 * i, "#ffe05c");
        /* 던질 길 점선과 조준점 */
        const x0 = 107,
          y0 = DY_(VH - 96),
          x1 = ax / SK,
          n = 16;
        for (let i = 1; i < n; i++) {
          const z = (i + ((T * 3) % 1)) / n;
          if (z < 0.96)
            px_(x0 + (x1 - x0) * z - 1, y0 + (yb - y0) * z - 1, 2, 2, i % 2 ? "#ffe05c" : "#fff3a0");
        }
        const cxx = Math.round(x1),
          e = Math.sin(T * 10) > 0 ? 1 : 0;
        ring(cxx, Y, 8 + e, 6 + e, "#14152f");
        ring(cxx, Y, 7 + e, 5 + e, "#ffe05c");
        px_(cxx - 1, Y - 1, 3, 3, "#14152f");
        px_(cxx, Y, 1, 1, "#ffffff");
        for (const [p, q, w, h] of [
          [-12 - e, 0, 4, 1],
          [9 + e, 0, 4, 1],
          [0, -10 - e, 1, 3],
          [0, 8 + e, 1, 3],
        ])
          px_(cxx + p, Y + q, w, h, "#ffe05c");
      }
      x.drawImage(L, 0, SY(), W, 466 * SK);
      for (const [v, a, b] of lab) txt(v, a, b, 15, "#fff", { st: INK });
      cocoAt(W / 2, VH - 12, CAT2, 1, 1, 0, ph === "fly" ? 2 : fev > 0 ? 6 : -1, 1);
      if (ph === "aim" && cn < 2 && !holding)
        txt(isPC() ? this.instructions.pc : "과녁 쪽을 꾹 눌러요", W / 2, VH - 94, 20, "#fff", { st: INK, max: W - 32 });
      if (fev > 0 && (fev > 1 || Math.sin(T * 18) > 0))
        txt(fev > 1 ? "소원 피버 " + fev : "마지막 피버!", W / 2, wy() - 8, 20, "#8bf0e0", { st: INK });
      else if (cb > 0) txt(cb + "연속", W / 2, wy() - 8, 18, "#fff", { st: INK });
      if (ph === "fly") {
        const q = Math.min(1, tt / 0.55),
          [a, b] = this.cpos(q);
        l.clearRect(0, 0, 215, 466);
        for (let i = 1; i < 6; i++) {
          const z = q - i * 0.045;
          if (z > 0) {
            const [c, d] = this.cpos(z);
            px_(c / SK, DY_(d), i < 3 ? 2 : 1, i < 3 ? 2 : 1, i % 2 ? "#fff3a0" : "#ffb52e");
          }
        }
        coinD(a / SK, DY_(b), tt);
        x.drawImage(L, 0, SY(), W, 466 * SK);
      }
    },
    top() {
      hearts(life);
      slots(fev > 0 ? fev : cb % 3, () => pix("coin"));
      if (fev > 0) txt("피버!", 92, 89, 14, "#8bf0e0", { al: "left", st: INK });
    },
  });
}
