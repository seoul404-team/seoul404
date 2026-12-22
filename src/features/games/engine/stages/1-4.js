/* 이태원 : 해방촌 108계단 */
{
  let st, i, f, pw, dead, ca, cb, chs, stun, fall, fnx, life;
  const DX = 28 * DOT,
    DY = 18 * DOT; /* 한 칸 = 28 x 18도트 */
  const BG = [img("@media/1-4-1.webp@"), img("@media/1-4-2.webp@"), img("@media/1-4-3.webp@")],
    SP = img("@media/1-4-4.webp@"),
    DU = [img("@media/1-4-5.webp@"), img("@media/1-4-6.webp@"), img("@media/1-4-7.webp@")];
  let tod = 0;
  /* 계단 그림 번호 (st_step.png: 0 돌, 1 금 간 돌, 2·3 담쟁이, 4 화분, 5 벽화, 6 노란 계단, 7~18 = 25~300 숫자, 19 = 108) */
  const kind = (k) => {
    if (k === 108) return 19;
    if (k && k % 25 === 0) return k <= 300 ? 6 + k / 25 : 6;
    const r = (((Math.sin(k * 91.7) * 43758.5) % 1) + 1) % 1;
    return r < 0.5 ? 0 : r < 0.64 ? 1 : r < 0.74 ? 2 : r < 0.84 ? 3 : r < 0.94 ? 4 : 5;
  };
  const step = (k, a, b) => {
    const c = kind(k),
      z = c === 4 && st[k + 1] < st[k],
      ti = Math.floor(tod),
      tf = tod - ti,
      q = (t) =>
        snap((s) => {
          const m = bigOf(SP, s),
            u = s * DOT,
            l = Math.round(c * 34 * u),
            w = Math.round((c + 1) * 34 * u) - l,
            v = Math.round(t * 46 * u),
            h = Math.round((t + 1) * 46 * u) - v,
            X = Math.round((a - 17) * u),
            Y = Math.round((b - 14) * u);
          if (z) {
            x.translate(X + w, 0);
            x.scale(-1, 1);
            x.drawImage(m, l, v, w, h, 0, Y, w, h);
          } else x.drawImage(m, l, v, w, h, X, Y, w, h);
        });
    q(ti);
    if (tf > 0) {
      const g = x.globalAlpha;
      x.globalAlpha = g * tf;
      q(ti + 1);
      x.globalAlpha = g;
    }
  };
  const FK = [
    ["화분", "#c96a3a"],
    ["빨래", "#8fd8ff"],
    ["이불", "#ff9fb8"],
    ["슬리퍼", "#ffd94a"],
  ];
  const fobj = (k) => {
    const c = FK[k][1];
    if (k === 0) {
      path("M-12-6H12L8 12H-8Z", c, INK, 2.5);
      ell(-4, -12, 6, 7, "#4f9a38", INK, 2);
      ell(5, -14, 5, 6, "#62b04a", INK, 2);
    } else if (k === 1) {
      rr(-12, -14, 24, 26, 4, c, INK, 2.5);
      path("M-12-14L-18-6M12-14L18-6", null, INK, 2.5);
    } else if (k === 2) {
      rr(-18, -10, 36, 22, 6, c, INK, 2.5);
      path("M-12-2H12M-12 5H12", null, "#fff", 2);
    } else {
      rr(-12, -5, 24, 10, 5, c, INK, 2.5);
      path("M-6-5Q0-12 6-5", null, INK, 2.5);
    }
  };
  games.push({
    instructions: {
      g: "해방촌 108계단을 올라가요",
      m: "다음 계단이 있는 쪽 화면을 눌러요",
      pc: "다음 계단 쪽 ← → 를 눌러요",
      w: "잘못 누르면 하트가 줄어요. 비둘기한테 잡히면 끝!",
    },
    id: "mg.stair",
    dot: 1,
    title: "해방촌 108계단",
    sub: "비둘기 떼를 피해 올라가요",
    hd: "#ffb38a",
    bg: "#40306b",
    goal: 108,
    unit: "칸",
    hint: "다음 계단 쪽을 빨리빨리! 밑에서 비둘기가 올라와요",
    help: "밑에서 비둘기 떼가 계속 올라와요!\n다음 계단이 왼쪽에 있으면 ◀, 오른쪽에 있으면 ▶를 눌러요.\n틀리면 하트가 하나 줄어요. 하트 3개를 다 쓰거나 비둘기한테 잡히면 끝!",
    tips: [
      "해방촌에는 진짜 108계단이 있고, 옆에 승강기도 있어요.",
      "해방촌 루프탑에서는 남산타워가 잘 보여요.",
    ],
    pad: [
      { t: "◀", c: "#ff9fb8" },
      { t: "▶", c: "#8bdc2f" },
    ],
    down(a) {
      hit(a < W / 2 ? 0 : 1);
      key.fill(false);
    },
    init() {
      st = [0];
      i = 0;
      f = 1;
      pw = 1;
      dead = 0;
      life = 3;
      chs = -6;
      stun = 0;
      fall = [];
      fnx = 4;
      this.d = 1;
      this.run = 3;
      while (st.length < 40) this.more();
      ca = 0;
      cb = 0;
      tod = 0;
    },
    more() {
      if (this.run-- <= 0) {
        this.d *= -1;
        this.run = Math.floor(rnd(0, 5));
      }
      let v = st[st.length - 1] + this.d;
      if (Math.abs(v) > 40) {
        this.d *= -1;
        v = st[st.length - 1] + this.d;
      }
      st.push(v);
    },
    press(k) {
      if (dead > 0 || stun > 0) return;
      f = k === 0 ? -1 : 1;
      if (st[i + 1] === st[i] + f) {
        i++;
        add(1);
        while (st.length < i + 40) this.more();
        beep(420 + (i % 8) * 50, 520 + (i % 8) * 50, 0.06, "triangle", 0.08);
        if (i % 25 === 0) pop(i + "칸!", W / 2, H * 0.3, "#8bf0e0", 36);
      } else {
        life--;
        shake = 0.7;
        bad();
        if (life <= 0) {
          dead = 0.9;
          pop("하트를 다 썼어요!", W / 2, H * 0.3, "#ff8a80", 32);
        } else {
          stun = 0.45;
          pop("어어?! 하트 -1", W / 2, H * 0.3, "#ff8a80", 32);
        }
      }
    },
    step(dt) {
      tod += clamp((i >= 120 ? 2 : i >= 55 ? 1 : 0) - tod, -dt * 0.5, dt * 0.5);
      ca += (st[i] - ca) * Math.min(1, dt * 14);
      cb += (i - cb) * Math.min(1, dt * 14);
      if (dead > 0) {
        if ((dead -= dt) <= 0) end();
        return;
      }
      stun -= dt;
      if (false && (fnx -= dt) <= 0) {
        fnx = Math.max(1.3, 3.2 - i * 0.012) * rnd(0.8, 1.2);
        const k = i + Math.floor(rnd(2, 5));
        fall.push({ k, t: 1.3, ty: Math.floor(rnd(0, 4)), l: 0 });
      }
      for (const o of fall) {
        if (o.t > 0) {
          o.t -= dt;
          if (o.t <= 0) {
            burst(W / 2 + (st[o.k] - ca) * DX, H * 0.66 - (o.k - cb) * DY, [FK[o.ty][1], "#fff"], 10);
            beep(160, 60, 0.15, "sawtooth", 0.06);
            if (i === o.k) {
              stun = 0.9;
              shake = 1;
              bad();
              pop(FK[o.ty][0] + " 조심!", W / 2, H * 0.3, "#ff8a80", 30);
            }
          }
        } else o.l += dt;
      }
      fall = fall.filter((o) => o.l < 0.6 && o.k > i - 8);
      if (i > 0) chs += dt * (1.2 + Math.min(1.8, i * 0.015));
      chs = Math.max(chs, i - 7);
      if (chs >= i) {
        dead = 0.9;
        shake = 1;
        bad();
        pop("비둘기한테 잡혔다!", W / 2, H * 0.3, "#ff8a80", 30);
      }
    },
    draw() {
      /* 올라갈수록 동네가 아래로 내려감 (최대 190도트) */
      const dn = Math.round(190 * (1 - Math.exp(-Math.max(0, cb) / 125))),
        ti = Math.floor(tod),
        tf = tod - ti,
        yb = VH + dn * DOT,
        bg = (t) => sheetAt(BG[t], [0, 215, 666], W / 2, yb);
      bg(ti);
      if (tf > 0) {
        x.globalAlpha = tf;
        bg(ti + 1);
        x.globalAlpha = 1;
      }
      /* 화면 위치는 전부 도트 단위 : 계단, 포포, 비둘기가 같은 칸에 맞음 */
      const ox = Math.round(ca * 28),
        oy = Math.round(cb * 18),
        px = (k) => 107 + st[k] * 28 - ox,
        py = (k) => 253 - Math.round(k * 18) + oy;
      for (let k = Math.min(st.length - 1, i + 18); k >= Math.max(0, i - 9 - Math.ceil((VH - H) / DY)); k--)
        step(k, px(k), py(k));
      const sh = stun > 0 && dead <= 0 ? Math.round(Math.sin(T * 40) * 1.4) : 0,
        hop = Math.round(Math.max(0, Math.min(1, (i - cb) * 2)) * 3);
      cocoAt(
        (px(i) + sh + 0.5) * DOT,
        (py(i) + 3 - hop) * DOT,
        CAT2,
        f,
        1,
        0,
        dead > 0 ? 5 : Math.abs(i - cb) > 0.25 ? 3 + (i % 2) : -1,
        1,
      );
      const by = py(chs) + 18,
        top = by - 12,
        end = VH / DOT;
      const dust = (t) => {
        for (let y = top, n = 0; y < end; y += 27, n++)
          strip(
            DU[t],
            (n % 2 ? -1 : 1) * Math.round(T * (9 - Math.min(n, 3) * 2)) + n * 61,
            (y + Math.round(Math.sin(T * 2 + n * 1.7) * 1.4)) * DOT,
          );
      };
      dust(ti);
      if (tf > 0) {
        x.globalAlpha = tf;
        dust(ti + 1);
        x.globalAlpha = 1;
      }
      for (let k = 0; k < 6; k++)
        at(
          Math.round(16 + k * 36 + Math.sin(T * 2 + k * 2) * 5) * DOT,
          Math.round(by + 16 + (k % 2) * 9 + Math.sin(T * 7 + k * 3) * 2) * DOT,
          () => bird(T * 1.2 + k * 0.21, k % 2 === 1),
        );
      for (let k = 0; k < 7; k++)
        at(
          Math.round(11 + k * 32 + Math.sin(T * 3 + k) * 4) * DOT,
          Math.round(by - 4 + Math.sin(T * 9 + k * 2) * 2.4) * DOT,
          () => bird(T * 1.2 + k * 0.13, k % 2 === 0),
        );
    },
    top() {
      hearts(life);
      const gap = Math.max(0, i - chs);
      txt(
        "비둘기 " + gap.toFixed(1) + "칸",
        W / 2,
        TOP + 24,
        17,
        gap < 2.5 ? (Math.sin(T * 20) > 0 ? "#ff5c5c" : "#ffb0a0") : "#fff",
        { sans: 1, w: 900, st: INK, lw: 5 },
      );
    },
  });
}
