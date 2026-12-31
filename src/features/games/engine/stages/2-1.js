Object.assign(IM, {
  mkDay: img("@media/mkDay.webp@"),
  mkEve: img("@media/mkEve.webp@"),
  mkFood: img("@media/mkFood.webp@"),
  mkNight: img("@media/mkNight.webp@"),
});
/* 8. 시장 카드 뒤집기 */
{
  let last = null;
  let cards, sel, wait, ch, combo, peek, boards, big, tod;
  const WD = [
    ["시루떡", "Layered rice cake", "si-ru-tteok"],
    ["가래떡", "Rice cake bar", "ga-rae-tteok"],
    ["꿀떡", "Honey rice cake", "kkul-tteok"],
    ["어묵", "Fish cake", "eo-muk"],
    ["김밥", "Gimbap", "gim-bap"],
    ["약과", "Honey cookie", "yak-gwa"],
    ["강정", "Rice puff", "gang-jeong"],
    ["고등어", "Mackerel", "go-deung-eo"],
    ["군밤", "Roasted chestnut", "gun-bam"],
    ["군고구마", "Roasted sweet potato", "gun-go-gu-ma"],
    ["고추", "Chili", "go-chu"],
    ["김", "Seaweed", "gim"],
    ["붕어빵", "Fish bread", "bung-eo-ppang"],
    ["참기름", "Sesame oil", "cham-gi-reum"],
    ["마늘", "Garlic", "ma-neul"],
  ];
  /* 음식 그림 : mk_food.png 안의 차례. 윗줄 44x40(카드 20장까지), 아랫줄(42부터) 32x30(30장), 맨 오른쪽 태극 23x23 */
  const FD = [
    "시루떡",
    "가래떡",
    "꿀떡",
    "어묵",
    "김밥",
    "약과",
    "강정",
    "고등어",
    "군밤",
    "군고구마",
    "고추",
    "김",
    "참기름",
    "마늘",
    "붕어빵",
  ];
  /* 카드가 돌 때는 세로줄을 골라내서 좁힘(도트 크기 그대로). a,b 왼쪽 위(도트), s 0~1 폭 */
  const flip = (u, v, w, h, a, b, s) => {
    const im = IM.mkFood;
    if (im.naturalWidth)
      snap((z) => {
        const k = z * DOT,
          c = bigOf(im, z),
          R = Math.round,
          n = Math.max(1, R(w * s)),
          t = R(v * k),
          H = R((v + h) * k) - t,
          X = R((a + ((w - n) >> 1)) * k),
          Y = R(b * k);
        if (n === w) x.drawImage(c, R(u * k), t, R((u + w) * k) - R(u * k), H, X, Y, R(w * k), H);
        else
          for (let i = 0; i < n; i++) {
            const q = u + Math.floor(((i + 0.5) / n) * w),
              l = R(q * k);
            x.drawImage(c, l, t, R((q + 1) * k) - l, H, X + R(i * k), Y, R((i + 1) * k) - R(i * k), H);
          }
      });
  };
  const CK = [
      ".#########.",
      "#GGGGGGGGG#",
      "#GGGGGGGWG#",
      "#GGGGGGWWG#",
      "#GWGGGWWGG#",
      "#GWWGWWGGG#",
      "#GGWWWGGGG#",
      "#GGGWGGGGG#",
      "#GGGGGGGGG#",
      ".#########.",
    ],
    CP = { "#": "#14152f", G: "#4fae4a", W: "#ffffff" };
  const card = (c, a, b, w, h, n, no) => {
    const s = Math.abs(Math.cos(Math.PI * c.f)),
      q = Math.max(3, Math.round(w * s)),
      X = a + ((w - q) >> 1),
      r = (v) => Math.max(1, Math.min(v, q >> 2));
    dfill(X + 1, b + 2, q, h, "rgb(12 8 32/.4)", r(4));
    dfill(X, b, q, h, "#14152f", r(4));
    if (c.f > 0.5) {
      const big = n <= 20,
        fw = big ? 44 : 32,
        fh = big ? 40 : 30,
        lb = h < 50 ? 10 : 11,
        cx = a + w / 2;
      if (q > 6) {
        dfill(X + 1, b + 1, q - 2, h - 2, c.ok ? "#6cc24a" : no ? "#e8484c" : "#ffb52e", r(3));
        dfill(X + 3, b + 3, q - 6, h - 6, c.ok ? "#e2f3cf" : "#fffaf0", r(2));
        dfill(X + 3, b + h - 3 - lb, q - 6, lb, c.ok ? "#cbe6b0" : "#ffecc2", 1);
      }
      flip(
        FD.indexOf(c.t) * 44,
        big ? 0 : 42,
        fw,
        fh,
        a + ((w - fw) >> 1),
        b + 3 + Math.max(-2, (h - 6 - lb - fh) >> 1),
        s,
      );
      if (s > 0.9) {
        txt(c.t, cx * DOT, (b + h - 3 - lb / 2) * DOT + 4.6, n > 20 ? 12 : 13, c.ok ? "#3d6b2a" : "#5a4632", {
          max: (w - 8) * DOT,
          sans: 1,
          w: 900,
        });
        if (c.ok) dmap(CK, a + w - 10, b - 1, CP);
      }
    } else {
      if (q > 6) {
        dfill(X + 1, b + 1, q - 2, h - 2, "#fff0d0", r(3));
        dfill(X + 2, b + 2, q - 4, h - 4, "#b12c46", r(3));
      }
      if (q > 14) {
        dfill(X + 4, b + 4, q - 8, h - 8, "#d65a6c", r(3));
        dfill(X + 5, b + 5, q - 10, h - 10, "#b12c46", r(2));
      }
      flip(660, 0, 23, 23, a + ((w - 23) >> 1), b + ((h - 23) >> 1), s);
    }
  };
  /* 카드 수에 따라 3x4 → 4x5(20장) → 5x6(30장) */
  const columns = (n) => n > 20 ? 5 : n > 12 ? 4 : 3;
  const box = (i, n) => {
    const V = Math.floor(VH / DOT),
      c = columns(n),
      r = n > 20 ? 6 : n > 12 ? 5 : 4,
      g = c > 3 ? 4 : 6,
      w = c > 3 ? Math.floor((199 - (c - 1) * g) / c) : 60,
      h = Math.min(62, Math.floor((V - 96) / r) - g),
      sx = (215 - c * w - (c - 1) * g) >> 1,
      sy = 61 + ((V - 90 - r * h - (r - 1) * g) >> 1);
    return [sx + (i % c) * (w + g), sy + Math.floor(i / c) * (h + g), w, h];
  }; /* 도트 단위 */
  const LIFE = 5;
  const slot = (j, n) => j + (n === 6 ? 3 : n === 8 ? (j > 5 ? 1 : 0) : 0);
  /* 안내에서 밝힐 카드들을 감싸는 네모 */
  const coCards = (a) => {
    const r = a.map((j) => box(slot(j, cards.length), cards.length).map((v) => v * DOT)),
      l = Math.min(...r.map((v) => v[0])) - 4,
      t = Math.min(...r.map((v) => v[1])) - 4;
    return [
      {
        x: l,
        y: t,
        w: Math.max(...r.map((v) => v[0] + v[2])) + 4 - l,
        h: Math.max(...r.map((v) => v[1] + v[3])) + 4 - t,
      },
    ];
  };
  games.push({
    instructions: {
      g: "같은 시장 음식 카드 두 장을 찾아요",
      m: "카드를 콕 눌러 뒤집어요",
      pc: "방향키로 고르고 Enter로 뒤집어요",
      w: "처음에 보여줄 때 잘 외워요. 틀리면 하트가 줄어요",
      f: "tap",
    },
    id: "mg.market",
    dot: 1,
    title: "시장 카드 뒤집기",
    bg: "#86294f",
    goal: 2500,
    unit: "점",
    hint: "처음에 보여줄 때 외우고, 같은 그림 두 장을 찾아요",
    noFast: true,
    how: "맞히면 시장 음식 이름을 알려줘요",
    pad: [],
    keyboard: [["← ↑ ↓ →", "선택"], ["Enter", "뒤집기"]],
    coach: {
      steps: [
        {
          t: "카드가 보일 때 자리를 외워요",
          s: "잠깐 보여주고 다시 뒤집혀요",
          holes: () => coCards(cards.map((_, j) => j)),
        },
        {
          t: "같은 그림 두 장을 눌러요",
          s: "밝은 카드를 차례로 눌러 봐요",
          pc: "Enter로 밝은 카드를 차례로 뒤집어요",
          enter() {
            peek = 0;
            cards.forEach((c) => (c.up = false));
          },
          /* 다시 볼 때는 답이 드러나지 않게 카드 전체를 밝힌다 */
          holes: (review) =>
            review
              ? coCards(cards.map((_, j) => j))
              : cards.flatMap((c, j) =>
                  c.i === cards[0].i ? [{ ...coCards([j])[0], k: c.up || c.ok ? undefined : j }] : [],
                ),
          act(j) {
            const r = coCards([j])[0];
            games[0].down(r.x + r.w / 2, r.y + r.h / 2);
            return cards[j].ok || "more";
          },
        },
        coGoal("하트를 지키며 점수를 모으면 별을 받아요", "짝이 틀리면 하트가 줄어요", LIFE),
      ],
      move(dt) {
        for (const c of cards) c.f += ((c.up || c.ok ? 1 : 0) - c.f) * Math.min(1, dt * 14);
      },
    },
    init() {
      last = null;
      ch = LIFE;
      combo = 0;
      boards = 0;
      big = 0;
      tod = 0;
      this.deal();
    },
    deal() {
      const z = S >= 10000 ? 15 : S >= 5000 ? 10 : [3, 4, 6][Math.min(2, boards)];
      if (z > 6 && z !== big) {
        big = z;
        pop("카드 " + z * 2 + "장!", W / 2, VH * 0.42, YEL, TALL);
      }
      const w = shuffle(WD).slice(0, z);
      cards = shuffle(w.flatMap((p, i) => [0, 1].map(() => ({ i, t: p[0], en: p[1], r: p[2] })))).map(
        (c) => ({ ...c, f: 0, up: true, ok: false }),
      );
      this.selected = null;
      sel = [];
      wait = 0;
      peek =
        z === 15
          ? 10
          : z === 10
            ? 8
            : Math.max(5, [6, 7, 8.5][Math.min(2, boards)] - Math.max(0, boards - 2) * 0.5);
      this.pk0 = peek;
    },
    keyInput(direction) {
      const n = cards.length;
      const cols = columns(n);
      // 짝이 맞은 칸도 통과할 수 있어야 떨어진 두 카드 사이를 오갈 수 있다.
      const items = cards.map((_, id) => {
        const pos = slot(id, n);
        return { id, col: pos % cols, row: Math.floor(pos / cols) };
      });
      if (direction || this.selected == null) {
        this.selected = gridTarget(items, this.selected, direction ?? directions.ArrowRight);
        return;
      }
      this.flipCard(this.selected);
    },
    down(a, b) {
      this.selected = null;
      if (peek > 0 || wait > 0) return;
      a /= DOT;
      b /= DOT;
      const n = cards.length,
        i = cards.findIndex((c, j) => {
          const [u, v, w, h] = box(slot(j, n), n);
          return a > u && a < u + w && b > v && b < v + h;
        });
      if (i >= 0) this.flipCard(i);
    },
    flipCard(i) {
      const n = cards.length;
      if (peek > 0 || wait > 0 || cards[i].ok || sel.includes(i)) return;
      cards[i].up = true;
      sel.push(i);
      feat();
      beep(500, 650, 0.06);
      if (sel.length === 2) {
        const [p, q] = sel.map((j) => cards[j]);
        if (p.i === q.i) {
          p.ok = q.ok = true;
          sel = [];
          combo++;
          add(80 + Math.min(5, combo) * 20);
          good();
          const r = box(slot(i, n), n).map((v) => v * DOT);
          burst(r[0] + r[2] / 2, r[1] + r[3] / 2, PARTY, 14);
          pop(p.t + "!", r[0] + r[2] / 2, r[1] + 20, YEL, MID);
          last = { ...p };
          if (cards.every((c) => c.ok)) {
            boards++;
            const u = Math.min(2, LIFE - ch);
            ch += u;
            add(150);
            pop("다 맞췄다!", W / 2, VH / 2, YEL, TALL);
            if (u) pop("하트 +" + u, W / 2, VH / 2 + 40, "#fff", MID);
            wait = 1;
            this.nx = true;
          }
        } else {
          combo = 0;
          ch--;
          shake = 0.6;
          wait = 1.1;
          bad();
        }
      }
    },
    nx: false,
    step(dt) {
      tod += clamp((boards > 5 ? 2 : boards > 2 ? 1 : 0) - tod, -dt * 0.6, dt * 0.6);
      if (peek > 0 && (peek -= dt) <= 0) cards.forEach((c) => (c.up = false));
      if (wait > 0 && (wait -= dt) <= 0) {
        if (this.nx) {
          this.nx = false;
          this.deal();
        } else {
          sel.forEach((j) => (cards[j].up = false));
          sel = [];
          if (ch <= 0) return end();
        }
      }
      for (const c of cards) c.f += ((c.up || c.ok ? 1 : 0) - c.f) * Math.min(1, dt * 14);
    },
    draw() {
      const bg = (im, al) => {
        if (al > 0) {
          x.globalAlpha = al;
          sheetAt(im, [0, 215, 466], W / 2, VH);
          x.globalAlpha = 1;
        }
      };
      if (tod < 1) bg(IM.mkDay, 1);
      if (tod < 2) bg(IM.mkEve, Math.min(1, tod));
      bg(IM.mkNight, tod - 1);
      const n = cards.length,
        no = wait > 0 && sel.length === 2;
      cards.forEach((c, i) => card(c, ...box(slot(i, n), n), n, no && sel.includes(i)));
      if (this.selected != null && document.activeElement === cv) {
        const [a, b, w, h] = box(slot(this.selected, n), n);
        focusBox(a * DOT, b * DOT, w * DOT, h * DOT);
      }
    },
    top() {
      if (cards.length < 13) sitPopo(50, VH - 44);
      else if (peek > 0 || !last) sitPopo(40, VH + 20);
      hearts(ch, LIFE);
      const b = Math.floor(VH / DOT) - 26;
      if (peek > 0) {
        /* 외우는 시간 막대 : 위에서 점점 줄어듦 */ const k0 = this.pk0 || 1;
        gbar(peek / k0, "time", 2 / k0);
        dbox(65, b, 85, 21, PAPER, EDGE);
        dt2(67, b + 18, 81, 2, SHADE);
        txt("외워요! " + Math.ceil(peek), W / 2, (b + 10.5) * DOT + 5, 18, TEXT, { max: 75 * DOT });
      } else if (last) {
        dbox(12, b, 191, 21, PAPER, EDGE);
        dt2(14, b + 18, 187, 2, SHADE);
        const t = last.t + " [" + last.r + "] = " + (CJK ? tr(last.t) : last.en);
        txt(t, W / 2, (b + 10.5) * DOT + 5, CJK ? 16 : Math.min(17, 535 / t.length), TEXT, { max: 181 * DOT, sans: 1, w: 900 });
      }
    },
  });
}
