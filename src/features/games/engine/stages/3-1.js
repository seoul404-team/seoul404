Object.assign(IM, {
  cxDay: img("@media/cxDay.webp@"),
  cxEve: img("@media/cxEve.webp@"),
  cxNight: img("@media/cxNight.webp@"),
  cxObj: img("@media/cxObj.webp@"),
});
/* 강남 : 길 건너기 */
{
  const R = 52;
  let P, rows, top, cam, dead, life, SG, lastRv;
  /* 5초 동안 안 움직이면 비둘기가 1.5초 뒤에 내려와 쪼아요 */
  const IDLE = 5,
    WARN = 1.5;
  let idle, pg, fly, lt;
  const PC = [
      { t: "←", a: "왼쪽" },
      { t: "↓", a: "뒤로", c: "#cfd3ea" },
      { t: "↑", a: "앞으로", c: "#8bdc2f" },
      { t: "→", a: "오른쪽" },
    ],
    KC = { ArrowLeft: 0, a: 0, ArrowDown: 1, s: 1, ArrowUp: 2, w: 2, " ": 2, ArrowRight: 3, d: 3 };
  const RN = ["영동대로", "봉은사로", "테헤란로", "삼성로", "아셈로"];
  /* 그림(그림/코엑스_원본/make.js) : 세로 3728도트 = 구간 8개 × 466도트. 아래(8번 구간)에서 출발해서 위로 올라감
   BL = 구간마다 보도 3칸(위, 가운데, 아래)의 막힌 자리(건물, 화단) 7칸 */
  const SEG = 466,
    BL = [
      ["1110011", "0000111", "1000111"],
      ["0011001", "1001101", "1000111"],
      ["0100011", "1000111", "1110001"],
      ["1000011", "1100011", "1100011"],
      ["1100011", "1110001", "1110011"],
      ["1100011", "1100010", "0001111"],
      ["0011101", "0000111", "1100011"],
      ["0001111", "0001011", "1000111"],
    ];
  /* 아래에서 위로. 찻길 = [발 높이 4차로, 윗줄, 줄 수], 보도 = 발 높이 3칸(찻길 한 차로와 같은 폭). 맨 앞 칸은 건물 앞이라 늘 지나갈 수 있음 */
  const WF = [
      [160, 138, 116],
      [311, 289, 267],
      [472, 448, 423],
    ],
    RF = [
      [[95, 75, 51, 30], 13, 85],
      [[246, 226, 202, 181], 164, 85],
      [[399, 378, 354, 333], 315, 87],
    ];
  const CO = {
    red: [0, 37, 21],
    yel: [38, 37, 21],
    blue: [76, 37, 21],
    white: [114, 37, 21],
    green: [152, 37, 21],
    taxi: [190, 37, 23],
    busB: [228, 60, 26],
    busG: [289, 60, 26],
    duck: [350, 54, 36],
    rv: [405, 621, 837],
  };
  const U = (k, y) => (k * SEG + 448 - y) * DOT,
    row = (r) => rows.find((v) => v.r === r),
    un = (r) => {
      const f = Math.floor(r),
        a = row(f) || rows[0],
        b = row(f + 1) || a;
      return a.u + (b.u - a.u) * (r - f);
    },
    gy = (r) => H - 100 - un(r) + cam,
    segI = (k) => (((7 - k) % 8) + 8) % 8;
  const CH = new Map(),
    chunk = (im, i, s) => {
      const q = im.src.length + "/" + i + "/" + s + "/" + (im === IM.cxDay ? 0 : im === IM.cxEve ? 1 : 2);
      let c = CH.get(q);
      if (c) CH.delete(q);
      else {
        c = document.createElement("canvas");
        const t = c.getContext("2d");
        c.width = Math.round(215 * s * DOT);
        c.height = Math.round(SEG * s * DOT);
        t.imageSmoothingEnabled = false;
        t.drawImage(im, 0, i * SEG, 215, SEG, 0, 0, c.width, c.height);
        if (CH.size > 7) CH.delete(CH.keys().next().value);
      }
      CH.set(q, c);
      return c;
    };
  const sh = (a, b, w, al = 0.28) => {
    x.globalAlpha = al;
    const X = a / DOT - w / 2,
      Y = b / DOT;
    dt2(X + 2, Y - 2, w - 4, 1, "#0c0820");
    dt2(X, Y - 1, w, 2, "#0c0820");
    dt2(X + 2, Y + 1, w - 4, 1, "#0c0820");
    x.globalAlpha = 1;
  };
  /* 작은 포포 : 한 칸(21도트)에 맞춰 24도트. 원본 포포를 1칸 = 1도트로 그림 */
  const SM = 1,
    free = (o, v) => !o.tr.some((t) => Math.abs(t - v) < 25);
  games.push({
    instructions: {
      g: "차를 피해 코엑스 앞 길을 건너요",
      m: "탭하면 앞으로, 밀면 그 방향으로 한 칸 가요",
      pc: "↑ 앞으로 · ← → 옆으로 · ↓ 뒤로",
      w: "가만히 있으면 화면에 밀려요!",
    },
    id: "mg.cross",
    title: "코엑스 길 건너기",
    bg: "#2c4a7a",
    goal: 45,
    unit: "칸",
    hint: "탭하면 앞으로, 밀면 그 방향으로 한 칸 가요",
    how: "아래로 밀거나 ↓ 키를 누르면 한 칸 물러나요",
    pad: PC,
    // 손을 뗄 때 한 번만 판정한다. 짧은 움직임은 탭으로 보고, 스와이프 도중엔 전진하지 않는다.
    swipe(dx, dy) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return 2;
      if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 0 : 3;
      return dy > 0 ? 1 : 2;
    },
    resetInput() { this.queued = null; },
    keys: KC,
    coach: {
      steps: [
        {
          t: "화면을 한 번 톡 눌러 봐요",
          s: "어디를 눌러도 한 칸 앞으로 가요",
          pc: "화면을 클릭하거나 ↑ 키를 눌러 봐요",
          gestures: [2],
          holes: () => [{ x: P.x - 36, y: gy(P.r) - 120, w: 72, h: 138, k: 2 }],
          act: (k) => games[0].press(k),
        },
        {
          t: "이번엔 옆으로 밀어 봐요",
          s: "화면 어디에서든 왼쪽이나 오른쪽으로 밀어요",
          pc: "옆으로 드래그하거나 ← → 키를 눌러 봐요",
          gestures: [0, 3],
          holes: () => [{ x: P.x - 85, y: gy(P.r) - 46, w: 170, h: 74, k: 0 }],
          miss: "막힌 길이에요. 반대쪽으로 가 봐요",
          act(k) {
            const from = P.x;
            games[0].press(k);
            return P.x !== from;
          },
        },
        {
          t: "하트를 지키며 많이 건너면 별을 받아요",
          s: "아래로 밀면 한 칸 물러나요. 차에 부딪히거나 멈춰 있으면 하트가 줄어요",
          pc: "차에 부딪히거나 가만히 있으면 하트가 줄어요. ↓는 한 칸 뒤로 가요",
          holes: () => [
            { x: 4, y: 42, w: 84, h: 34 },
            { x: W - 84, y: 42, w: 80, h: 34 },
          ],
        },
      ],
      move(dt) {
        P.h = Math.max(0, P.h - dt * 7.5);
      },
    },
    init() {
      this.resetInput();
      P = { x: W / 2, r: 0, h: 0, fx: W / 2, fr: 0, d: 0 };
      rows = [];
      cam = 0;
      dead = 0;
      life = 3;
      idle = 0;
      pg = 0;
      fly = 0;
      lt = 0;
      lastRv = 0;
      top = -22;
      SG = -1;
      while (top < 16) this.gen();
    },
    /* 구간 하나(보도 3, 찻길 3)를 아래에서 위로 */
    gen() {
      const k = SG++,
        i = segI(k);
      for (let q = 2; q >= 0; q--) {
        const wk = BL[i][q];
        WF[q].forEach((y, z) =>
          rows.push({
            r: top++,
            t: "walk",
            u: U(k, y),
            c: [],
            tr: z ? [...wk].flatMap((v, j) => (v === "1" ? [W / 2 + (j - 3) * 50] : [])) : [],
          }),
        );
        const [F, ty, n] = RF[q],
          nm = pick(RN); /* q번 보도 위가 q번 찻길 */
        const river = top > 17 && lastRv > 1 && Math.random() < 0.3;
        lastRv = river ? 0 : lastRv + 1;
        if (river) {
          for (const y of [ty + Math.round(n * 0.78), ty + Math.round(n * 0.36)]) {
            const dir = y > ty + n / 2 ? 1 : -1,
              gap = rnd(112, 128),
              s = rnd(0, gap),
              o = {
                r: top++,
                t: "river",
                u: U(k, y),
                tr: [],
                v: dir * (rnd(28, 42) + Math.min(18, top * 0.21)),
                span: gap * 5,
                c: [],
              };
            if (dir > 0) o.rv = [U(k, ty + n), n];
            for (let z = 0; z < 5; z++) o.c.push({ x: s + z * gap - 60, w: 84, c: "duck" });
            rows.push(o);
          }
        } else {
          const far = top < -4 ? 4 : top < 13 ? 2 : top < 63 ? 3 : 4,
            e = [0, 1, 2, 3];
          /* 처음엔 빈 차로가 있음 */ if (far < 4) e.splice(Math.random() < 0.5 ? 0 : 1, 1);
          if (far < 3) e.splice(Math.random() < 0.5 ? 1 : 2, 1);
          F.forEach((y, j) => {
            const on = e.includes(j),
              dir = j < 2 ? 1 : -1,
              g0 = Math.max(235, 300 - Math.max(0, top) * 0.57),
              gap = rnd(g0, g0 + 70),
              s = rnd(0, gap),
              o = {
                r: top++,
                t: "road",
                u: U(k, y),
                tr: [],
                nm: j ? 0 : nm,
                v: dir * (rnd(45, 75) + Math.min(60, Math.max(0, top) * 0.54)),
                span: gap * 3,
                c: [],
              };
            if (on)
              for (let z = 0; z < 3; z++) {
                const B = Math.random() < 0.2;
                o.c.push({
                  x: s + z * gap - 60,
                  w: B ? 96 : 58,
                  c: B
                    ? pick(["busB", "busG"])
                    : pick(["red", "yel", "blue", "white", "green", "taxi", "taxi"]),
                });
              }
            rows.push(o);
          });
        }
      }
    },
    press(k) {
      if (dead > 0) return;
      if (P.h > 0.35) {
        // 점프 도중 빠른 두 번째 입력 하나만 기억한다. 기존 이동 간격은 그대로 둔다.
        if (mode === "play") this.queued ??= k;
        return;
      }
      k = [0, 3, 1, 2][k];
      if (k === 3) {
        const o = row(P.r - 1);
        if (!o || o.u < cam - R * 0.5 || o.t === "river" || !free(o, P.x)) {
          beep(120, 90, 0.08);
          return;
        }
        P.fx = P.x;
        P.fr = P.r;
        P.r--;
        P.h = 1;
        P.d = 0;
        this.moved();
        beep(300, 240, 0.07);
        return;
      }
      const nx = k === 1 ? P.x : clamp(P.x + (k ? 50 : -50), W / 2 - 150, W / 2 + 150),
        nr = P.r + (k === 1 ? 1 : 0),
        o = row(nr);
      let tx = nx;
      if (o.t !== "river") {
        tx = W / 2 + Math.round((nx - W / 2) / 50) * 50;
        tx = clamp(tx, W / 2 - 150, W / 2 + 150);
      }
      if (!free(o, tx)) {
        beep(120, 90, 0.08);
        return;
      }
      P.fx = P.x;
      P.fr = P.r;
      P.x = tx;
      P.r = nr;
      P.h = 1;
      P.d = k === 1 ? 0 : k - 1;
      this.moved();
      beep(360, 520, 0.07);
      if (nr > S) {
        add(nr - S);
        if (o.nm) pop(o.nm, W / 2, gy(nr) - 62, "#fff", SMALL);
        if (o.rv) pop("한강이다!", W / 2, gy(nr) - 72, YEL, MID);
      }
    },
    moved() {
      if (pg > 0) {
        pop("휴, 피했다!", P.x, gy(P.r) - 60, YEL, SMALL);
        fly = 0.6;
      }
      idle = 0;
      pg = 0;
    },
    die(t) {
      if (dead > 0 || inv > 0) return;
      this.resetInput();
      idle = 0;
      pg = 0;
      life--;
      shake = 1;
      bad();
      pop(life > 0 ? t + " 하트 -1" : t, P.x, gy(P.r) - 40, BAD, MID);
      burst(P.x, gy(P.r), PARTY, 18);
      if (life <= 0) {
        dead = 0.9;
        return;
      }
      inv = HITT;
      if (t !== "빵빵!" && t !== "콕콕!") {
        const o =
            rows
              .filter((v) => v.t === "walk" && v.u >= cam + R)
              .sort((a, b) => Math.abs(a.r - P.r) - Math.abs(b.r - P.r))[0] ||
            rows.find((v) => v.t === "walk"),
          q = [0, 1, -1, 2, -2, 3, -3].map((j) => W / 2 + j * 50).find((v) => free(o, v));
        P.r = P.fr = o.r;
        P.x = P.fx = q;
        P.h = 0;
      }
    },
    step(dt) {
      for (const o of rows)
        if (o.v) {
          const sp = Math.max(o.span, W + 160);
          for (const c of o.c) {
            c.x += o.v * dt;
            if (o.v > 0 && c.x > sp - 80) c.x -= sp;
            if (o.v < 0 && c.x < -80) c.x += sp;
          }
        }
      const rd = Math.max(0, T - lt);
      lt = T;
      if (dead > 0) {
        if ((dead -= dt) <= 0) end();
        return;
      }
      if (fly > 0) fly -= rd;
      if (S > 0 && inv <= 0) {
        if (pg > 0) {
          if ((pg -= rd) <= 0) {
            fly = 0.6;
            this.die("콕콕!");
          }
        } else if ((idle += rd) >= IDLE) {
          pg = WARN;
          beep(420, 300, 0.12, "triangle", 0.1);
          setTimeout(() => beep(420, 300, 0.18, "triangle", 0.1), 170);
        }
      }
      if (life <= 0) return;
      P.h = Math.max(0, P.h - dt * 7.5);
      if (P.h <= 0.35 && this.queued != null) {
        const k = this.queued;
        this.resetInput();
        this.press(k);
      }
      cam += (0.1 + Math.min(0.25, T * 0.003)) * R * dt;
      const pu = un(P.r);
      if (pu - 3.5 * R > cam) cam += (pu - 3.5 * R - cam) * dt * 4;
      while (rows[rows.length - 1].u < cam + 18 * R) this.gen();
      rows = rows.filter((o) => o.u > cam - 5 * R - (VH - H));
      const o = row(P.r);
      if (!o || o.u < cam - 1.5 * R - (VH - H)) return this.die("너무 느려!");
      if (o.t === "river") {
        const b = o.c.find((c) => Math.abs(c.x - P.x) < c.w / 2 + 4);
        if (b) P.x += o.v * dt;
        else if (P.h < 0.25) return this.die("풍덩!");
        if (P.x < -10 || P.x > W + 10) this.die("풍덩!");
      } else if (o.t === "road" && P.h < 0.5 && o.c.some((c) => Math.abs(c.x - P.x) < c.w / 2 + 11))
        {
          if (!(dead > 0 || inv > 0)) feat();
          this.die("빵빵!");
        }
    },
    draw() {
      const s = cv.width / W,
        keep = cam;
      cam = Math.round(cam * s) / s; /* 배경과 차가 따로 떨리지 않게 화면 픽셀에 맞춤 */
      const m = cam / R,
        ev = clamp((m - 22) / 5, 0, 1),
        nt = clamp((m - 55) / 5, 0, 1),
        sy = (u) => H - 84 - u + cam; /* u 높이의 발 위치 */
      const lay = (im, al) => {
        if (!im.naturalWidth || al <= 0) return;
        x.globalAlpha = al;
        for (let k = Math.floor(((cam - (VH - H) - 90) / DOT + 18) / SEG); ; k++) {
          const tp = sy(U(k, 0)),
            bt = sy(U(k, SEG));
          if (bt < -90) break; /* 화면 위쪽 빈자리에도 보인다 */
          if (tp > VH) continue;
          snap((z) => {
            const a = Math.round(tp * z),
              b = Math.round(bt * z);
            x.drawImage(chunk(im, segI(k), z), 0, a, cv.width, b - a);
          });
        }
        x.globalAlpha = 1;
      };
      if (ev < 1) lay(IM.cxDay, 1);
      if (nt < 1) lay(IM.cxEve, ev);
      lay(IM.cxNight, nt);
      const f = P.h,
        a = P.x + (P.fx - P.x) * f,
        b = gy(P.r + (P.fr - P.r) * f),
        vis = rows
          .filter((o) => {
            const y = sy(o.u);
            return y > -40 && y < VH + 150;
          })
          .reverse();
      const water = (q, al, bt, n) => {
        if (al > 0 && IM.cxObj.naturalWidth) {
          x.globalAlpha = al;
          sheetAt(IM.cxObj, [CO.rv[q], 215, n], W / 2, bt);
          x.globalAlpha = 1;
        }
      };
      for (const o of vis)
        if (o.rv) {
          const bt = sy(o.rv[0]),
            n = o.rv[1],
            Y = bt / DOT - n;
          if (ev < 1) water(0, 1, bt, n);
          if (nt < 1) water(1, ev, bt, n);
          water(2, nt, bt, n);
          x.globalAlpha = 0.75;
          for (let k = 0; k < 9; k++) {
            const z = ((k * 53 + Math.floor(T * (5 + (k % 3) * 3))) % 245) - 25;
            dt2(
              z,
              Y + 14 + ((k * 23) % 66),
              9 + (k % 3) * 4,
              1,
              nt > 0.5 ? "#5f8fd0" : ev > 0.5 ? "#ffd2b0" : "#d6f3ff",
            );
          }
          x.globalAlpha = 1;
        }
      const me = () => {
        const o = row(P.r),
          y = b + 18;
        if (!o || o.t !== "river" || f > 0) sh(a, y, SM ? 15 : 26);
        cocoAt(
          a,
          b +
            18 -
            Math.sin(f * Math.PI) * (SM ? 14 : 22) -
            (o && o.t === "river" && f <= 0 ? (SM ? 4 : 7) : 0),
          SM ? CAT2 / 2 : CAT2,
          1,
          1,
          0,
          dead > 0 ? 5 : f > 0.1 ? 2 : -1,
          SM ? 2 : 1,
        );
      };
      for (const o of vis) {
        const y = sy(o.u);
        for (const c of o.c) {
          if (c.x < -70 || c.x > W + 70) continue;
          if (o.t === "road") {
            sh(c.x, y + 1, CO[c.c][1] - 2, 0.3);
            if (nt > 0) {
              x.globalAlpha = nt * 0.3;
              const X = c.x / DOT,
                q = CO[c.c][1] / 2,
                Y = y / DOT;
              for (let z = 0; z < 4; z++) {
                const l = 7;
                dt2(o.v > 0 ? X + q + z * l : X - q - (z + 1) * l, Y - 9 - z, l, 5 + z * 2, "#ffd75a");
              }
              x.globalAlpha = 1;
            }
            sheetAt(IM.cxObj, CO[c.c], c.x, y + 2, o.v < 0);
          } else {
            x.globalAlpha = 0.5;
            const X = Math.round(c.x / DOT),
              Y = y / DOT + 9,
              w = Math.floor(T * 3) % 2;
            dt2(X - 24 - w, Y, 48 + w * 2, 1, "#eaf8ff");
            dt2(X - 17 + w, Y + 2, 34 - w * 2, 1, "#eaf8ff");
            x.globalAlpha = 1;
            sheetAt(IM.cxObj, CO.duck, c.x, y + 14 + Math.round(Math.sin(T * 2 + c.x * 0.01)) * DOT, o.v < 0);
          }
        }
        if (o.r === P.r) me();
      }
      if (pg > 0) {
        const q = 1 - pg / WARN,
          z = q < 0.75 ? 0 : (q - 0.75) / 0.25;
        sh(a, b + 18, 12 + q * 12, 0.45);
        at(a + Math.sin(T * 5) * 14 * (1 - z), b - 112 + z * 100, () => bird(T * 1.3));
        if (z <= 0 || Math.sin(T * 30) > 0) {
          const u = clamp(a, 62, W - 62);
          rr(u - 58, b - 178, 116, 30, 15, PAPER, EDGE, 3);
          txt("구구! 움직여!", u, b - 157, 16, "#d8343f", { sans: 1, w: 900 });
        }
      } else if (fly > 0) at(a + (0.6 - fly) * 260, b - 50 - (0.6 - fly) * 300, () => bird(T * 1.6, 1));
      cam = keep;
    },
    top() {
      hearts(life);
    },
  });
}
