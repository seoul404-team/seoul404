/* 3. 받기 */
{
  let px, vx, it, nx, life, combo, face, hun, lev, today, todT;
  const FN = {
    hot: "호떡",
    fish: "붕어빵",
    tteok: "떡볶이",
    eggb: "계란빵",
    skew: "닭꼬치",
    nog: "노가리",
    chick: "치킨",
    odeng: "오뎅",
    pork: "삼겹살",
  };
  /* 노을, 밤에는 안주, 낮에는 간식 */ const SNACK = ["hot", "fish", "tteok", "eggb", "skew"],
    ANJU = ["chick", "nog", "odeng", "pork"],
    FOOD = () => (tod >= 1.5 ? SNACK : ANJU),
    BADS = ["can", "tissue", "bone"];
  /* 그림은 그림/야장_원본/make.js. 칸 46x42, 윗줄 큰 것, 아랫줄 '오늘의 메뉴' 칸에 쓰는 작은 것 */
  const CI = {
      hot: 0,
      tteok: 1,
      eggb: 2,
      skew: 3,
      nog: 4,
      chick: 5,
      can: 6,
      tissue: 7,
      bone: 8,
      fish: 9,
      odeng: 10,
      pork: 11,
    },
    MF = img("@media/5-3-1.webp@"),
    MB = [img("@media/5-3-2.webp@"), img("@media/5-3-3.webp@"), img("@media/5-3-4.webp@")],
    MP = img("@media/5-3-5.webp@");
  let tod = 0;
  /* 시간 순서 : 노을 → 밤 → 낮. tod는 0, 1, 2로 가고 SC가 그림 번호(0 낮, 1 노을, 2 밤) */ const SC = [
    1, 2, 0,
  ];
  const cel = (im, u, v, w, h, a, b) =>
    snap((s) => {
      const k = s * DOT,
        r = (n) => Math.round(n * k),
        X = Math.round(a * k),
        Y = Math.round(b * k);
      x.drawImage(
        bigOf(im, s),
        r(u),
        r(v),
        r(u + w) - r(u),
        r(v + h) - r(v),
        X,
        Y,
        r(u + w) - r(u),
        r(v + h) - r(v),
      );
    });
  const mini = (k) => () => cel(MF, CI[k] * 46, 42, 46, 42, -23, -21);
  /* 도트 동그라미 */ const disk = (a, b, r, c) => {
    for (let j = -r; j <= r; j++) {
      const h = Math.round(Math.sqrt((r + 0.45) ** 2 - j * j) - 0.5);
      dt2(a - h, b + j, h * 2 + 1, 1, c);
    }
  };
  /* 전구 줄 : 노을부터 켜지고, 먹방 타임에는 반짝임 */
  const bulbs = () => {
    const fv = FEV();
    for (const [a, b, y, d] of [
      [-4, 108, 92, 13],
      [107, 219, 92, 13],
    ]) {
      let py = null;
      for (let i = a; i <= b; i++) {
        const q = (i - a) / (b - a),
          yy = Math.round(y + d * 4 * q * (1 - q));
        const n = py === null ? 1 : Math.max(1, Math.abs(yy - py));
        dt2(i, Math.min(yy, py ?? yy), 1, n, "#14152f");
        py = yy;
      }
      for (let k = 0; k < 6; k++) {
        const i = Math.round(a + ((b - a) * (k + 0.5)) / 6),
          q = (i - a) / (b - a),
          yy = Math.round(y + d * 4 * q * (1 - q)),
          on = fv ? (Math.floor(T * 8) + k) % 2 === 0 : tod < 1.5,
          c = ["#ffe05c", "#ff8a6a", "#8bf0e0"][fv ? k % 3 : 0];
        if (on) {
          x.globalAlpha = fv ? 0.22 : 0.13;
          disk(i, yy + 5, 5, c);
          x.globalAlpha = 1;
        }
        dt2(i - 1, yy + 1, 3, 2, "#14152f");
        dt2(i - 2, yy + 3, 5, 4, "#14152f");
        dt2(i - 1, yy + 7, 3, 1, "#14152f");
        dt2(i - 1, yy + 3, 3, 4, on ? c : "#c8c4b8");
        dt2(i - 1, yy + 3, 1, 2, "#fffbe8");
      }
    }
  };
  games.push({
    instructions: {
      g: "야장 음식을 받아 배를 채워요",
      m: "화면 왼쪽·오른쪽을 눌러 움직여요",
      pc: "← → 로 움직여요",
      w: "캔·휴지·뼈는 피해요! 오늘의 메뉴 3개면 먹방 타임",
    },
    id: "mg.catch",
    dot: 1,
    title: "을지로 야장 먹방",
    bg: "#57205a",
    goal: 2400,
    unit: "점",
    side: true,
    fever: "먹방 타임!",
    fevSub: "음식이 쏟아져요!",
    safeSub: "3초 동안은 쓰레기도 괜찮아요!",
    fevTxtY: TOP + 90,
    fevBarY: TOP + 36,
    slotIn: 1,
    hint: "포포를 좌우로 움직여요",
    how: "오늘의 메뉴 3개 = 먹방 타임! 음식이 쏟아져요",
    pad: LR,
    coach: {
      steps: [
        {
          t: "← →를 누르면 옆으로 움직여요",
          pt: "양옆을 누르면 옆으로 움직여요",
          s: "왼쪽이나 오른쪽을 직접 눌러 봐요",
          pc: "밝은 곳이나 ← → 키를 눌러 봐요",
          holes: () => coSides({ x: 84, y: H - 104, w: W - 168, h: 98 }),
          act(k) {
            face = k ? 1 : -1;
            this.to = clamp(px + face * 90, 40, W - 40);
          },
        },
        {
          t: "음식은 받고, 쓰레기는 피해요",
          s: "음식을 먹으면 배가 차요. 오늘의 메뉴 3개면 먹방 타임!",
          enter() {
            it = [
              { k: today, x: W * 0.3, y: H * 0.5, v: 0, r: 0 },
              { k: BADS[0], b: true, x: W * 0.7, y: H * 0.5, v: 0, r: 0 },
            ];
          },
          holes: () => [{ x: 40, y: H * 0.5 - 60, w: W - 80, h: 120 }],
        },
        coGoal("하트를 지키며 점수를 모으면 별을 받아요", "쓰레기를 받으면 하트가 줄고, 배가 다 꺼지면 끝나요"),
      ],
      move(dt) {
        const to = this.steps[0].to;
        if (to != null) px += (to - px) * Math.min(1, dt * 8);
      },
    },
    init() {
      px = W / 2;
      vx = 0;
      it = [];
      nx = 0.4;
      life = 3;
      combo = 0;
      face = 1;
      hun = 100;
      lev = 0;
      tod = 0;
      today = pick(FOOD());
      todT = 12;
    },
    onFever() {
      hun = 100;
      it = it.filter((o) => !o.b);
      for (const o of it) o.v = Math.max(o.v, 330);
    },
    onFeverEnd() {
      today = pick(FOOD().filter((f) => f !== today));
      todT = 12;
      pop("다음 메뉴: " + FN[today] + "!", W / 2, H * 0.35 + 72, "#8bf0e0", 28);
    },
    step(dt) {
      const d = (key[1] ? 1 : 0) - (key[0] ? 1 : 0);
      vx += d * 3000 * dt;
      if (!d || Math.sign(d) !== Math.sign(vx)) vx *= Math.exp(-12 * dt);
      vx = clamp(vx, -340, 340);
      if (d) face = d;
      px = clamp(px + vx * dt, 34, W - 34);
      tod += clamp((T > 55 ? 2 : T > 25 ? 1 : 0) - tod, -dt * 0.5, dt * 0.5);
      if (!FEV() && !FOOD().includes(today)) {
        today = pick(FOOD());
        todT = 12;
        pop(
          (tod >= 1.5 ? "간식 시간! " : "안주 시간! ") + "오늘의 메뉴: " + FN[today],
          W / 2,
          H * 0.3,
          "#8bf0e0",
          24,
        );
      }
      const fv = FEV(),
        cw = fv ? 78 : 50;
      if (!fv && (todT -= dt) <= 0) {
        today = pick(FOOD().filter((f) => f !== today));
        todT = 12;
        pop("오늘의 메뉴: " + FN[today] + "!", W / 2, H * 0.3, "#8bf0e0", 28);
      }
      const nl = Math.floor(T / 40);
      if (nl > lev) {
        lev = nl;
        pop("속도 UP!", W / 2, H * 0.4, "#ff8a80", 46);
        beep(440, 1200, 0.4, "square", 0.07);
      }
      const lv = Math.min(1, T / 150) + lev * 0.08;
      hun -= (4 + Math.min(3, T * 0.03)) * dt;
      if (hun <= 0) {
        pop("배고파…", px, H - 130, "#ff8a80", 32);
        return end();
      }
      if ((nx -= dt) <= 0) {
        nx = fv ? rnd(0.1, 0.16) : Math.max(0.35, rnd(0.8, 1.05) - 0.35 * lv);
        const b = !fv && Math.random() < 0.18 + 0.15 * lv;
        const k = b
          ? pick(BADS)
          : Math.random() < (fv ? 0.2 : 0.16)
            ? today
            : pick(FOOD().filter((f) => f !== today));
        it.push({
          k,
          b,
          x: rnd(30, W - 30),
          y: TOP - 10,
          v: fv ? rnd(330, 400) : rnd(120, 150) + 120 * lv,
          r: rnd(-2, 2),
        });
      }
      const py = H - 14 - 67;
      for (const o of it) {
        const oy = o.y;
        o.y += o.v * dt;
        if (!o.got && oy <= py + 14 && o.y > py - 14 && Math.abs(o.x - px) < cw) {
          o.got = true;
          if (o.b && inv > 0) {
            pop("괜찮아요!", px, py - 20, "#8bf0e0", 20);
          } else if (o.b) {
            life--;
            inv = HITT;
            combo = 0;
            shake = 1;
            bad();
            pop("윽!", px, py - 20, "#ff8a80");
            if (life <= 0) return end();
          } else {
            combo++;
            hun = Math.min(100, hun + 11);
            const tw = o.k === today ? 2 : 1,
              m = (1 + Math.min(4, Math.floor(combo / 5))) * tw;
            add(50 * m);
            good();
            burst(o.x, py, tw > 1 ? PARTY : YEL, tw > 1 ? 16 : 7);
            pop(FN[o.k] + " +" + 50 * m, o.x, py - 14, tw > 1 ? "#8bf0e0" : YEL, tw > 1 ? 28 : 20);
            if (tw > 1) {
              hun = Math.min(100, hun + 6);
              feed(0.34);
            }
            if (combo % 5 === 0) pop(combo + "콤보!", W / 2, 162, "#8bf0e0", 34);
          }
        }
        if (!o.got && !o.b && o.y > H + 10) {
          o.got = true;
          hun -= 4;
          burst(o.x, H - 6, "#ffd98a", 6);
          pop("아깝다!", o.x, H - 20, "#ffb0a0", 20);
          combo = 0;
        }
      }
      it = it.filter((o) => !o.got && o.y < H + 10);
    },
    draw() {
      const ti = Math.floor(tod),
        tf = tod - ti,
        bg = (t) => sheetAt(MB[t], [0, 215, 466], W / 2, 466 * DOT);
      if (VH > 466 * DOT) {
        x.fillStyle = ["#524c58", "#786c82", "#262b5e"][SC[ti]];
        x.fillRect(0, 465 * DOT, W, VH);
      }
      bg(SC[ti]);
      if (tf > 0) {
        x.globalAlpha = tf;
        bg(SC[ti + 1]);
        x.globalAlpha = 1;
      }
      bulbs();
      for (const o of it) {
        const a = Math.round(o.x / DOT + Math.sin(T * 3 + o.r * 9) * 1.4),
          b = Math.round(o.y / DOT);
        if (o.k === today) {
          const r = 18 + Math.round(Math.sin(T * 10));
          x.globalAlpha = 0.4;
          disk(a, b, r, "#8bf0e0");
          x.globalAlpha = 1;
          for (let i = 0; i < 12; i++) {
            const t = T * 1.5 + i * 0.5236;
            dt2(
              a + Math.round(Math.cos(t) * (r + 1)) - 1,
              b + Math.round(Math.sin(t) * (r + 1)) - 1,
              2,
              2,
              i % 2 ? "#ffffff" : "#8bf0e0",
            );
          }
        }
        cel(MF, CI[o.k] * 46, 0, 46, 42, a - 23, b - 21);
      }
      const fv = FEV(),
        c = Math.round(px / DOT),
        ft = 375,
        w = fv ? 34 : 25,
        ty = ft - 39;
      dfill(c - 14, ft - 2, 29, 4, "rgb(20 21 47/.3)", 2);
      cocoAt(px, H - 14, CAT2, face, 1, 0, fv ? 6 : -1, 1);
      /* 은색 쟁반 */ dfill(c - w, ty - 4, w * 2 + 1, 7, "#14152f", 3);
      dfill(c - w + 1, ty - 3, w * 2 - 1, 5, fv ? "#ffd86a" : "#d4dbe8", 2);
      dt2(c - w + 3, ty - 3, w * 2 - 5, 1, fv ? "#fff6c0" : "#ffffff");
      dt2(c - w + 3, ty + 1, w * 2 - 5, 1, fv ? "#d0922c" : "#94a0ba");
      dt2(c - w + 6, ty - 1, w * 2 - 11, 1, fv ? "#e8b040" : "#b4bed2");
      /* 앞쪽 테이블과 의자 (폰에서만 보임) */ if (VH > H + 60) {
        const pr = (t) => {
          for (const [i, a, b] of [
            [1, -4, 430],
            [1, 57, 433],
            [0, 16, 426],
            [1, 112, 433],
            [1, 174, 430],
            [0, 154, 426],
          ])
            cel(MP, i * 44, t * 40, 44, 40, a, b - 40 + 1);
        };
        pr(SC[ti]);
        if (tf > 0) {
          x.globalAlpha = tf;
          pr(SC[ti + 1]);
          x.globalAlpha = 1;
        }
      }
      /* 배부름 막대와 오늘의 메뉴 */ gbar(hun / 100, "food", 0.3);
      if (!fv) {
        dbox(36, 65, 143, 20, "#1c1838", "#14152f", 4);
        dfill(37, 66, 141, 18, "#8bf0e0", 3);
        dfill(38, 67, 139, 16, "#1c1838", 2);
        txt("오늘의 메뉴 " + FN[today] + " ×2", W / 2 - 108, TOP + 55, 14, "#8bf0e0", {
          sans: 1,
          w: 900,
          al: "left",
        });
        slots(slotN(), mini(today), W / 2 + 48, 75 * DOT, 26);
      }
    },
    top() {
      hearts(life);
    },
  });
}
