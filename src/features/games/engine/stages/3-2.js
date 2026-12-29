Object.assign(IM, {
  lbDay: img("@media/lbDay.webp@"),
  lbEve: img("@media/lbEve.webp@"),
  lbNight: img("@media/lbNight.webp@"),
  lbObj: img("@media/lbObj.webp@"),
});
/* 2. 돌탑 */
{
  let st, mv, camY, cut, per, tod;
  /* 별마당 배경 : bk_*.png 한 장에 네 칸(0 아래층과 책상, 215 위층 높이 LP, 430 하늘, 645 건물과 나무). 책상 윗면은 그림의 437줄. 책 한 권 = 18도트 */
  const BH = 18 * DOT,
    LP = 383,
    LO = () => Math.floor(VH / DOT) - 466 - (VH > H + 40 ? 22 : 0),
    BB = () => (437 + LO()) * DOT;
  /* 폰은 톡! 버튼에 안 가리게 22줄 올리고 책상 앞판을 이어 그림 */
  const lay = (im, u, h, b, al = 1, v = 0) => {
    if (im.naturalWidth && al > 0)
      snap((z) => {
        const k = z * DOT,
          R = Math.round,
          t = R(b * k),
          e = R((b + h) * k);
        if (e < -300 || t > cv.height) return; /* 화면 위쪽 빈자리에도 보인다 */
        x.globalAlpha = al;
        x.imageSmoothingEnabled = false;
        x.drawImage(im, u, v, 215, h, 0, t, cv.width, e - t);
        x.globalAlpha = 1;
      });
  };
  /* 책 10가지 : c 표지, h 밝은 줄, l 어두운 줄, g 띠, t 제목(bk_obj.png 차례), p 종이 쪽이 보이는 책, b 흰 이름표 */
  const BT = [
    [0, 51],
    [52, 76],
    [129, 52],
    [182, 63],
    [246, 35],
    [282, 51],
    [334, 51],
    [386, 23],
  ];
  const BK = [
    { c: "#b8434a", h: "#e0706c", l: "#832c3c", g: "#f2c15a", t: 0 },
    { c: "#3f7fb8", h: "#74b0dc", l: "#2a5688", p: 1 },
    { c: "#e0a03c", h: "#f8cd74", l: "#b0702a", g: "#8a4420", t: 1 },
    { c: "#2f7f86", h: "#5cb2ae", l: "#1f5664", g: "#f2c15a", t: 2 },
    { c: "#8a4468", h: "#b8709a", l: "#5f2c4c", p: 1 },
    { c: "#5e8f3e", h: "#94c062", l: "#3f6a32", g: "#f6ead0", t: 3 },
    { c: "#34508e", h: "#6484c4", l: "#223464", t: 4, b: 1 },
    { c: "#c8683a", h: "#ee9a60", l: "#964628", g: "#ffe9b0", t: 5 },
    { c: "#e8dcc0", h: "#fff8e4", l: "#bfa98a", g: "#b8434a", t: 6 },
    { c: "#4a3a7a", h: "#7a68b4", l: "#322756", g: "#ffe05c", t: 7 },
  ];
  /* 눕힌 책 하나. a 왼쪽, b 위, w 폭(도트). 높이 19(아래 책과 테두리 한 줄이 겹침) */
  const book = (a, b, w, k) => {
    const q = BK[k % BK.length],
      O = "#14152f",
      r = (i, j, m, n, c) => {
        if (m > 0) dt2(a + i, b + j, m, n, c);
      };
    if (w < 4) {
      r(0, 0, Math.max(1, w), 19, q.l);
      return;
    }
    if (q.p) {
      /* 종이 쪽 : 위아래 표지, 왼쪽 책등, 오른쪽으로 종이가 살짝 들어감 */
      r(0, 1, 1, 17, O);
      r(1, 0, w - 2, 19, O);
      r(w - 1, 1, 1, 4, O);
      r(w - 1, 14, 1, 4, O);
      r(1, 1, w - 2, 3, q.c);
      r(2, 1, w - 4, 1, q.h);
      r(1, 15, w - 2, 3, q.c);
      r(1, 17, w - 2, 1, q.l);
      const e = w - 8;
      if (e > 0) {
        r(6, 5, e, 9, "#f6ead0");
        r(6, 5, e, 1, "#cdb894");
        r(6, 8, e, 1, "#e0cfae");
        r(6, 11, e, 1, "#e0cfae");
        r(6, 13, e, 1, "#fffaf0");
        r(w - 3, 5, 1, 9, "#d8c4a0");
      }
      r(1, 4, 5, 11, q.c);
      r(1, 2, 1, 15, q.h);
      r(5, 4, 1, 11, q.l);
      r(6, 4, w - 7, 1, O);
      r(6, 14, w - 7, 1, O);
      r(w - 1, 5, 1, 9, "rgb(0 0 0/0)");
      if (w > 34) {
        r(w - 17, 4, 5, 12, O);
        r(w - 16, 4, 3, 11, "#e8484c");
        r(w - 16, 4, 1, 11, "#ff8a84");
        r(w - 15, 14, 1, 1, O);
      }
      return;
    }
    r(0, 1, w, 17, O);
    r(1, 0, w - 2, 19, O);
    r(1, 1, w - 2, 17, q.c);
    r(2, 1, w - 4, 1, q.h);
    r(1, 2, 1, 14, q.h);
    r(1, 15, w - 2, 3, q.l);
    r(w - 2, 2, 1, 14, q.l);
    const T = BT[q.t],
      rm = w - T[1];
    if (w > 18) {
      const g = q.g || "#f6ead0";
      for (const i of [5, w - 8]) {
        r(i, 1, 3, 17, g);
        r(i, 15, 3, 3, "rgb(20 21 47/.28)");
        r(i - 1, 1, 1, 17, q.l);
        r(i + 3, 1, 1, 17, q.l);
      }
    }
    if (rm >= 26) {
      const l = rm >> 1;
      if (q.b) {
        r(l - 5, 2, T[1] + 10, 14, q.l);
        r(l - 4, 2, T[1] + 8, 13, "#f6ead0");
        r(l - 4, 14, T[1] + 8, 1, "#d8c4a0");
      }
      title(q.t, a + l, b + 2);
    } else if (w > 30) for (let i = 0; i < 3; i++) r((w >> 1) - 5 + i * 4, 7, 2, 4, q.g || "#f6ead0");
  };
  const title = (t, a, b) => {
    const im = IM.lbObj;
    if (im.naturalWidth)
      snap((z) => {
        const k = z * DOT,
          R = Math.round,
          [u, w] = BT[t];
        x.imageSmoothingEnabled = false;
        x.drawImage(
          im,
          u,
          0,
          w,
          13,
          R(a * k),
          R(b * k),
          R((a + w) * k) - R(a * k),
          R((b + 13) * k) - R(b * k),
        );
      });
  };
  const ty = (i) => [0, 7, 4, 8, 5, 1, 2, 9, 6, 3][i % 10];
  games.push({
    instructions: {
      g: "움직이는 책을 아래 책 위에 쌓아요",
      m: "책이 딱 맞을 때 화면을 톡 눌러요",
      pc: "책이 딱 맞을 때 Space",
      w: "삐져나온 부분은 잘려요. 딱 맞추면 다시 커져요",
    },
    id: "mg.book",
    dot: 1,
    title: "별마당 책 쌓기",
    bg: "#7a4a2a",
    goal: 15,
    unit: "권",
    hint: "책이 딱 맞을 때 톡!",
    pad: [{ t: "톡!" }],
    coach: {
      steps: [
        {
          t: "책이 딱 맞을 때 톡 눌러요",
          s: "움직이는 책이 아래 책 위에 오면 눌러 봐요",
          pc: "아래 책 위에 오면 밝은 곳이나 Space를 눌러 봐요",
          miss: "아까워요! 아래 책과 겹칠 때 다시 눌러 봐요",
          holes: () => coTap({ x: 6, y: games[0].y(2) - 40, w: W - 12, h: BH * 3 + 50 }),
          act() {
            if (!mv || Math.abs(mv.x - st[st.length - 1].x) > 45) return false;
            games[0].press();
          },
        },
        coGoal("높이 쌓을수록 별을 많이 받아요", "삐져나온 부분은 잘리고, 완전히 빗나가면 끝나요. 딱 맞추면 다시 커져요"),
      ],
      move(dt) {
        for (const c of cut) {
          c.v += 1200 * dt;
          c.y += c.v * dt;
        }
        if (!mv) return;
        mv.x += mv.d * mv.v * dt;
        if (mv.x < -mv.w * 0.6) mv.d = 1;
        if (mv.x > W - mv.w * 0.4) mv.d = -1;
      },
    },
    init() {
      st = [{ x: W / 2 - 85, w: 170 }];
      camY = 0;
      tod = 0;
      cut = [];
      per = 0;
      this.next();
    },
    top() {
      txt("빗나가면 끝!", 12, 63, 14, "#fff", { sans: 1, w: 900, al: "left", st: INK });
    },
    next() {
      const t = st[st.length - 1];
      mv = {
        w: t.w,
        x: st.length % 2 ? -t.w : W,
        d: st.length % 2 ? 1 : -1,
        v: 130 + Math.min(190, st.length * 6),
      };
    },
    press() {
      if (!mv) return;
      const t = st[st.length - 1],
        l = Math.max(t.x, mv.x),
        r = Math.min(t.x + t.w, mv.x + mv.w),
        y = this.y(st.length);
      if (r - l < 6) {
        cut.push({ x: mv.x, w: mv.w, y, v: 0, k: ty(st.length) });
        mv = null;
        this.dead = 0.6;
        bad();
        return;
      }
      if (Math.abs(mv.x - t.x) < 6) {
        per++;
        const w = Math.min(170, t.w + (per > 1 ? 8 : 0));
        st.push({ x: t.x - (w - t.w) / 2, w });
        pop(per > 1 ? "PERFECT! x" + per : "PERFECT!", W / 2, y - 20, YEL, MID);
        [1, 1.26, 1.5, 2].forEach((k, i) =>
          setTimeout(
            () =>
              beep(
                523 * k * (1 + Math.min(8, per) * 0.06),
                523 * k * (1 + Math.min(8, per) * 0.06),
                0.22,
                "triangle",
                0.1,
              ),
            i * 55,
          ),
        );
        burst(W / 2, y, [YEL, "#fff", "#8bf0e0"], 26);
      } else {
        per = 0;
        if (mv.x < l) cut.push({ x: mv.x, w: l - mv.x, y, v: 0, k: ty(st.length) });
        if (mv.x + mv.w > r) cut.push({ x: r, w: mv.x + mv.w - r, y, v: 0, k: ty(st.length) });
        const gr = (r - l) / t.w > 0.82;
        st.push({ x: l, w: r - l });
        if (gr) {
          pop("GREAT!", W / 2, y - 20, "#fff", MID);
          beep(620, 820, 0.16, "triangle", 0.1);
        } else beep(260, 160, 0.1);
      }
      add(1);
      feat();
      this.next();
    },
    dead: 0,
    y(i) {
      return BB() - (i + 1) * BH + camY;
    },
    step(dt) {
      camY += (Math.max(0, VH * 0.5 - BB() + (st.length + 1) * BH) - camY) * dt * 5;
      tod += clamp((st.length > 30 ? 2 : st.length > 15 ? 1 : 0) - tod, -dt * 0.5, dt * 0.5);
      for (const c of cut) {
        c.v += 1200 * dt;
        c.y += c.v * dt;
      }
      cut = cut.filter((c) => c.y < VH + 60);
      if (!mv) {
        this.dead -= dt;
        if (this.dead <= 0) end();
        return;
      }
      mv.x += mv.d * mv.v * dt;
      if (mv.x < -mv.w * 0.6) {
        mv.d = 1;
      }
      if (mv.x > W - mv.w * 0.4) {
        mv.d = -1;
      }
    },
    draw() {
      const c = Math.round(camY / DOT),
        o = LO(),
        D = IM.lbDay,
        E = IM.lbEve,
        N = IM.lbNight,
        e = Math.min(1, tod),
        n = tod - 1,
        all = (u, h, b, v) => {
          if (e < 1) lay(D, u, h, b, 1, v);
          if (n < 1) lay(E, u, h, b, e, v);
          lay(N, u, h, b, n, v);
        };
      all(430, 466, 0);
      const f = Math.round(c * 0.6);
      if (f < 280) all(645, 466, o + f);
      if (c < 466) all(0, 466, o + c);
      if (o + c + 466 < VH / DOT) all(0, 23, o + c + 466, 443);
      for (let j = 1; ; j++) {
        const b = 40 - j * LP + o + c;
        if (b + LP < 0) break;
        if (b < 470 + o) all(215, LP, b);
      }
      const by = (i) => Math.round(437 + o - (i + 1) * 18 + c),
        q = (v) => Math.round(v / DOT);
      if (c < 120) cocoAt(44, BB() + c * DOT + 4, CAT2, 1, 1, 0, -1, 1);
      const B = (s, b, k) => {
        const l = q(s.x);
        book(l, b, q(s.x + s.w) - l, k);
      };
      st.forEach((s, i) => {
        const y = by(i);
        if (y < o + 470) B(s, y, ty(i));
      });
      if (mv) B(mv, by(st.length), ty(st.length));
      for (const s of cut) B(s, q(s.y), s.k);
    },
  });
}
