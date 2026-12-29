Object.assign(IM, {
  cbDay: img("@media/cbDay.webp@"),
  cbEve: img("@media/cbEve.webp@"),
  cbNight: img("@media/cbNight.webp@"),
  cbObj: img("@media/cbObj.webp@"),
  nmObj: img("@media/nmObj.webp@"),
});
/* 남산 : 케이블카 내려가기 */
{
  let px, vx, ob, nx, d, ex, life;
  /* 도트 단위로 네모 찍기(화면 픽셀에 딱 맞춤) */
  games.push({
    instructions: {
      g: "케이블카를 타고 남산을 내려가요",
      m: "화면 왼쪽·오른쪽을 눌러 피해요",
      pc: "← → 로 피해요",
      w: "붕어빵 3개를 먹으면 피버! 무적에 점수 2배",
    },
    id: "mg.cable",
    title: "케이블카 내려가기",
    bg: "#1e2a66",
    goal: 350,
    unit: "m",
    side: true,
    fever: "남산 질주!",
    slot() {
      pix("fish");
    },
    byeY: 330,
    hint: "좌우로 피하고, 붕어빵은 먹어요",
    how: "붕어빵 3개 = 피버! 무적에 점수 2배",
    pad: LR,
    coach: {
      steps: [
        {
          t: "← →를 누르면 옆으로 움직여요",
          pt: "양옆을 누르면 옆으로 움직여요",
          s: "왼쪽이나 오른쪽을 직접 눌러 봐요",
          pc: "밝은 곳이나 ← → 키를 눌러 봐요",
          holes: () => coSides({ x: W / 2 - 150, y: TOP + 74, w: 300, h: 140 }),
          act(k) {
            this.to = clamp(px + (k ? 90 : -90), 50, W - 50);
          },
        },
        {
          t: "붕어빵은 먹고, 나머지는 피해요",
          s: "붕어빵 3개를 먹으면 피버! 무적에 점수가 2배예요",
          enter() {
            ob = [
              { k: "fish", x: W * 0.3, y: TOP + 300, vx: 0 },
              { k: "ball", x: W * 0.7, y: TOP + 300, vx: 0 },
            ];
          },
          holes: () => [{ x: 40, y: TOP + 240, w: W - 80, h: 120 }],
        },
        coGoal("하트를 지키며 멀리 내려가면 별을 받아요", "부딪히면 하트가 줄어요"),
      ],
      move(dt) {
        const to = this.steps[0].to;
        if (to != null) px += (to - px) * Math.min(1, dt * 8);
      },
    },
    init() {
      px = W / 2;
      vx = 0;
      ob = [];
      nx = 1.2;
      d = ex = 0;
      life = 3;
      this.md = 0;
    },
    step(dt) {
      const dir = (key[1] ? 1 : 0) - (key[0] ? 1 : 0),
        sp = (185 + Math.min(175, T * 2.6)) * (FEV() ? 1.45 : 1);
      vx += dir * 2200 * dt;
      if (!dir) vx *= Math.exp(-5 * dt);
      vx = clamp(vx, -300, 300);
      px += vx * dt;
      if (px < 40 || px > W - 40) {
        px = clamp(px, 40, W - 40);
        vx = 0;
      }
      d += sp * dt;
      {
        const m = Math.floor((d + ex) / 26);
        if (m > this.md) {
          add(m - this.md);
          this.md = m;
        }
      }
      if ((nx -= dt) <= 0) {
        nx = (rnd(0.8, 1.15) * 210) / sp + 0.24;
        const k = Math.random() < 0.15 ? "fish" : pick(["bird", "cloud", "ball"]);
        ob.push({
          k,
          x: rnd(28, W - 28),
          y: VH + 40,
          vx: k === "bird" ? rnd(50, 110) * (Math.random() < 0.5 ? -1 : 1) : 0,
        });
      }
      const cy = TOP + 150;
      for (const o of ob) {
        o.y -= sp * dt * (o.k === "ball" ? 1.2 : 1);
        o.x += o.vx * dt;
        if (o.x < 16 || o.x > W - 16) o.vx *= -1;
        if (
          !o.got &&
          Math.abs(o.x - px) < (o.k === "fish" ? 52 : o.k === "cloud" ? 44 : 36) &&
          Math.abs(o.y - cy) < (o.k === "fish" ? 52 : 32)
        ) {
          if (o.k === "fish") {
            o.got = true;
            ex += 26 * 10;
            good();
            pop("+10m", o.x, o.y, YEL);
            burst(o.x, o.y, "#ffcf6b", 10);
            feed(0.34);
          } else if (FEV()) {
            o.got = true;
            beep(900, 300, 0.08, "square", 0.06);
            burst(o.x, o.y, PARTY, 14);
            pop("팡!", o.x, o.y, YEL, MID);
          } else if (inv <= 0) {
            o.got = true;
            life--;
            inv = HITT;
            shake = 1;
            bad();
            feat();
            pop("쿵!", px, cy - 50, BAD, MID);
            if (life <= 0) return end();
          }
        }
      }
      ob = ob.filter((o) => o.y > -50 && !o.got);
    },
    /* 그림은 피그마 '남산과 한강 · 도심 전경'(그림/케이블카_원본/make.js). 하늘에서 시작해 600m에 한강까지 내려옴. 130~180m 노을, 290~340m 밤. 케이블카는 끝없는 남산과 같은 그림 */
    draw() {
      const m = d / 26,
        e = clamp((m - 200) / 50, 0, 1),
        n = clamp((m - 440) / 50, 0, 1),
        h = 666 * DOT,
        top = -Math.max(0, h - VH) * Math.min(1, m / 600),
        B = TOP + 190,
        cx = clamp(px, 49, W - 49); /* 양 끝에서 그림이 안 잘리게 */
      const lay = (im, al) => {
        if (al <= 0 || !im.naturalWidth) return;
        x.globalAlpha = al;
        snap((z) => x.drawImage(bigOf(im, z), 0, Math.round(top * z)));
        x.globalAlpha = 1;
      };
      x.fillStyle = "#529aeb";
      x.fillRect(0, 0, W, VH);
      if (e < 1) lay(IM.cbDay, 1);
      if (n < 1) lay(IM.cbEve, e);
      lay(IM.cbNight, n);
      /* 별 : 밤하늘에서 반짝 */
      if (n)
        for (let i = 0; i < 26; i++) {
          const u = (i * 73 + 11) % 213,
            v = ((i * 47) % 255) + top / DOT;
          if (v > 0 && Math.sin(T * 2 + i * 1.7) > -0.3) {
            x.globalAlpha = n * (0.4 + 0.4 * Math.sin(T * 2 + i * 1.7));
            dt2(u, v, 1, 1, "#e8ecff");
          }
        }
      x.globalAlpha = 1;
      /* 위로 스쳐 가는 바람 : 내려가는 느낌 */
      for (let i = 0; i < (FEV() ? 16 : 9); i++) {
        const q = VH / DOT + 30,
          v = q - (((d * (1.1 + (i % 3) * 0.35)) / DOT + i * 71) % q) - 15,
          u = (i * 53 + Math.floor(((d * (1.1 + (i % 3) * 0.35)) / DOT + i * 71) / q) * 37) % 213;
        x.globalAlpha = FEV() ? 0.8 : 0.45;
        dt2(u, v, 1, FEV() ? 18 : 7 + (i % 3) * 4, FEV() ? "#fff0a0" : "#ffffff");
      }
      x.globalAlpha = 1;
      /* 줄 : 도트 계단으로 기울어짐 */
      {
        const y1 = Math.round((B - 61 * DOT) / DOT);
        for (let v = 0; v < y1; v++)
          (dt2((W / 2 + ((cx - W / 2) * v) / y1) / DOT - 1, v, 2, 1, "#dfe6ff"),
            dt2((W / 2 + ((cx - W / 2) * v) / y1) / DOT + 1, v, 1, 1, "#7d88ad"));
      }
      for (const o of ob) {
        if (o.k === "bird") at(o.x, o.y, () => bird(T, o.vx > 0));
        else if (o.k === "fish") pix("fish", o.x, o.y);
        else if (o.k === "ball")
          sheetAt(
            IM.cbObj,
            [169, 25, 48],
            o.x + Math.round(Math.sin(T * 2 + o.x) * 1.5) * DOT,
            o.y + 35 * DOT,
          );
        else sheetAt(IM.cbObj, [Math.sin(T * 7 + o.x) > 0.75 ? 114 : 59, 54, 42], o.x, o.y + 26 * DOT);
      }
      rideA(() => {
        if (FEV()) sheetAt(IM.cbObj, [0, 58, 62], cx, B);
        else sheetAt(IM.nmObj, [700, 58, 62], cx, B);
        x.save();
        x.beginPath();
        x.rect(cx - 22 * DOT, B - 43 * DOT, 44 * DOT, 21 * DOT);
        x.clip();
        cocoAt(cx, B - 13, CAT2, 1, 1, 0, FEV() ? 6 : -1, 1);
        x.restore();
        if (FEV())
          for (let i = 0; i < 8; i++) {
            const g = (i / 8) * Math.PI * 2 + T * 2,
              r = 36 + Math.sin(T * 9 + i * 2) * 4,
              u = cx / DOT + Math.cos(g) * r,
              v = B / DOT - 27 + Math.sin(g) * r * 0.85;
            dt2(u - 1, v, 3, 1, i % 2 ? "#fff6c8" : "#ffd23a");
            dt2(u, v - 1, 1, 3, i % 2 ? "#fff6c8" : "#ffd23a");
          }
      });
    },
    top() {
      hearts(life);
    },
  });
}
