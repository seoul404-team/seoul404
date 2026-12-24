Object.assign(IM, {
  i_egg: img("@media/i_egg.webp@"),
  i_noodle: img("@media/i_noodle.webp@"),
  i_soup: img("@media/i_soup.webp@"),
  i_water: img("@media/i_water.webp@"),
  rmDay: img("@media/rmDay.webp@"),
  rmEve: img("@media/rmEve.webp@"),
  rmNight: img("@media/rmNight.webp@"),
  rmObj: img("@media/rmObj.webp@"),
});
/* 5. 한강 라면 */
{
  let seq, i, life, ph, tw, v, wait, cust, bowl, msg, mood, drops, sky;
  const CHK = [
    "............##..",
    "...........#hh#.",
    "..........#hoo#.",
    ".##......#hoo#..",
    "#hh#....#hoo#...",
    "#hoo#..#hoo#....",
    ".#hoo##hoo#.....",
    "..#hoohoo#......",
    "...#hooo#.......",
    "....#oo#........",
    ".....##.........",
  ].map((r) => r.padEnd(16, "."));
  /* 그림은 그림/라면_원본/make.js. sky = 지금까지 끓인 그릇 수를 천천히 따라감(3~4 노을, 7~8 밤) */
  const RM = {
    bowl: [0, 100, 58],
    water: [101, 100, 58],
    soup: [202, 100, 58],
    powder: [303, 100, 58],
    nd1: [404, 100, 58],
    nd2: [505, 100, 58],
    egg: [606, 29, 13],
    st0: [636, 12, 26],
    st1: [649, 12, 26],
    mach: [662, 122, 41],
  };
  /* 재료 번호: 0 물, 1 면, 2 계란, 3 스프. BT는 버튼 순서 */
  const BT = [0, 3, 1, 2];
  const ORD = [
    ["기본 라면이요!", [0, 3, 1, 2]],
    ["스프 먼저 파예요!", [0, 3, 1]],
    ["면 먼저 파예요!", [0, 1, 3]],
    ["스프 먼저, 계란도!", [0, 3, 1, 2]],
    ["면 먼저, 계란도!", [0, 1, 3, 2]],
    ["계란부터 톡!", [0, 2, 3, 1]],
    ["계란은 중간에!", [0, 3, 2, 1]],
    ["면 두 개요!", [0, 3, 1, 1]],
    ["계란 두 개요!", [0, 1, 3, 2, 2]],
    ["물 많이요!", [0, 0, 3, 1]],
    ["배고파요! 곱빼기!", [0, 3, 1, 1, 2]],
  ];
  games.push({
    instructions: {
      g: "주문대로 라면 재료를 넣어요",
      m: "바늘이 초록 칸에 오면 맞는 재료 버튼을 눌러요",
      pc: "바늘이 초록 칸에 오면 1 물 · 2 스프 · 3 면 · 4 계란",
      w: "손님마다 순서가 달라요! 순서가 틀리면 하트가 줄어요",
    },
    id: "mg.ramen",
    dot: 1,
    title: "한강 라면",
    bg: "#a8672e",
    goal: 2000,
    unit: "점",
    hint: "바늘이 초록에 올 때 맞는 재료를 눌러요",
    pad: [
      { t: "물", c: "#bfe2ff", img: "i_water" },
      { t: "스프", c: "#ffb3a0", img: "i_soup" },
      { t: "면", c: "#ffe29a", img: "i_noodle" },
      { t: "계란", c: "#fff", img: "i_egg" },
    ],
    coach: {
      steps: [
        {
          t: "노란 칸이 지금 넣을 재료예요",
          s: "손님이 주문한 순서대로 왼쪽부터 넣어요",
          holes: () => [{ x: 7 * DOT, y: 48 * DOT, w: 201 * DOT, h: 64 * DOT }],
        },
        {
          t: "바늘이 초록 칸에 오면 재료를 눌러요",
          s: "타이밍을 맞춰 직접 눌러 봐요",
          pc: "타이밍을 맞춰 눌러 봐요. 숫자 키 1~4도 돼요",
          miss: "아까워요! 바늘이 초록 칸에 올 때 다시 눌러 봐요",
          holes: () => {
            const k = Math.max(0, BT.indexOf(seq[i]));
            return [
              { x: 9 * DOT, y: 322 * DOT, w: 197 * DOT, h: 46 * DOT },
              { pad: k, k },
            ];
          },
          act(k) {
            const g = games[0],
              p = g.pos();
            if (p < g.z - 0.04 || p > g.z + tw + 0.04) return false;
            g.press(k);
          },
        },
        {
          t: "하트를 지키며 점수를 모으면 별을 받아요",
          s: "재료가 틀리거나 타이밍을 놓치면 하트가 줄어요. 손님마다 순서가 달라요!",
          holes: () => [
            { x: 4, y: 42, w: 84, h: 34 },
            { x: W - 84, y: 42, w: 80, h: 34 },
          ],
        },
      ],
      move(dt) {
        if (msg <= 0) ph += v * dt;
        for (const o of drops) o.t += dt * 3;
        drops = drops.filter((o) => o.t < 1);
        if (mood && (mood.t -= dt) <= 0) mood = null;
      },
    },
    init() {
      life = 3;
      bowl = 0;
      sky = 0;
      mood = null;
      drops = [];
      ph = 0;
      v = 1;
      this.next();
    },
    next() {
      cust = bowl < 2 ? ORD[0] : pick(ORD.filter((o) => o !== cust));
      seq = cust[1];
      i = 0;
      msg = 0;
      drops = [];
      this.zone();
    },
    zone() {
      tw = Math.max(0.22, 0.36 - bowl * 0.012);
      v = Math.min(1.5, 0.72 + bowl * 0.07);
      wait = Math.max(6, 10 - bowl * 0.3);
      this.z = rnd(0.1, 0.9 - tw);
    },
    pos() {
      const p = ph % 2;
      return p < 1 ? p : 2 - p;
    },
    press(b) {
      if (msg > 0) return;
      const k = BT[b],
        p = this.pos(),
        ok = p > this.z - 0.04 && p < this.z + tw + 0.04;
      if (k === seq[i] && ok) {
        const mid = Math.abs(p - this.z - tw / 2) < tw * 0.18;
        add(mid ? 120 : 80);
        good();
        pop(mid ? "완벽해!" : "좋아!", W / 2, H * 0.4, mid ? "#8bf0e0" : YEL, 30);
        mood = { p: 6, t: 0.7 };
        drops.push({ k, t: 0 });
        i++;
        if (i >= seq.length) {
          add(150);
          bowl++;
          msg = 1.5;
          mood.t = 1.5;
          pop("한 그릇 완성!", W / 2, H * 0.3, YEL, 38);
          beep(523, 1047, 0.35, "triangle", 0.1);
        } else this.zone();
      } else this.fail(k !== seq[i] ? "그거 아니야!" : "타이밍!");
    },
    fail(t) {
      life--;
      shake = 1;
      mood = { p: 7, t: 0.9 };
      bad();
      pop(t, W / 2, H * 0.4, "#ff8a80", 28);
      this.zone();
      if (life <= 0) end();
    },
    step(dt) {
      sky += clamp(bowl - sky, 0, dt * 0.35);
      if (mood && (mood.t -= dt) <= 0) mood = null;
      for (const o of drops)
        if ((o.t += dt * 3) >= 1 && !o.in) {
          o.in = true;
          burst(
            150 * DOT,
            261 * DOT,
            o.k === 3 || seq.slice(0, i).includes(3) ? ["#ff8a3c", "#ffe08a"] : ["#7ec8ee", "#fff"],
            9,
          );
        }
      drops = drops.filter((o) => !o.in);
      if (msg > 0) {
        if ((msg -= dt) <= 0) this.next();
        return;
      }
      ph += v * dt;
      if ((wait -= dt) <= 0) this.fail("너무 늦었어!");
    },
    draw() {
      /* 배경 30도트 위로 당김 : 다리와 물 위 건물이 주문판 아래로 보이게 */
      const bg = (im, al) => {
          if (!im.naturalWidth || al <= 0) return;
          x.globalAlpha = al;
          snap((z) => {
            x.drawImage(bigOf(im, z), 0, Math.round(-30 * DOT * z));
          });
          x.globalAlpha = 1;
        },
        ev = clamp(sky - 3, 0, 1),
        nt = clamp(sky - 7, 0, 1);
      if (ev < 1) bg(IM.rmDay, 1);
      if (nt < 1) bg(IM.rmEve, ev);
      bg(IM.rmNight, nt);
      /* 반짝이는 강물 */
      for (let k = 0; k < 12; k++)
        if (Math.sin(T * 2.2 + k * 1.9) > 0.35)
          dt2(
            (k * 47 + 13) % 205,
            (k % 3 ? 282 : 196) + ((k * 29) % 24),
            3 + (k % 3) * 2,
            1,
            nt > 0.5 ? "#ffcf7a" : ev > 0.5 ? "#ffe2c0" : "#e8f8ff",
          );
      const IC = ["i_water", "i_noodle", "i_egg", "i_soup"],
        ic = (k, a, b) => sheetAt(IM[IC[k]], [0, 32, 32], a, b),
        n = seq.length,
        g = 58,
        sx = W / 2 - ((n - 1) * g) / 2;
      /* 주문판 : 7,48부터 201x63도트. 꼬리는 포포 쪽으로 */
      x.globalAlpha = 0.25;
      dfill(8, 51, 201, 63, "#0c0820", 4);
      x.globalAlpha = 1;
      dbox(7, 48, 201, 63, "#fffaf0", "#14152f");
      dt2(9, 108, 197, 2, "#ecdcc0");
      for (let j = 0; j < 14; j++) {
        const l = 34 + Math.floor(j * 0.4),
          e = 50 - j;
        if (e < l) break;
        dt2(l - 1, 110 + j, e - l + 3, 1, "#14152f");
        if (e > l) dt2(l, 110 + j, e - l + 1, 1, "#fffaf0");
      }
      txt(cust[0], W / 2, TOP + 36, 23, "#14213d");
      dbox(164, 117, 44, 18, "#e2453c", "#14152f");
      dt2(168, 118, 36, 1, "#ff8a78");
      dt2(166, 132, 40, 2, "#b02a35");
      txt(bowl + "그릇", 186 * DOT, TOP + 141, 18, "#fff");
      seq.forEach((k, j) => {
        const on = j === i && msg <= 0,
          bx = sx + j * g,
          q = Math.round(bx / DOT);
        if (on) {
          dbox(q - 17, 70, 35, 35, YEL, "#14152f");
          dt2(q - 13, 71, 27, 1, "#fff6b8");
          dt2(q - 15, 102, 31, 2, "#e8b93a");
        }
        if (j < n - 1 && !on && !(j + 1 === i && msg <= 0))
          dmap(["##..", ".##.", "..##", ".##.", "##.."], Math.round((bx + g / 2) / DOT) - 2, 85, {
            "#": "#c9b48a",
          });
        x.globalAlpha = j < i ? 0.35 : 1;
        ic(k, q * DOT, (103 + (on && Math.sin(T * 8) > 0 ? -1 : 0)) * DOT);
        x.globalAlpha = 1;
        if (j < i) dmap(CHK, q - 8, 80, { "#": "#14152f", o: "#5cb53f", h: "#a0e07a" });
      });
      const got = seq.slice(0, Math.max(0, i - drops.length)),
        cn = (k) => got.filter((q) => q === k).length,
        ob = (k, a, b) => sheetAt(IM.rmObj, RM[k], a * DOT, b * DOT);
      /* 나무 탁자 : 324도트 줄부터 */
      const ty = 324,
        vh = Math.ceil(VH / DOT);
      dt2(0, ty, 215, 1, "#14152f");
      dt2(0, ty + 1, 215, 15, "#d99a55");
      dt2(0, ty + 1, 215, 2, "#f4c88a");
      for (let k = 0; k < 9; k++)
        dt2((k * 53 + 9) % 200, ty + 5 + ((k * 3) % 9), 12 + (k % 3) * 5, 1, "#c98742");
      dt2(0, ty + 16, 215, vh - ty - 16, "#a8672e");
      dt2(0, ty + 16, 215, 2, "#7a4520");
      for (let k = 0; k < 4; k++) dt2(22 + k * 57, ty + 18, 1, vh - ty - 18, "#8f5424");
      for (let k = 0; k < 14; k++)
        dt2((k * 71 + 31) % 205, ty + 24 + ((k * 37) % 110), 8 + (k % 3) * 4, 1, "#975a27");
      const cx = 150,
        my = ty + 10,
        by0 = my - 35;
      x.globalAlpha = 0.3;
      dt2(cx - 58, my - 1, 116, 3, "#4a2810");
      x.globalAlpha = 1;
      ob("mach", cx, my);
      ob("bowl", cx, by0);
      if (cn(0) || cn(3)) ob(cn(0) ? (cn(3) ? "soup" : "water") : "powder", cx, by0);
      if (cn(1)) ob(cn(1) > 1 ? "nd2" : "nd1", cx, by0);
      for (let k = 0; k < cn(2); k++) ob("egg", cx - 13 + k * 25, by0 - 34 + k * 4);
      if (cn(0)) {
        for (let k = 0; k < 6; k++) {
          const q = (T * 1.4 + k * 0.37) % 1;
          if (q < 0.5)
            dt2(cx - 34 + ((k * 29) % 66), by0 - 42 + ((k * 5) % 9), 2, 2, cn(3) ? "#ffb27a" : "#e8f8ff");
        }
        for (let k = 0; k < 3; k++) {
          const q = (T * 0.45 + k / 3) % 1;
          x.globalAlpha = 0.85 * (1 - q);
          ob("st" + (Math.floor(T * 4 + k) % 2), cx - 22 + k * 22, by0 - 46 - q * 22);
        }
        x.globalAlpha = 1;
      }
      for (const o of drops) {
        const q = Math.min(1, o.t);
        ic(o.k, cx * DOT, (by0 - 72 + q * q * 36) * DOT);
      }
      cocoAt(44, H - 84, CAT2, 1, 1, 0, mood ? mood.p : -1, 1);
      /* 바늘 막대 : 13,346부터 189x17도트 */
      const bx = 22,
        bw = W - 44,
        by = H - 62,
        zx = (v) => Math.round((bx + bw * v) / DOT),
        z0 = zx(this.z),
        z1 = zx(this.z + tw),
        m0 = zx(this.z + tw * 0.32),
        m1 = zx(this.z + tw * 0.68);
      dbox(12, 346, 191, 17, "#fff6e0", "#14152f");
      dt2(14, 360, 187, 2, "#e0cfa8");
      dt2(z0, 347, z1 - z0, 15, "#a6e05a");
      dt2(z0, 347, z1 - z0, 1, "#d0f58a");
      dt2(z0, 360, z1 - z0, 2, "#82bd3c");
      dt2(m0, 347, m1 - m0, 15, "#4fa83c");
      dt2(m0, 347, m1 - m0, 1, "#86d46a");
      dt2(m0, 360, m1 - m0, 2, "#3a8430");
      txt("여기!", bx + bw * (this.z + tw / 2), by - 10, 18, "#fff", { st: INK });
      const p = zx(this.pos());
      dbox(p - 3, 342, 7, 25, "#e2322e", "#14152f", 2);
      dt2(p - 2, 350, 1, 14, "#ff7a68");
      dt2(p + 2, 350, 1, 14, "#a5201f");
      dbox(p - 6, 335, 13, 13, "#e2322e", "#14152f", 4);
      dt2(p - 3, 337, 3, 2, "#ffb0a0");
      dt2(p - 3, 345, 7, 1, "#a5201f");
      /* 남은 시간 막대 */
      const tw2 = Math.round(187 * clamp(wait / 8, 0, 1)),
        lo = wait < 2;
      dbox(12, 369, 191, 8, "#2b2350", "#14152f", 2);
      if (tw2 > 0) {
        dt2(14, 370, tw2, 6, lo ? "#ff5c5c" : YEL);
        dt2(14, 370, tw2, 1, lo ? "#ffb0a0" : "#fff6b8");
        dt2(14, 374, tw2, 2, lo ? "#c93540" : "#e8b93a");
      }
    },
    top() {
      hearts(life);
    },
  });
}
