Object.assign(IM, {
  ppObj: img("@media/ppObj.webp@"),
  ppPost: img("@media/ppPost.webp@"),
  ppSky: img("@media/ppSky.webp@"),
  ppSt: img("@media/ppSt.webp@"),
});
/* 성수 : 팝업 줄 서기 */
{
  let ppl, nx, life, prog, lv, blocked, cam; // cam = 골목을 얼마나 지나왔나(도트)
  const LY = () => Math.round(VH * 0.64),
    WY = () => LY() + 64,
    ME = 110;
  /* 배경은 피그마 '라이프집 앞 골목 가로 낮'(480도트, 끝과 끝이 이어짐). 입장할 때마다 160도트 옆 가게로. 그림의 249줄이 줄 서는 높이(LY) */
  const PO = {
    a0: [0, 26, 52],
    a1: [27, 26, 52],
    b0: [54, 26, 52],
    b1: [81, 26, 52],
    c0: [108, 26, 52],
    c1: [135, 26, 52],
    d0: [162, 26, 52],
    d1: [189, 26, 52],
    e0: [216, 26, 52],
    e1: [243, 26, 52],
    f0: [270, 26, 52],
    f1: [297, 26, 52],
    sun0: [324, 26, 52],
    sun1: [351, 26, 52],
    friend0: [378, 26, 52],
    friend1: [405, 26, 52],
    friend2: [432, 26, 52],
    back0: [459, 26, 52],
    back1: [486, 26, 52],
    staff0: [513, 26, 52],
    staff1: [540, 26, 52],
    bag0: [567, 26, 38],
    bag1: [594, 26, 38],
    gate0: [621, 56, 92],
    gate1: [678, 56, 92],
    gate2: [735, 56, 92],
    gate3: [792, 56, 92],
  };
  const ob = (k, a, b, fl) => sheetAt(IM.ppObj, PO[k], a, b, fl),
    camTo = () => 120 + lv * 160,
    going = () => camTo() - cam > 1;
  const VK = {
    sun: { n: "슬쩍…", v: 1 },
    friend: { n: "친구 왔어요~", v: 1.7 },
    bag: { n: "쓱…", v: 0.75 },
    back: { n: "슬금슬금", v: 1.1 },
    rev: { n: "거꾸로 쌩~", v: 1.5 },
    mask: { n: "저 원래 여기…", v: 0.9 },
    box: { n: "(박스입니다)", v: 1 },
  };
  /* 웃긴 빌런 그림 그림/팝업_원본층/villain.js : 거꾸로 자전거(빠름), 변장(두 번 눌러야 함), 박스(멈추면 그냥 박스라 못 누름) */
  const VL = img("@media/4-3-1.webp@"),
    VB = {
      rev0: [0, 56, 62],
      rev1: [57, 56, 62],
      mask0: [114, 26, 52],
      mask1: [141, 26, 52],
      box0: [168, 26, 52],
      box1: [195, 26, 52],
      box2: [222, 26, 52],
    },
    vob = (k, a, b, fl) => sheetAt(VL, VB[k], a, b, fl);
  // 직원과 다른 행인의 그리기 순서에 관계없이 대사가 읽히도록 마지막에 표시한다.
  function staffSpeech() {
    const message = "줄 확인할게요~";
    const staff = ppl.filter(p => p.kd === "staff" && (p.up || p.demo));
    if (!staff.length) return;
    setF(14);
    const w = Math.min(W - 16, Math.ceil(x.measureText(tr(message)).width) + 26);
    const placed = [];
    for (const p of staff.sort((a, b) => a.y - b.y)) {
      const cx = clamp(Math.round(p.x), w / 2 + 8, W - w / 2 - 8);
      let bottom = Math.round(p.y - 98);
      // 새치기 경고가 겹치면 그 위에 놓는다.
      for (const q of ppl) {
        if (q.turn && !q.hid && Math.abs(q.x - cx) < w / 2 + 44)
          bottom = Math.min(bottom, Math.round(q.y - (q.kd === "rev" ? 136 : 126)));
      }
      for (const prev of placed)
        if (Math.abs(prev.cx - cx) < w + 4) bottom = Math.min(bottom, prev.bottom - 46);
      if (bottom < 124) continue;
      placed.push({ cx, bottom });
      const tip = clamp(Math.round(p.x), cx - w / 2 + 12, cx + w / 2 - 12);
      const left = Math.round(cx - w / 2);
      // 도트 모서리와 말풍선 꼬리. 인물 터치 영역은 그대로 둔다.
      const shape = (inset, color) => {
        x.fillStyle = color;
        x.fillRect(left + inset, bottom - 26, w - 2 * inset, 20);
        x.fillRect(left + 3 + inset, bottom - 29, w - 6 - 2 * inset, 26);
        x.fillRect(left + 6, bottom - 32 + inset, w - 12, 32 - 2 * inset);
        for (let j = 0; j < 3; j++)
          x.fillRect(tip - 9 + 3 * j + inset, bottom + 3 * j - inset, 18 - 6 * j - 2 * inset, 3);
      };
      shape(0, EDGE);
      shape(2, PAPER);
      txt(message, cx, bottom - 11, 14, "#155735", { max: w - 18 });
    }
  }
  games.push({
    instructions: {
      g: "팝업스토어 줄에 끼어드는 새치기를 막아요",
      m: "줄로 끼어드는 사람을 콕 눌러요",
      pc: "← →로 사람을 고르고 Enter로 막아요",
      w: "초록 옷 직원과 그냥 지나가는 사람은 누르면 안 돼요!",
      f: "tap",
    },
    id: "mg.queue",
    title: "팝업 줄 서기",
    bg: "#2f6b4f",
    goal: 1500,
    unit: "점",
    hint: "줄 쪽으로 슬쩍 오는 사람을 콕!",
    how: "줄로 끼어드는 빌런만 콕! 변장은 두 번, 박스는 움직일 때!",
    pad: [],
    keyboard: [["← →", "선택"], ["Enter", "막기"]],
    coach: {
      steps: [
        {
          t: "줄로 끼어드는 사람을 콕 눌러요",
          s: "밝은 곳에 있는 사람을 직접 눌러 봐요",
          pc: "Enter로 끼어드는 사람을 막아 봐요",
          enter() {
            ppl = [{ x: W * 0.55, y: LY() + 34, vx: 0, c: "a", cut: true, kd: "sun", turn: 1, st: 1, tx: 0 }];
          },
          holes: (review) =>
            review ? [{ x: 20, y: LY() - 70, w: W - 40, h: 150 }] : [{ x: W * 0.55 - 42, y: LY() - 58, w: 84, h: 104, k: 0 }],
          act() {
            games[0].down(ppl[0].x, ppl[0].y - 30);
          },
        },
        {
          t: "초록 옷 직원은 누르지 않아요",
          s: "그냥 지나가는 사람도 누르면 하트가 줄어요",
          enter() {
            ppl = [
              { x: W * 0.42, y: WY(), vx: 0, c: "b", cut: false, kd: "staff", demo: true, turn: 0, tx: 0 },
              { x: W * 0.68, y: WY(), vx: 0, c: "c", cut: false, kd: "", turn: 0, tx: 0 },
            ];
          },
          holes: () => [{ x: W * 0.42 - 78, y: WY() - 136, w: W * 0.26 + 124, h: 150 }],
        },
        coGoal("하트를 지키며 점수를 모으면 별을 받아요", "새치기를 놓쳐도 하트가 줄어요. 변장한 사람은 두 번 눌러요"),
      ],
      move(dt) {
        for (const p of ppl) p.x += p.vx * dt;
      },
    },
    init() {
      this.selected = null;
      ppl = [];
      nx = 1.2;
      life = 3;
      prog = 0;
      lv = 0;
      blocked = 0;
      cam = camTo();
    },
    keyInput(direction) {
      const people = ppl.filter((p) => !p.gone && p.x >= 0 && p.x <= W).sort((a, b) => a.x - b.x);
      const index = people.indexOf(this.selected);
      if (direction) {
        const dx = direction[0];
        if (!dx || !people.length) return;
        this.selected = people[index < 0 ? (dx > 0 ? 0 : people.length - 1) : (index + dx + people.length) % people.length];
      } else if (index >= 0) this.choose(this.selected);
    },
    down(a, b) {
      this.selected = null;
      /* 누른 자리 근처에 끼어드는 빌런이 있으면 그 사람이 먼저. 지나가는 사람은 정확히 눌렀을 때만 */ const near =
          ppl.filter((p) => !p.gone && Math.abs(p.x - a) < 36 && b > p.y - 96 && b < p.y + 20),
        o =
          near
            .filter((p) => p.cut && (p.turn || p.st))
            .sort((p, q) => Math.abs(p.x - a) - Math.abs(q.x - a))[0] ||
          near.filter((p) => p.cut).sort((p, q) => Math.abs(p.x - a) - Math.abs(q.x - a))[0] ||
          ppl
            .filter((p) => !p.gone && Math.abs(p.x - a) < 20 && b > p.y - 80 && b < p.y + 10)
            .sort((p, q) => q.y - p.y)[0];
      if (o) this.choose(o);
    },
    choose(o) {
      if (o.kd === "box" && o.hid) {
        pop("그냥 박스인가…?", o.x, o.y - 70, "#fff", SMALL);
        return;
      }
      if (o.kd === "mask" && !o.un) {
        o.un = 1;
        beep(500, 900, 0.1, "square", 0.06);
        pop("변장 들켰다! 한 번 더!", o.x, o.y - 90, YEL, SMALL);
        burst(o.x, o.y - 80, ["#6b5a48", "#2f2b3a"], 8);
        return;
      }
      if (o.cut) {
        o.gone = 1;
        o.vx = -180;
        o.turn = 0;
        o.y = WY();
        blocked++;
        feat();
        add(100 + lv * 10);
        good();
        pop(
          o.kd === "bag"
            ? "짐으로 자리 맡기 금지!"
            : o.kd === "friend"
              ? "친구도 뒤로 가세요!"
              : o.kd === "rev"
                ? "자전거는 앞으로 타세요!"
                : o.kd === "box"
                  ? "박스도 줄 서세요!"
                  : o.kd === "mask"
                    ? "변장해도 다 보여요!"
                    : "줄 서세요!",
          o.x,
          o.y - 90,
          YEL,
          SMALL,
        );
        burst(o.x, o.y - 40, PARTY, 10);
      } else {
        life--;
        bad();
        shake = 0.6;
        pop(o.kd === "staff" ? "직원이에요!" : "죄송해요…", o.x, o.y - 90, BAD, SMALL);
        if (life <= 0) end();
      }
    },
    step(dt) {
      cam += clamp((camTo() - cam) * 3, 0, 150) * dt;
      prog += dt * (0.06 + lv * 0.01);
      if (prog >= 1) {
        prog = 0;
        lv++;
        add(300);
        good();
        pop("입장! 다음 팝업으로", W / 2, VH * 0.3, YEL, MID);
        burst(W - 40, LY() - 60, PARTY, 40);
      }
      if ((nx -= dt) <= 0) {
        nx = Math.max(0.7, 1.6 - lv * 0.12) * rnd(0.8, 1.2);
        const l = Math.random() < 0.5,
          cut = Math.random() < 0.45,
          kd = cut
            ? pick(
                lv < 1
                  ? ["sun", "sun", "back"]
                  : lv < 2
                    ? ["sun", "back", "bag", "friend", "mask"]
                    : ["sun", "back", "bag", "friend", "rev", "mask", "box"],
              )
            : Math.random() < 0.25
              ? "staff"
              : "",
          sp = rnd(55, 80) * (kd === "friend" ? 1.6 : kd === "rev" ? 1.8 : 1);
        ppl.push({
          x: l ? -30 : W + 30,
          y: WY(),
          vx: (l ? 1 : -1) * sp,
          c: pick(["a", "b", "c", "d", "e", "f"]),
          cut,
          kd,
          turn: 0,
          tx: rnd(ME + 40, W - 110),
        });
      }
      for (const p of ppl) {
        if (p.kd === "box" && !p.gone) {
          p.bt = (p.bt || rnd(0, 0.5)) + dt;
          p.hid = p.bt % 1.6 > 0.75;
          if (p.hid) continue;
        }
        if ((p.cut || p.kd === "staff") && !p.gone && !p.st && (p.vx > 0 ? p.x >= p.tx : p.x <= p.tx)) {
          p.st = 1;
          if (p.kd === "staff") {
            p.up = 1;
            p.ov = p.vx;
            p.vx = 0;
          } else {
            p.turn = 1;
            p.vx = 0;
          }
        }
        if (p.up) {
          p.y -= dt * 40 * p.up;
          if (p.y <= LY() + 26 && p.up > 0) p.up = -1;
          if (p.up < 0 && p.y >= WY()) {
            p.y = WY();
            p.up = 0;
            p.vx = p.ov;
          }
        }
        if (p.turn) {
          p.y -= dt * (30 + lv * 4) * VK[p.kd].v;
          if (p.y <= LY()) {
            p.gone = 1;
            p.y = LY();
            life--;
            prog = Math.max(0, prog - 0.2);
            shake = 1;
            bad();
            pop("새치기 당했다!", p.x, p.y - 90, BAD, MID);
            p.vx = 60;
            p.turn = 0;
            if (life <= 0) return end();
          }
        }
        p.x += p.vx * dt;
      }
      ppl = ppl.filter((p) => p.x > -60 && p.x < W + 60);
    },
    draw() {
      const ly = LY(),
        b0 = ly - 249 * DOT,
        wk = going(),
        fr = Math.floor(T * 6) % 2;
      x.fillStyle = "#77adde";
      x.fillRect(0, 0, W, ly);
      x.fillStyle = "#514a58";
      x.fillRect(0, ly, W, VH);
      strip(IM.ppSky, cam * 0.3 + T * 1.5, b0);
      strip(IM.ppSt, cam, b0);
      const red = (a, b, w, h) => {
        x.fillStyle = "#d2483f";
        x.fillRect(Math.round(a / DOT) * DOT, Math.round(b / DOT) * DOT, w * DOT, h * DOT);
      };
      for (let a = 0; a < W - 92; a += 12 * DOT) red(a, ly + 18, 7, 2);
      txt("줄 서는 곳", 8, ly + 37, 12, "#b5323f", { st: "#f1f1e6", sans: 1, w: 900, al: "left" });
      ob("gate" + (lv % 4), W - 46, ly + 8);
      const n = 5,
        step = (W - 90 - ME - 10) / n;
      for (let i = 0; i < n; i++)
        ob(
          "abcde"[(i + lv) % 5] + (wk ? (fr + i) % 2 : 0),
          ME + 20 + i * step + step * prog * 0.9,
          ly + 3,
          1,
        );
      for (let i = 2; i >= 0; i--) ob("fdb"[i] + (wk ? (fr + i) % 2 : 0), ME - 40 - i * 34, ly + 3, 1);
      cocoAt(ME, ly + 6, CAT2, 1, 1, 0, wk ? 3 + fr : -1, 1);
      for (const p of ppl)
        if (p.kd === "friend" && p.st && !p.gone)
          txt("여기야~ 👋", p.x, ly - 96, 15, "#ff7a3c", { st: "#fff", sans: 1, w: 900 });
      for (const p of [...ppl].sort((a, b) => a.y - b.y)) {
        if (p.vx) p.f = p.vx > 0;
        const mv =
          p.vx || p.turn || p.up ? Math.floor((T + p.tx) * (p.gone || p.kd === "friend" ? 10 : 6)) % 2 : 0;
        if (p.kd === "bag") ob("bag" + mv, p.x, p.y + 3);
        else if (p.kd === "rev")
          vob("rev" + (p.turn || p.vx ? Math.floor(T * 10) % 2 : 0), p.x, p.y + 3, p.f);
        else if (p.kd === "box") vob(p.hid ? "box2" : "box" + mv, p.x, p.y + 3, p.f);
        else if (p.kd === "mask" && !p.un) vob("mask" + mv, p.x, p.y + 3, p.f);
        else if (p.kd === "mask") ob(p.c + mv, p.x, p.y + 3, p.f);
        else
          ob(
            (p.kd || p.c) + (p.kd === "friend" && p.turn && mv ? 2 : mv),
            p.x,
            p.y + 3,
            p.kd === "back" && !p.gone ? !p.f : p.f,
          );
        if (p.turn && !p.hid) {
          const h = p.kd === "bag" ? 64 : p.kd === "rev" ? 100 : 90;
          txt(VK[p.kd].n, p.x, p.y - h, 17, "#d8343f", { st: "#fff" });
          for (let q = 0; q < 4; q++) red(p.x - (q + 0.5) * DOT, p.y - h - 27 + q * DOT, q * 2 + 1, 1);
        }
      }
      if (IM.ppPost.naturalWidth)
        for (let q = 0; q < 5; q++)
          sheetAt(IM.ppPost, [0, 4, 10], (q * 60 + 20 - (cam % 60)) * DOT, b0 + 300 * DOT);
      staffSpeech();
      const p = this.selected;
      if (p && !p.gone && p.x >= 0 && p.x <= W && document.activeElement === cv)
        focusBox(clamp(p.x - 27, 4, W - 58), p.y - 84, 54, 88);
      gbar(prog, "door");
    },
    top() {
      hearts(life);
    },
  });
}
