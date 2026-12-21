/* 망원시장 떡 썰기 */
{
  let it, tr, nx, life, combo;
  const FD = [
    ["떡", "#fff3e0"],
    ["김밥", "#1d2b22"],
    ["순대", "#5a2a2a"],
    ["어묵", "#e8b04a"],
  ];
  games.push({
    instructions: {
      g: "튀어 오르는 시장 재료를 잘라요",
      m: "손가락으로 쓱 그어서 잘라요",
      pc: "마우스를 누른 채 쓱 그어서 잘라요",
      w: "빨간 고추를 자르거나 재료를 놓치면 하트가 줄어요",
      f: "drag",
    },
    id: "mg.slice",
    title: "시장 재료 다듬기",
    sub: "손가락으로 쓱쓱 잘라요",
    hd: "#ffb3c7",
    bg: "#86294f",
    goal: 600,
    unit: "점",
    hint: "날아오는 음식을 쓱 그어서 잘라요. 고추는 피해요!",
    how: "화면을 손가락으로 쓱 그으면 잘려요",
    help: "시장 재료가 위로 튀어 올라요.\n손가락으로 쓱 그어서 잘라요.\n빨간 고추를 자르면 매워요! 음식을 놓쳐도 하트가 줄어요.",
    tips: [
      "망원시장에서는 떡볶이, 김밥, 순대를 함께 팔아요.",
      "시장 떡볶이는 오뎅 국물을 무료로 주는 곳이 많아요.",
    ],
    pad: [],
    init() {
      it = [];
      tr = [];
      nx = 0.6;
      life = 3;
      combo = 0;
      this.hd = null;
    },
    down(a, b) {
      this.hd = [a, b];
      tr = [[a, b, 0]];
      this.cut(a, b, a + 0.1, b);
    },
    move(a, b) {
      if (!this.hd) return;
      const p = this.hd;
      this.hd = [a, b];
      tr.push([a, b, 0]);
      this.cut(p[0], p[1], a, b);
    },
    up() {
      this.hd = null;
      tr = [];
      combo = 0;
    },
    hd: null,
    cut(a, b, c, d) {
      for (const o of it) {
        if (o.cut) continue;
        const dx = c - a,
          dy = d - b,
          l = dx * dx + dy * dy || 1,
          t = clamp(((o.x - a) * dx + (o.y - b) * dy) / l, 0, 1),
          px = a + dx * t,
          py = b + dy * t;
        if (Math.hypot(o.x - px, o.y - py) < o.r) {
          o.cut = 1;
          o.ang = Math.atan2(dy, dx);
          if (o.k < 0) {
            life--;
            shake = 1;
            bad();
            pop("으악 매워!", o.x, o.y - 30, "#ff5c5c", 30);
            if (life <= 0) end();
          } else {
            combo++;
            add(20 + Math.min(40, combo * 5));
            beep(800, 1400, 0.06, "triangle", 0.07);
            burst(o.x, o.y, [FD[o.k][1], "#fff"], 10);
            if (combo > 2) pop(combo + "콤보!", o.x, o.y - 30, YEL, 24);
          }
        }
      }
    },
    step(dt) {
      if ((nx -= dt) <= 0) {
        nx = Math.max(0.45, 1.1 - T * 0.008) * rnd(0.7, 1.2);
        const n = T > 15 && Math.random() < 0.4 ? 2 : 1;
        for (let i = 0; i < n; i++)
          it.push({
            x: rnd(60, W - 60),
            y: H + 30,
            vx: rnd(-60, 60),
            vy: -Math.sqrt(1800 * H * rnd(0.55, 0.75)),
            k: Math.random() < 0.15 ? -1 : Math.floor(Math.random() * 4),
            r: 26,
            rot: 0,
            vr: rnd(-4, 4),
          });
      }
      for (const o of it) {
        o.vy += 900 * dt;
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.rot += o.vr * dt;
        if (!o.cut && !o.gone && o.vy > 0 && o.y > H + 20) {
          o.gone = 1;
          if (o.k >= 0) {
            life--;
            combo = 0;
            bad();
            pop("놓쳤어요!", clamp(o.x, 60, W - 60), H - 60, "#ff8a80", 22);
            if (life <= 0) return end();
          }
        }
      }
      if (this.hd) this.cut(this.hd[0], this.hd[1], this.hd[0] + 0.1, this.hd[1]);
      it = it.filter((o) => o.y < H + 60 || o.vy < 0);
      for (const p of tr) p[2] += dt;
      tr = tr.filter((p) => p[2] < 0.15);
    },
    food(k, half) {
      if (k < 0) {
        path("M-8-20Q14-10 6 22Q-2 26-6 14Q-14-6-8-20Z", "#e2322e", INK, 3);
        path("M-8-20L-12-28", null, "#3f9a2c", 4);
        return;
      }
      const c = FD[k][1];
      if (k === 0) rr(-26, -11, 52, 22, 10, c, INK, 3);
      else if (k === 1) {
        ell(0, 0, 22, 22, c, INK, 3);
        ell(0, 0, 17, 17, "#fff");
        ell(-5, -4, 5, 5, "#ffb52e");
        ell(6, 2, 5, 5, "#e2453c");
        ell(-2, 7, 4, 4, "#4fa83c");
      } else if (k === 2) rr(-28, -10, 56, 20, 10, c, INK, 3);
      else {
        rr(-24, -14, 48, 28, 6, c, INK, 3);
        path("M-18-4H18M-18 6H18", null, "#b5803a", 2);
      }
    },
    draw() {
      bgc("#fff0e0", "#ffc9a8");
      for (let k = 0; k < 8; k++)
        path(`M${k * 46 - 8} ${TOP}h46v20q-23 18-46 0Z`, k % 2 ? "#fff" : "#e2453c", INK, 2);
      rr(20, H - 70, W - 40, 50, 10, "#c98f52", INK, 3);
      for (const o of it) {
        if (o.cut) {
          for (const s of [-1, 1])
            at(
              o.x + s * Math.cos(o.ang + 1.57) * 14 * (1 + (o.vy > 0 ? o.vy / 300 : 0)),
              o.y + s * Math.sin(o.ang + 1.57) * 14,
              () => {
                x.save();
                x.beginPath();
                x.rect(-40, s < 0 ? -40 : 0, 80, 40);
                x.clip();
                this.food(o.k);
                x.restore();
              },
              1,
              1,
              o.rot,
            );
        } else at(o.x, o.y, () => this.food(o.k), 1, 1, o.rot);
      }
      if (tr.length > 1) {
        x.strokeStyle = "rgb(255 255 255/.9)";
        x.lineWidth = 6;
        x.lineCap = "round";
        x.beginPath();
        tr.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
        x.stroke();
      }
    },
    top() {
      sitPopo(44, H - 6, 58);
      hearts(life);
    },
  });
}
