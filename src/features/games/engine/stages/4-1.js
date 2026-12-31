Object.assign(IM, {
  bkFar: img("@media/bkFar.webp@"),
  bkLamp: img("@media/bkLamp.webp@"),
  bkMid: img("@media/bkMid.webp@"),
  bkObj: img("@media/bkObj.webp@"),
  bkRoad: img("@media/bkRoad.webp@"),
  bkSky: img("@media/bkSky.webp@"),
});
/* 성수 : 서울숲 따릉이 */
{
  let ln, y, ob, nx, d, ex, life, bell, ring, stn; // d 달린 거리(배경이 이걸 보고 움직임), ex 보너스 거리(점수에만)
  /* 배경은 피그마 '서울숲 따릉이 낮'을 층별로 나눈 것(그림 1도트 = DOT). 도로는 한 줄이 44도트가 되게 넓혔고, RY는 보도가 시작되는 높이 */
  let roadTop = 300;
  const RY = () => roadTop,
    ly = (k) => RY() + (35 + 46 * k) * DOT;
  const lay = (im, v, b) => {
    if (im.naturalWidth)
      snap((s) => {
        const c = bigOf(im, s),
          w = cv.width;
        x.drawImage(c, ((Math.round(v * s) % w) + w) % w, 0, w, c.height, 0, Math.round(b * s), w, c.height);
      });
  };
  /* 요소 그림 bike_obj.png 안의 자리 [왼쪽, 폭, 높이]. dot(이름, 가운데, 바닥) */
  const OB = {
    man0: [0, 26, 52],
    man1: [27, 26, 52],
    man2: [54, 26, 52],
    man3: [81, 26, 52],
    man4: [108, 26, 52],
    man5: [135, 26, 52],
    man6: [162, 26, 52],
    man7: [189, 26, 52],
    dog0: [216, 30, 22],
    dog1: [247, 30, 22],
    bench0: [278, 38, 25],
    me0: [317, 56, 38],
    me1: [374, 56, 38],
    me2: [431, 56, 38],
    stn0: [488, 60, 58],
    coin0: [549, 17, 17],
    coin1: [567, 17, 17],
    coin2: [585, 17, 17],
    coin3: [603, 17, 17],
  };
  const dot = (n, a, b) => {
    const im = IM.bkObj;
    if (im.naturalWidth)
      snap((s) => {
        const [u, w, h] = OB[n],
          k = s * DOT,
          l = Math.round(u * k),
          r = Math.round((u + w) * k),
          q = Math.round(h * k);
        x.drawImage(
          bigOf(im, s),
          l,
          0,
          r - l,
          q,
          Math.round(a * s - (w * k) / 2),
          Math.round(b * s - h * k),
          r - l,
          q,
        );
      });
  };
  /* 배경 사람들 : 잔디길을 지나가기만 함(부딪히지 않음). 그림은 그림/따릉이_원본층/walk.js. wk 목록, wn 다음까지 남은 시간 */
  const WK = img("@media/4-1-1.webp@"),
    WB = {
      run00: [0, 26, 52],
      run01: [27, 26, 52],
      run10: [54, 26, 52],
      run11: [81, 26, 52],
      run20: [108, 26, 52],
      run21: [135, 26, 52],
      ride0: [162, 56, 62],
      ride1: [219, 56, 62],
      ride2: [276, 56, 62],
    };
  let wk = [],
    wn = 2;
  const wdot = (n, a, b) => {
    if (WK.naturalWidth)
      snap((s) => {
        const [u, w, h] = WB[n],
          k = s * DOT,
          l = Math.round(u * k),
          r = Math.round((u + w) * k),
          q = Math.round(h * k);
        x.drawImage(
          bigOf(WK, s),
          l,
          0,
          r - l,
          q,
          Math.round(a * s - (w * k) / 2),
          Math.round(b * s - h * k),
          r - l,
          q,
        );
      });
  };
  const leash = (a, b, c, d) => {
    const n = Math.ceil(Math.abs(c - a) / DOT);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      dt2(
        Math.round((a + (c - a) * t) / DOT),
        Math.round((b + (d - b) * t) / DOT + Math.sin(t * Math.PI) * 3),
        1,
        1,
        "#e2453c",
      );
    }
  };
  const sq = (a, b, n, c) => {
    x.fillStyle = c;
    x.fillRect(Math.round(a / DOT) * DOT, Math.round(b / DOT) * DOT, n * DOT, n * DOT);
  };
  games.push({
    instructions: {
      g: "따릉이를 타고 서울숲을 달려요",
      m: "화살표로 줄을 바꾸고 벨을 눌러요",
      pc: "↑ ↓ 로 줄을 바꾸고 Space로 벨을 울려요",
      w: "동전 3개를 모으면 피버! 대여소에 들르면 하트가 차요",
    },
    id: "mg.bike",
    title: "서울숲 따릉이",
    bg: "#2f7a4a",
    goal: 450,
    unit: "m",
    fever: "서울숲 쌩쌩!",
    slot() {
      pix("coin");
    },
    hint: "가고 싶은 줄을 콕! 벨을 울리면 비켜줘요",
    how: "동전 3개 = 피버! 대여소 반납은 보너스",
    pad: [
      { t: "↑", a: "위", art: "bike-arrow" },
      { t: "따릉", a: "벨 울리기", art: "bike-bell" },
      { t: "↓", a: "아래", art: "bike-arrow" },
    ],
    keys: { ArrowUp: 0, w: 0, " ": 1, ArrowRight: 1, Enter: 1, ArrowDown: 2, s: 2 },
    coach: {
      steps: [
        {
          t: "↑ ↓를 누르면 줄을 바꿔요",
          pt: "가고 싶은 줄을 누르면 옮겨 가요",
          s: "직접 눌러 봐요. 가고 싶은 줄을 눌러도 돼요",
          pc: "밝은 곳이나 ↑ ↓ 키를 눌러 봐요",
          holes: () => [
            { x: 6, y: RY() + 14 * DOT, w: W - 12, h: 40 * DOT, k: 0, quiet: !isPC() },
            { x: 6, y: RY() + 105 * DOT, w: W - 12, h: 40 * DOT, k: 2, quiet: !isPC() },
            ...(isPC() ? [] : [{ pad: 0, k: 0 }, { pad: 2, k: 2 }, { x: 40, y: ly(1) - 62, w: 90, h: 74 }]),
          ],
          act: (k) => games[0].press(k),
        },
        {
          t: "앞에 사람이 있으면 벨을 울려요",
          s: "오른쪽 벨을 누르면 비켜줘요",
          pc: "Space를 누르면 비켜줘요. 직접 눌러 봐요",
          off: "벨을 눌러 봐요",
          enter() {
            ob = [{ k: "man", l: ln, x: 210, c: 0, w: 0, yy: ly(ln) }];
          },
          holes: () => [
            { x: 170, y: ly(ln) - 92, w: 80, h: 104 },
            isPC() ? { x: -9, y: -9, w: 0, h: 0, k: 1, quiet: 1 } : { pad: 1, k: 1 },
          ],
          act: () => games[0].press(1),
        },
        coGoal("하트를 지키며 멀리 달리면 별을 받아요", "부딪히면 하트가 줄어요. 동전 3개를 모으면 피버! 대여소에 들르면 하트가 차요"),
      ],
      move(dt) {
        y += (ly(ln) - y) * Math.min(1, dt * 13);
        ring -= dt;
        for (const o of ob) if (o.mv) o.yy += (ly(o.to) - o.yy) * Math.min(1, dt * 7);
      },
    },
    // 짧은 화면에서도 하단 차선과 충전바 사이에 간격을 남긴다.
    layout() {
      const natural = Math.round(300 + (VH - 632) * 0.58);
      const limit = isPC() ? Infinity : ($("pad").getBoundingClientRect().top - area().top) / unit;
      const next = Math.min(natural, Math.floor(limit - 151 * DOT));
      const dy = next - roadTop;
      roadTop = next;
      if (!dy || y == null) return;
      y += dy;
      for (const o of ob) if (o.yy != null) o.yy += dy;
    },
    init() {
      wk = [];
      wn = 2;
      ln = 1;
      y = ly(1);
      ob = [];
      nx = 1.5;
      d = 0;
      life = 3;
      bell = 0;
      this.bellStep = -1;
      ring = 0;
      stn = 260;
      ex = 0;
      this.md = 0;
    },
    down(a, b) {
      if (b < TOP + 40) return;
      const n = b < RY() + 57 * DOT ? 0 : b < RY() + 103 * DOT ? 1 : 2;
      if (n !== ln) {
        ln = n;
        beep(300, 420, 0.07);
      }
    },
    press(k) {
      if (k === 1) {
        if (bell > 0) return pop("잠깐!", 80, y - 80, "#fff", SMALL);
        bell = 2.6;
        ring = 0.5;
        beep(1500, 1500, 0.12, "triangle", 0.1);
        setTimeout(() => beep(1500, 1500, 0.2, "triangle", 0.1), 130);
        pop("따릉따릉!", 110, y - 90, "#fff", MID);
        const o = ob.filter((v) => v.k === "man" && v.l === ln && !v.mv && v.x > 60 && v.x < W + 10);
        o.forEach((v) => {
          v.mv = 1;
          v.to = v.l === 0 ? 1 : v.l === 2 ? 1 : pick([0, 2]);
        });
        return;
      }
      const n = clamp(ln + (k ? 1 : -1), 0, 2);
      if (n !== ln) {
        ln = n;
        beep(300, 420, 0.07);
      }
    },
    step(dt) {
      const sp = (170 + Math.min(140, T * 2)) * (FEV() ? 1.5 : 1);
      d += sp * dt;
      {
        const m = Math.floor((d + ex) / 42);
        if (m > this.md) {
          add(m - this.md);
          this.md = m;
        }
      }
      if (FEV())
        for (const o of ob)
          if (o.k === "man" && o.l === ln && !o.mv && o.x > 82 && o.x < 82 + 200) {
            o.mv = 1;
            o.to = o.l === 1 ? pick([0, 2]) : 1;
          }
      y += (ly(ln) - y) * Math.min(1, dt * 13);
      bell -= dt;
      ring -= dt;
      if ((wn -= dt) <= 0) {
        wn = rnd(4, 7);
        const t = pick(["crew", "crew", "ride", "dog"]);
        if (t === "crew") {
          const n = Math.floor(rnd(4, 7));
          for (let i = 0; i < n; i++)
            wk.push({ t, k: i % 3, x: W + 30 + i * 24 + rnd(0, 10), ph: rnd(0, 2) });
          pop("러닝크루 우르르!", W / 2, RY() - 110, "#fff", SMALL);
        } else wk.push({ t, k: Math.floor(rnd(0, 4)), x: W + 60, ph: 0 });
      }
      for (const o of wk) o.x -= dt * (o.t === "crew" ? sp + 120 : o.t === "ride" ? sp * 0.45 : sp + 30);
      wk = wk.filter((o) => o.x > -90);
      if ((nx -= dt) <= 0) {
        nx = (rnd(1.1, 1.5) * 230) / sp + 0.45;
        const ls = shuffle([0, 1, 2]),
          n = T > 25 && Math.random() < 0.3 ? 2 : 1;
        for (let q = 0; q < n; q++)
          ob.push({
            k: pick(["man", "man", "dog", "bench"]),
            l: ls[q],
            x: W + 50 + q * 14,
            c: Math.floor(rnd(0, 4)),
            w: rnd(22, 38),
          });
        if (Math.random() < 0.27) ob.push({ k: "coin", l: ls[2], x: W + 60 });
      }
      if ((d + ex) / 42 > stn) {
        stn += 220;
        ob.push({ k: "stn", l: Math.floor(rnd(0, 3)), x: W + 160 });
        pop("따릉이 대여소가 와요!", W / 2, TOP + 60, "#fff", SMALL);
      }
      for (const o of ob) {
        /* 사람은 우리 쪽으로 천천히 걸어옴 */ o.x -=
          sp * dt * (o.k === "dog" ? 1.18 : 1) + (o.k === "man" ? o.w * dt : 0);
        o.yy = o.yy === undefined ? ly(o.l) : o.yy + (ly(o.mv ? o.to : o.l) - o.yy) * Math.min(1, dt * 7);
        if (!o.got && o.k === "stn" && Math.abs(o.x - 82) < 40 && Math.abs(o.yy - y) < 30) {
          o.got = true;
          ex += 42 * 30;
          life = Math.min(3, life + 1);
          good();
          [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, f, 0.12, "triangle", 0.08), i * 80));
          pop("반납 완료! +30m", W / 2, y - 80, YEL, MID);
          burst(o.x, o.yy - 20, PARTY, 18);
        }
        if (
          o.k !== "stn" &&
          !o.got &&
          Math.abs(o.x - 82) < (o.k === "coin" ? 34 : 26) &&
          Math.abs(o.yy - y) < 26
        ) {
          if (o.k === "coin") {
            o.got = true;
            ex += 42 * 8;
            good();
            pop("+8m", 100, y - 70, YEL);
            burst(o.x, o.yy - 20, "#ffcf6b", 8);
            feed(0.34);
          } else if (FEV()) {
            o.got = true;
            burst(o.x, o.yy - 20, PARTY, 12);
            pop("휙!", o.x, o.yy - 40, YEL, SMALL);
          } else if (inv <= 0) {
            life--;
            inv = HITT;
            shake = 1;
            bad();
            pop("미안해요!", 100, y - 70, BAD, MID);
            if (life <= 0) {
              feat(Math.floor(d / 42));
              return end();
            }
          }
        }
      }
      ob = ob.filter((o) => o.x > -60 && !o.got);
    },
    draw() {
      const gy = RY();
      x.fillStyle = "#77adde";
      x.fillRect(0, 0, W, VH);
      x.fillStyle = "#86a53e";
      x.fillRect(0, gy, W, VH);
      lay(IM.bkSky, d * 0.02 + T * 2, 44);
      lay(IM.bkFar, d * 0.07, gy - 149 * DOT);
      lay(IM.bkMid, d * 0.4, gy - 95 * DOT);
      lay(IM.bkRoad, d, gy);
      for (const o of wk) {
        const b = gy - DOT;
        if (o.t === "crew") wdot("run" + o.k + (Math.floor(T * 10 + o.ph) % 2), o.x, b);
        else if (o.t === "ride") wdot("ride" + (Math.floor(T * 8) % 3), o.x, b);
        else {
          const f = Math.floor(T * 6) % 2,
            dx = o.x - 34;
          dot("dog" + (Math.floor(T * 10) % 2), dx, b);
          dot("man" + (o.k * 2 + f), o.x, b);
          leash(o.x - 13 * DOT + (f ? 9 : 14) * DOT, b - 21 * DOT, dx - 6 * DOT, b - 10 * DOT);
        }
      }
      const me = () =>
        rideA(() => {
          if (FEV())
            for (let q = 0; q < 7; q++) {
              const t = (T * 8 + q) % 7;
              sq(
                54 - q * 9 - t * 2,
                y - 2 + Math.round(Math.sin(T * 30 + q) * 2) * DOT,
                Math.max(2, 6 - (q >> 1)),
                `hsl(${(Math.floor((T * 400 + q * 40) / 30) * 30) % 360} 90% 62%)`,
              );
            }
          dot("me" + (Math.floor(d / 9) % 3), 84.5, y + 12.5 * DOT + 2);
          cocoAt(78, y - 12, CAT2, 1, 1, 0, 3 + (Math.floor(T * 6) % 2), 1);
          if (ring > 0)
            for (let q = 0; q < 3; q++) {
              const r = 14 + q * 12 + (0.5 - ring) * 30;
              for (let i = -5; i <= 5; i++)
                sq(114 + Math.cos(i * 0.16) * r, y - 34 + Math.sin(i * 0.16) * r, 2, "#f1f1e6");
            }
        });
      const L = [...ob.map((o) => ({ z: o.yy ?? 0, o })), { z: y }].sort((a, b) => a.z - b.z);
      for (const e of L) {
        if (!e.o) {
          me();
          continue;
        }
        const o = e.o,
          b = o.yy ?? ly(o.l);
        const n =
          o.k === "man"
            ? o.c * 2 + (Math.floor(T * 6) % 2)
            : o.k === "dog"
              ? Math.floor(T * 10) % 2
              : o.k === "coin"
                ? Math.floor(T * 7) % 4
                : 0;
        dot(
          o.k + n,
          o.x,
          b +
            (o.k === "coin" ? 4 + Math.round(Math.sin(T * 6) * 1.5) * DOT : 14) -
            (o.k === "man" ? (n % 2) * DOT : 0),
        );
      }
      {
        const im = IM.bkLamp,
          a = ((((188 * DOT - d) % (W * 2)) + W * 2) % (W * 2)) - 20;
        if (im.naturalWidth)
          snap((s) => x.drawImage(bigOf(im, s), Math.round(a * s), Math.round((gy + 105 * DOT) * s)));
      }
      const q = Math.floor(44 * clamp(1 - bell / 2.6, 0, 1));
      if (!isPC()) {
        if (q !== this.bellStep) {
          this.bellStep = q;
          $("pad").style.setProperty("--bell-fill", (100 * q) / 44 + "%");
          $("pad").classList.toggle("charging", bell > 0);
          $("pad").children[1].setAttribute("aria-disabled", String(bell > 0));
        }
      } else {
        const a = Math.round((W - 89) / DOT),
          b = Math.round((VH - 104) / DOT);
        dbox(a, b, 48, 8, "#2a2444", "#14152f", 3);
        if (q > 1) {
          dfill(a + 2, b + 2, q, 4, "#8fe3ff", Math.min(1, q >> 1));
          dt2(a + 3, b + 2, q - 2, 1, "#e0f8ff");
        }
      }
      if (!holding && bell <= 0 && isPC() && Math.sin(T * 5) > -0.4)
        txt("Space 따릉따릉!", W - 14, VH - 112, 13, "#fff", { al: "right", st: INK });
    },
    top() {
      hearts(life);
    },
  });
}
