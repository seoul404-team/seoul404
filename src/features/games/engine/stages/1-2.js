Object.assign(IM, {
  kat: img("@media/kat.webp@"),
});
/* 남산 : 돈까스 */
{
  let sl, life, combo, made, lv, lt;
  /* c 익는 시간(초), w 건질 수 있는 시간(초), b 보너스 점수, q 빨리 건져야 하는 튀김.
   레벨이 오르면 익는 시간은 그대로 빨라지고, 건질 시간은 조금만 줄어듦(최대 WMAX배) */
  const KT = {
    katsu: { n: "돈까스", c: 2.6, w: 3, b: 0 },
    squid: { n: "오징어", c: 2.1, w: 2.6, b: 0 },
    shrimp: { n: "새우", c: 1.6, w: 2.2, b: 20, q: 1 },
    roll: { n: "김말이", c: 1.4, w: 1.9, b: 40, q: 1 },
  };
  const LVK = [0, 1, 1.3, 1.6],
    WMAX = 1.35;
  const RAW = 2.1,
    OK = 2.6,
    GOLD = 3.8,
    WARN = 3.9,
    BURN = 4.7;
  /* 그림 : 폭 215도트짜리 작은 판(O)에 도트 단위로 다 그린 뒤 한 번에 키움. 조각은 그림/돈까스_원본/make.js
   FT 튀김기 위, OT~OB 기름, 아래 남는 곳은 조절판 (모두 도트) */
  const KB = {
    katsu0: [0, 56, 40],
    katsu1: [57, 56, 40],
    katsu2: [114, 56, 40],
    shrimp0: [171, 56, 22],
    shrimp1: [228, 56, 22],
    shrimp2: [285, 56, 22],
    squid0: [342, 40, 30],
    squid1: [383, 40, 30],
    squid2: [424, 40, 30],
    roll0: [465, 54, 22],
    roll1: [520, 54, 22],
    roll2: [575, 54, 22],
    tong0: [630, 66, 46],
    tong1: [697, 66, 46],
    warn: [764, 25, 22],
  };
  const O = document.createElement("canvas"),
    o = O.getContext("2d"),
    BGK = document.createElement("canvas"),
    FT = 52,
    OT = FT + 9;
  let NH = 0,
    OB = 0,
    lf,
    dp,
    gl,
    tmp;
  const R = (a, b, w, h, c, g = o) => {
    g.fillStyle = c;
    g.fillRect(Math.round(a), Math.round(b), w, h);
  };
  /* 모서리가 둥근 네모와 동그란 도트 */
  const RR = (g, a, b, w, h, q, c) => {
    g.fillStyle = c;
    for (let j = 0; j < h; j++) {
      const d = Math.max(q - j - 0.5, q - h + j + 0.5, 0),
        i = d ? Math.round(q - Math.sqrt(q * q - d * d)) : 0;
      g.fillRect(a + i, b + j, w - 2 * i, 1);
    }
  };
  const BL = (a, b, q, c) => RR(o, Math.round(a - q), Math.round(b - q), 2 * q, 2 * q, q, c);
  const spk = (k, a, b) => {
    const q = KB[k];
    if (IM.kat.naturalWidth)
      o.drawImage(
        IM.kat,
        q[0],
        0,
        q[1],
        q[2],
        Math.round(a - q[1] / 2),
        Math.round(b - q[2] / 2),
        q[1],
        q[2],
      );
  };
  /* 기포 : 점 → 작은 마름모 → 큰 마름모 → 톡 */
  const bub = (a, b, u, c) => {
    a = Math.round(a);
    b = Math.round(b);
    if (u < 0.25) R(a, b, 1, 1, c);
    else if (u < 0.6) {
      R(a, b - 1, 1, 1, c);
      R(a, b + 1, 1, 1, c);
      R(a - 1, b, 1, 1, c);
      R(a + 1, b, 1, 1, c);
    } else if (u < 0.88) {
      R(a - 1, b - 2, 3, 1, c);
      R(a - 1, b + 2, 3, 1, c);
      R(a - 2, b - 1, 1, 3, c);
      R(a + 2, b - 1, 1, 3, c);
    } else {
      R(a - 3, b - 1, 1, 1, c);
      R(a + 3, b - 1, 1, 1, c);
      R(a, b - 3, 1, 1, c);
      R(a, b + 3, 1, 1, c);
    }
  };
  const drop = (a, b, n, v, C) => {
    for (let i = 0; i < n; i++) {
      const g = Math.PI * (1 + (i + Math.random() * 0.6) / n);
      dp.push({
        x: a + Math.cos(g) * 14,
        y: b + Math.sin(g) * 5,
        vx: Math.cos(g) * v * rnd(0.5, 1),
        vy: Math.sin(g) * v * rnd(0.8, 1.4) - 20,
        l: rnd(0.3, 0.5),
        c: C[i % C.length],
        z: Math.random() < 0.35 ? 2 : 1,
      });
    }
  };
  const OIL = ["#f6dca0", "#e4b66e", "#c98f45"];
  /* 지글 소리 */
  const sizz = (len, v) => {
    if (!sound || !ac) return;
    try {
      const n = (ac.sampleRate * len) | 0,
        b = ac.createBuffer(1, n, ac.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.2 ? 1 : 0.35);
      const q = ac.createBufferSource(),
        f = ac.createBiquadFilter(),
        g = ac.createGain();
      f.type = "highpass";
      f.frequency.value = 3200;
      q.buffer = b;
      g.gain.setValueAtTime(v, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0008, ac.currentTime + len);
      q.connect(f).connect(g).connect(ac.destination);
      q.start();
    } catch (e) {}
  };

  const D7 = {
    0: ["111", "101", "101", "101", "111"],
    1: ["010", "110", "010", "010", "111"],
    2: ["111", "001", "111", "100", "111"],
    3: ["111", "001", "111", "001", "111"],
    4: ["101", "101", "111", "001", "001"],
    5: ["111", "100", "111", "001", "111"],
    6: ["111", "100", "111", "101", "111"],
    7: ["111", "001", "001", "001", "001"],
    8: ["111", "101", "111", "101", "111"],
    9: ["111", "101", "111", "001", "111"],
  };
  /* 안 움직이는 배경 : 타일 벽, 튀김기 몸통, 기름통, 바구니 철망, 조절판 */
  const mkBG = () => {
    NH = Math.ceil(VH / DOT);
    OB = NH - 43;
    O.width = BGK.width = 215;
    O.height = BGK.height = NH;
    const g = BGK.getContext("2d"),
      q = (a, b, w, h, c) => R(a, b, w, h, c, g);
    q(0, 0, 215, NH, "#d8c19a");
    for (let j = 0, b = -4; b < NH; j++, b += 12)
      for (let i = -1; i < 19; i++) {
        const a = i * 12 + (j % 2) * 6 - 2,
          k = (i * 7 + j * 13) % 11;
        q(a, b, 11, 11, k === 3 ? "#e9b978" : k === 7 ? "#f3e0bd" : "#eed9b3");
        q(a, b, 11, 1, k === 3 ? "#f4cf98" : "#fbeed2");
        q(a, b + 10, 11, 1, k === 3 ? "#cf9a58" : "#d9bf93");
      }
    /* 튀김기 위쪽 선반과 그림자 */
    q(0, FT - 8, 215, 1, "#14152f");
    q(0, FT - 7, 215, 5, "#8e5a2e");
    q(0, FT - 7, 215, 1, "#b97c45");
    q(0, FT - 2, 215, 1, "#14152f");
    q(0, FT - 1, 215, NH - FT + 1, "#a9733f");
    for (let b = FT + 12; b < NH; b += 17) {
      q(0, b, 215, 1, "#8e5a2e");
      q(0, b + 1, 215, 1, "#b98450");
    }
    RR(g, 3, FT + 3, 209, NH - FT - 5, 15, "#6b4323");
    RR(g, 3, FT, 209, NH - FT - 4, 15, "#14152f");
    RR(g, 5, FT + 2, 205, NH - FT - 8, 13, "#535f7e");
    q(18, FT + 2, 179, 1, "#8794b8");
    q(16, FT + 3, 183, 1, "#6c7a9e");
    q(18, NH - 7, 179, 1, "#3b4866");
    RR(g, 9, FT + 6, 197, OB - FT - 3, 10, "#3b4866");
    RR(g, 11, FT + 8, 193, OB - FT - 7, 9, "#14152f");
    RR(g, 12, OT, 191, OB - OT, 8, "#6f4a20");
    RR(g, 13, OT + 3, 189, OB - OT - 4, 8, "#855b2a");
    for (let a = 23; a < 196; a += 12) q(a, OT + 6, 1, OB - OT - 11, "#7b5325");
    for (let b = OT + 12; b < OB - 6; b += 12) q(17, b, 181, 1, "#7b5325");
    for (const [a, b] of [
      [8, FT + 18],
      [206, FT + 18],
      [8, OB - 12],
      [206, OB - 12],
    ]) {
      q(a - 1, b - 1, 3, 3, "#3b4866");
      q(a - 1, b - 1, 2, 1, "#8794b8");
    }
    /* 조절판 */
    const p = OB + 5;
    RR(g, 16, p, 120, 27, 4, "#14152f");
    RR(g, 17, p + 1, 118, 25, 3, "#66749a");
    q(20, p + 1, 112, 1, "#8794b8");
    RR(g, 22, p + 5, 37, 17, 2, "#14152f");
    for (let i = 0; i < 5; i++) {
      q(150, p + 3 + i * 5, 44, 2, "#2b3350");
      q(150, p + 5 + i * 5, 44, 1, "#8794b8");
    }
    for (const a of [84, 106]) {
      RR(g, a - 8, p + 5, 16, 16, 8, "#14152f");
      RR(g, a - 7, p + 6, 14, 14, 7, "#2b3350");
      RR(g, a - 6, p + 6, 12, 11, 6, "#465273");
    }
  };
  games.push({
    instructions: {
      g: "튀김을 딱 맞게 익혀서 꺼내요",
      m: "「덜 익음」이 사라진 튀김을 콕 눌러요",
      pc: "방향키로 고르고 익으면 Enter로 꺼내요",
      w: "덜 익은 걸 누르면 하트가 줄고, 「빨리!」가 붙은 건 금방 타요",
      f: "tap",
    },
    id: "mg.katsu",
    title: "남산 돈까스",
    bg: "#8a4a1f",
    goal: 3000,
    unit: "점",
    hint: "「덜 익음」이 사라지면 콕! ⚠가 뜨면 빨리!",
    how: "「빨리!」 붙은 새우는 먼저! 점수도 더 줘요",
    pad: [],
    keyboard: [["← ↑ ↓ →", "선택"], ["Enter", "꺼내기"]],
    coach: {
      steps: [
        {
          t: "「덜 익음」이 사라지면 콕 눌러요",
          s: "튀김이 익을 때까지 기다렸다가 눌러 봐요",
          pc: "익으면 Enter를 눌러 봐요",
          miss: "아직 덜 익었어요! 글자가 사라지면 눌러 봐요",
          holes() {
            const [a, b, h] = games[0].at(0);
            return [{ x: a - 70, y: b - h / 2, w: 140, h, k: 0, at: [100, h * 0.7] }];
          },
          act() {
            if (sl[0].t < RAW) return false;
            const [a, b] = games[0].at(0);
            games[0].down(a, b);
          },
        },
        coGoal("하트를 지키며 점수를 모으면 별을 받아요", "덜 익었거나 타면 하트가 줄어요. 「빨리!」가 붙은 튀김부터 꺼내요"),
      ],
      move(dt) {
        for (const s of sl) if (s.on) s.t = Math.min(s.t + dt * 0.9, Math.max(s.t, (OK + GOLD) / 2));
        for (const f of lf) f.t += dt;
        lf = lf.filter((f) => f.t < 0.6);
        for (const p of dp) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 260 * dt;
          p.l -= dt;
        }
        dp = dp.filter((p) => p.l > 0);
      },
    },
    init() {
      this.selected = null;
      lf = [];
      dp = [];
      gl = [];
      tmp = 180;
      life = 3;
      combo = 0;
      made = 0;
      lv = 1;
      lt = 0;
      sl = Array.from({ length: 6 }, (_, k) => ({ on: k < 2, t: -0.3 - k * 0.8, m: 1, ty: "katsu" }));
    },
    kinds() {
      return lv === 1 ? ["katsu"] : lv === 2 ? ["katsu", "katsu", "shrimp"] : ["katsu", "shrimp", "squid"];
    },
    fresh(s) {
      let L = this.kinds();
      if (sl.filter((q) => q !== s && q.on && KT[q.ty].q).length >= (lv === 3 ? 2 : 1))
        L = L.filter((t) => !KT[t].q);
      s.ty = pick(L);
      s.m = rnd(0.85, 1.05) * LVK[lv] * (1 + Math.min(0.25, T / 240));
    },
    at(k) {
      const t = OT * DOT,
        rh = ((Math.ceil(VH / DOT) - 43) * DOT - t) / 3;
      return [W / 2 + (k % 2 ? 1 : -1) * 75, t + rh * (Math.floor(k / 2) + 0.5), rh];
    },
    /* 다음 튀김. 집게가 빠지고 나서(실제 0.42초 뒤) 떨어지기 시작(.26) */
    next(s, t) {
      this.fresh(s);
      s.t = -Math.max(t, 0.26 + (0.42 * s.m * RAW) / KT[s.ty].c);
    },
    hurt(px, py, t) {
      life--;
      combo = 0;
      shake = 1;
      bad();
      pop(t, px, py, BAD, MID);
      if (life <= 0) end();
    },
    /* 집게로 집어서 가까운 옆으로 꺼냄 */
    lift(s, k, bad) {
      const [px, py] = this.at(k);
      lf.push({ ty: s.ty, st: s.t, x: px / DOT, y: py / DOT, d: k % 2 ? 1 : -1, t: 0, bad });
      drop(px / DOT, py / DOT, 10, 60, OIL);
      sizz(0.25, 0.05);
    },
    keyInput(direction) {
      const items = sl.flatMap((s, id) =>
        s.on ? [{ id, col: id % 2, row: Math.floor(id / 2) }] : []
      );
      if (direction || this.selected == null) {
        this.selected = gridTarget(items, this.selected, direction ?? directions.ArrowRight);
        return;
      }
      this.take(this.selected);
    },
    down(a, b) {
      this.selected = null;
      const k = sl.findIndex((s, j) => {
        const p = this.at(j);
        return s.on && Math.abs(a - p[0]) < 70 && Math.abs(b - p[1]) < p[2] / 2;
      });
      if (k >= 0) this.take(k);
    },
    take(k) {
      const s = sl[k],
        [px, py] = this.at(k);
      if (s.t < 0.15) return;
      if (s.t < RAW) {
        this.lift(s, k, 1);
        this.hurt(px, py, "덜 익었어요!");
        this.next(s, 0.6);
        return;
      }
      const perf = s.t >= OK && s.t < GOLD;
      combo++;
      made++;
      add((perf ? 100 : 50) + Math.min(30, combo * 3) + KT[s.ty].b);
      good();
      pop(KT[s.ty].n + (perf ? " 바삭!" : " 좋아!"), px, py, perf ? YEL : "#fff", perf ? MID : SMALL);
      burst(px, py, ["#ffd98a", "#d9902e"], 14);
      this.lift(s, k);
      this.next(s, rnd(0.3, 0.9));
    },
    step(dt) {
      const rd = Math.max(0.0001, T - lt),
        sp = dt / rd;
      lt = T;
      tmp += (180 - tmp) * Math.min(1, rd * 1.5);
      for (const f of lf) f.t += rd;
      lf = lf.filter((f) => f.t < 0.6);
      for (const p of dp) {
        p.x += p.vx * rd;
        p.y += p.vy * rd;
        p.vy += 260 * rd;
        p.l -= rd;
      }
      dp = dp.filter((p) => p.l > 0);
      for (const p of gl) p.t += rd;
      gl = gl.filter((p) => p.t < 0.5);
      if (Math.random() < rd * 2.2) drop(rnd(25, 190), rnd(OT + 12, OB - 10), 2, 26, OIL);
      const nl = T < 25 ? 1 : T < 55 ? 2 : 3;
      if (nl > lv) {
        lv = nl;
        pop("레벨 " + lv + "!", W / 2, VH * 0.3, YEL, TALL);
        pop(lv === 2 ? "새우 등장!" : "오징어 등장! 빨라요", W / 2, VH * 0.3 + 40, "#fff", SMALL);
        [523, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, f, 0.15, "square", 0.06), i * 90));
      }
      const n = [0, 3, 4, 6][lv];
      sl.forEach((s, k) => {
        if (k < n && !s.on) {
          s.on = true;
          s.t = -0.5;
          this.fresh(s);
        }
        if (!s.on) return;
        const o = s.t,
          k0 = KT[s.ty];
        s.t +=
          s.t < RAW
            ? (dt * s.m * RAW) / k0.c
            : ((rd * (BURN - RAW)) / k0.w) * clamp(1 + (s.m * sp - 1) * 0.35, 1, WMAX);
        if (o < WARN && s.t >= WARN) beep(900, 900, 0.06, "square", 0.04);
        if (o < 0 && s.t >= 0) {
          const p = this.at(k);
          drop(p[0] / DOT, p[1] / DOT, 18, 70, OIL);
          gl.push({ x: p[0] / DOT, y: p[1] / DOT, t: 0, k: 1 });
          sizz(0.5, 0.07);
          tmp = Math.max(174, tmp - 2);
        }
        if (o < RAW && s.t >= RAW) {
          const p = this.at(k);
          gl.push({ x: p[0] / DOT, y: p[1] / DOT, t: 0, k: 0 });
        }
        if (s.t > BURN) {
          const p = this.at(k);
          lf.push({ ty: s.ty, st: BURN, x: p[0] / DOT, y: p[1] / DOT, d: 0, t: 0 });
          burst(p[0], p[1], ["#222", "#555"], 18);
          feat();
          this.hurt(p[0], p[1], "탔어요!");
          s.t = -1;
          this.fresh(s);
        }
      });
    },
    /* 튀김 하나. t에 따라 덜 익음 → 익음 → 탐 그림을 겹쳐서 색이 천천히 변함 */
    food(ty, t, a, b, al = 1) {
      o.globalAlpha = al;
      spk(ty + (t < RAW ? 0 : 1), a, b);
      const f =
        t < RAW
          ? Math.floor(Math.max(0, t / RAW) ** 1.5 * 6) / 10
          : Math.floor(clamp((t - GOLD) / (BURN - GOLD), 0, 1) ** 1.4 * 8) / 8;
      if (f > 0) {
        o.globalAlpha = al * f;
        spk(ty + (t < RAW ? 1 : 2), a, b);
      }
      o.globalAlpha = 1;
    },
    draw() {
      if (NH !== Math.ceil(VH / DOT)) mkBG();
      o.drawImage(BGK, 0, 0);
      /* 기름 : 천천히 흐르는 빛, 여기저기 올라오는 기포 */
      for (let i = 0; i < 9; i++) {
        const y = OT + 14 + ((i * 53) % (OB - OT - 28)),
          a = 22 + ((i * 67) % 120) + Math.sin(T * 0.6 + i * 2) * 9,
          w = 14 + ((i * 5) % 13);
        R(a, y, w, 1, "#976a34");
        R(a + 4, y + 1, w - 9, 1, "#976a34");
        R(a + w + 3, y, 3, 1, "#976a34");
      }
      for (let i = 0; i < 34; i++) {
        const q = T * (0.55 + (i % 5) * 0.09) + i * 0.618,
          n = Math.floor(q),
          h = (i * 71 + n * 37) % 997;
        bub(
          20 + ((h * 53) % 176),
          OT + 9 + ((h * 89 + i * 13) % (OB - OT - 20)),
          q % 1,
          ["#9d6d36", "#a97942", "#c4924f"][i % 3],
        );
      }
      for (const p of gl)
        if (p.k) {
          const u = p.t / 0.5,
            a = 18 + u * 20,
            b = 8 + u * 12;
          o.globalAlpha = 1 - u;
          for (let i = 0; i < 40; i++) {
            const g = (i / 40) * Math.PI * 2;
            R(p.x + Math.cos(g) * a, p.y + Math.sin(g) * b, 2, 1, "#f0d092");
          }
          o.globalAlpha = 1;
        }
      const lab = [];
      sl.forEach((s, k) => {
        if (!s.on) return;
        const [A, B] = this.at(k),
          a = A / DOT,
          b = B / DOT,
          q = KB[s.ty + 0],
          w = q[1],
          h = q[2];
        /* 위에서 퐁당 */
        if (s.t < 0) {
          if (s.t > -0.26) {
            const u = -s.t / 0.26;
            o.globalAlpha = 1 - u * 0.7;
            RR(
              o,
              Math.round(a - w / 2 + 4 + u * 6),
              Math.round(b + h / 2 - 6 + u * 2),
              Math.round(w - 8 - u * 12),
              6,
              3,
              "#6b4520",
            );
            o.globalAlpha = 1;
            this.food(s.ty, 0, a, b - u * u * 62);
          }
          return;
        }
        const raw = s.t < RAW,
          hot = s.t >= WARN,
          bob = hot
            ? Math.round(Math.sin(T * 50 + k))
            : Math.round(Math.sin(T * (raw ? 9 : 5) + k * 2) * 0.9),
          X = a + (hot ? bob : 0),
          Y = b + (hot ? 0 : bob);
        o.globalAlpha = 0.55;
        for (let i = 0; i < 3; i++)
          RR(
            o,
            Math.round(a - w / 2 - 1 + i * 2),
            Math.round(b - h / 2 + 4 + i),
            w + 2 - i * 4,
            h - 2,
            Math.min(11, (h / 2 - 1) | 0),
            "#6b4520",
          );
        o.globalAlpha = 1;
        /* 튀김 둘레 기포 : 덜 익었을 때 바글바글, 다 익으면 잦아듦 */
        const n = raw ? 30 : hot ? 26 : 15;
        for (let i = 0; i < n; i++) {
          const z = T * (raw ? 2.6 : hot ? 3.2 : 1.5) + i * 0.618,
            m = Math.floor(z),
            g = (i / n + ((m * 7 + i) % 5) * 0.012) * Math.PI * 2,
            e = 2 + ((m * 3 + i * 5) % 5);
          bub(
            a + Math.cos(g) * (w / 2 + e - 1),
            b + 1 + Math.sin(g) * (h / 2 + e - 1),
            z % 1,
            OIL[(i + m) % 3],
          );
        }
        this.food(s.ty, s.t, X, Y);
        /* 위에서 톡톡 터지는 작은 기포 */
        if (raw)
          for (let i = 0; i < 5; i++) {
            const z = T * 2.2 + i * 0.37 + k,
              m = Math.floor(z),
              c = ((m * 17 + i * 29) % 31) / 31 - 0.5,
              d = ((m * 23 + i * 11) % 29) / 29 - 0.5;
            if (s.ty !== "squid") bub(X + c * w * 0.6, Y + d * h * 0.5, z % 1, "#fff8df");
          }
        /* 타기 직전 연기 */
        if (s.t > GOLD)
          for (let i = 0; i < 5; i++) {
            const z = (T * 1.1 + i * 0.2 + k * 0.3) % 1;
            o.globalAlpha = (hot ? 0.55 : 0.3) * (1 - z);
            BL(
              X - 14 + i * 7 + Math.sin(T * 3 + i) * 3,
              Y - 4 - z * 26,
              2 + Math.round(z * 3),
              hot ? "#3a3038" : "#d8cdbd",
            );
          }
        o.globalAlpha = 1;
        /* 익은 정도 막대 */
        const by = Math.round(b + h / 2 + 7),
          bx = Math.round(a) - 24,
          fw = Math.round(46 * Math.min(1, s.t / BURN));
        R(bx, by, 48, 5, "#14152f");
        R(bx + 1, by + 1, 46, 3, "#4a3116");
        R(bx + 1, by + 1, fw, 3, raw ? "#cfd3ea" : hot ? "#ff5c5c" : "#8cdb3c");
        R(bx + 1, by + 1, fw, 1, raw ? "#ffffff" : hot ? "#ffa0a0" : "#c6f58a");
        R(bx + 1 + Math.round((46 * RAW) / BURN), by, 1, 5, "#14152f");
        if (hot && Math.sin(T * 26) > -0.2) spk("warn", X, Y - 1);
        lab.push([s, X * DOT, Y * DOT, h]);
      });
      /* 다 익은 순간 반짝 */
      for (const p of gl)
        if (!p.k) {
          const u = p.t / 0.5;
          for (let i = 0; i < 6; i++) {
            const g = (i / 6) * Math.PI * 2 + 0.4,
              d = 20 + u * 14,
              a = Math.round(p.x + Math.cos(g) * d * 1.25),
              b = Math.round(p.y + Math.sin(g) * d * 0.75),
              z = u < 0.3 ? 1 : u < 0.7 ? 2 : 1;
            R(a - z, b, 2 * z + 1, 1, "#fff3c4");
            R(a, b - z, 1, 2 * z + 1, "#fff3c4");
            R(a, b, 1, 1, "#ffffff");
          }
        }
      /* 집게로 꺼내는 튀김. d가 0이면 타서 가라앉는 것 */
      for (const f of lf) {
        if (!f.d) {
          const u = f.t / 0.6;
          this.food(f.ty, BURN, f.x, f.y + u * 5, 1 - u);
          for (let i = 0; i < 6; i++) {
            o.globalAlpha = 0.6 * (1 - u);
            BL(
              f.x - 18 + i * 7,
              f.y - u * (18 + (i % 3) * 8),
              3 + Math.round(u * 4),
              i % 2 ? "#2b2430" : "#4a3f48",
            );
          }
          o.globalAlpha = 1;
          continue;
        }
        const c = clamp(f.t / 0.1, 0, 1),
          up = clamp((f.t - 0.1) / 0.14, 0, 1),
          go = clamp((f.t - 0.22) / 0.36, 0, 1) ** 2,
          ox = f.d * go * 150 + (f.bad && f.t < 0.3 ? Math.round(Math.sin(f.t * 70) * 2) : 0),
          oy = -up * 12,
          tx = f.x + ox + f.d * (1 - c) * 60;
        if (up > 0 && go < 1) {
          o.globalAlpha = 0.35 * (1 - go);
          RR(o, Math.round(f.x + ox - 20), Math.round(f.y + 6), 40, 10, 5, "#3d2610");
          o.globalAlpha = 1;
        }
        this.food(f.ty, f.st, f.x + ox, f.y + oy);
        if (up > 0)
          for (let i = 0; i < 4; i++) {
            const z = (f.t * 3 + i * 0.27) % 1;
            R(f.x + ox - 15 + i * 9, f.y + oy + 8 + z * 18, 1, 2, OIL[i % 3]);
          }
        const q = KB[c < 1 ? "tong0" : "tong1"];
        o.save();
        o.translate(Math.round(tx), Math.round(f.y + oy - q[2] / 2));
        if (f.d < 0) o.scale(-1, 1);
        if (IM.kat.naturalWidth) o.drawImage(IM.kat, q[0], 0, q[1], q[2], -8, 0, q[1], q[2]);
        o.drawImage(paw(c < 1 ? 0 : 1), 30, 0);
        o.restore();
      }
      for (const p of dp) R(p.x, p.y, p.z, p.z, p.c);
      /* 김 : 기름 위로 피어오름 */
      for (let i = 0; i < 7; i++) {
        const z = (T * 0.16 + i * 0.143) % 1,
          a = 24 + ((i * 61) % 168) + Math.sin(T * 0.8 + i) * 6,
          b = OB - 20 - ((i * 83) % (OB - OT - 50)) - z * 46;
        o.globalAlpha = 0.13 * Math.sin(z * Math.PI);
        BL(a, b, 4 + Math.round(z * 4), "#fff6e0");
        BL(a + 6, b + 3, 3 + Math.round(z * 3), "#fff6e0");
      }
      o.globalAlpha = 1;
      /* 조절판 : 온도, 불 들어온 램프, 레벨만큼 돌아간 손잡이 */
      const p = OB + 5,
        d = String(Math.round(tmp + Math.sin(T * 1.7) * 0.8));
      [...d].forEach((c, i) =>
        D7[c].forEach((l, j) =>
          [...l].forEach((v, n) => {
            if (v === "1") R(26 + i * 8 + n * 2, p + 8 + j * 2, 2, 2, tmp < 178.5 ? "#ffb52e" : "#ff5c5c");
          }),
        ),
      );
      R(51, p + 8, 2, 2, "#ff5c5c");
      [84, 106].forEach((a, i) => {
        const g = -2.4 + (i ? lv * 0.75 : 1.6) + (i ? 0 : Math.sin(T) * 0.05);
        for (let n = 1; n < 6; n++)
          R(
            a + Math.cos(g - Math.PI / 2 + 1.2) * n,
            p + 12 + Math.sin(g - Math.PI / 2 + 1.2) * n,
            1,
            1,
            "#ffe05c",
          );
      });
      const on = Math.sin(T * 5) > -0.4;
      R(122, p + 8, 6, 6, "#14152f");
      R(123, p + 9, 4, 4, on ? "#ff5c5c" : "#7a2c34");
      if (on) R(123, p + 9, 2, 1, "#ffc2c2");
      R(122, p + 16, 6, 6, "#14152f");
      R(123, p + 17, 4, 4, "#8cdb3c");
      R(123, p + 17, 2, 1, "#d8ffb0");
      snap((z) => {
        x.imageSmoothingEnabled = false;
        /* 화면 위쪽 빈자리 : 24줄마다 되풀이되는 벽돌을 위로 이어 붙임 */
        for (const b of [-24, -48])
          x.drawImage(BGK, 0, 0, 215, 24, 0, Math.round(b * z * DOT), Math.round(215 * z * DOT), Math.round((b + 24) * z * DOT) - Math.round(b * z * DOT));
        x.drawImage(O, 0, 0, Math.round(215 * z * DOT), Math.round(NH * z * DOT));
      });
      for (const [s, X, Y] of lab) {
        if (s.t >= WARN) continue;
        if (s.t < RAW) txt("덜 익음", X, Y + 6, 15, "#5a3c1e", { max: 48, sans: 1, w: 900, st: "#fae4b4" });
        else if (made < 4 && s.t >= OK && s.t < GOLD) txt("지금!", X, Y + 8, 24, "#fff", { st: INK });
      }
      for (const [s, X, Y, h] of lab)
        if (KT[s.ty].q && s.t >= RAW) {
          const z = 1 + 0.08 * Math.sin(T * 16);
          at(
            X,
            Y - (h / 2) * DOT - 15,
            () => {
              rr(-23, -12, 46, 23, 11, "#d8343f", INK, 3);
              txt("빨리!", 0, 5, 14, "#fff", { max: 38, sans: 1, w: 900 });
            },
            z,
            z,
          );
        }
    },
    top() {
      if (this.selected != null && document.activeElement === cv) {
        const [a, b, h] = this.at(this.selected);
        focusBox(a - 62, b - h / 2 + 5, 124, h - 10);
      }
      hearts(life);
      stat("레벨 " + lv);
    },
  });
}
