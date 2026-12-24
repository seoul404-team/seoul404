Object.assign(IM, {
  nmDay: img("@media/nmDay.webp@"),
  nmEve: img("@media/nmEve.webp@"),
  nmMaple: img("@media/nmMaple.webp@"),
  nmNight: img("@media/nmNight.webp@"),
  nmObj: img("@media/nmObj.webp@"),
});
/* 11. 끝없는 남산 */
{
  const PW = 96,
    PX = 20,
    GOAL = 480,
    GOALPX = GOAL * PX,
    GR = 1500,
    JUMP = -760;
  /* 그림은 피그마 '끝 없는 남산'(그림/남산_원본/make.js로 만듦). 조각 자리 [왼쪽, 폭, 높이], 1도트 = DOT */
  const NB = {
      roof0: [0, 56, 17],
      roof1: [57, 56, 17],
      roof2: [114, 56, 17],
      roof3: [171, 56, 17],
      cloud0: [228, 56, 17],
      cloud1: [285, 56, 17],
      dalg0: [342, 56, 14],
      dalg1: [399, 56, 14],
      drum: [456, 34, 18],
      fish: [491, 36, 21],
      pg0: [528, 42, 42],
      pg1: [571, 42, 42],
      pg2: [614, 42, 42],
      pg3: [657, 42, 42],
      car: [700, 58, 62],
      wall: [759, 215, 15],
    },
    nob = (k, a, b, fl) => sheetAt(IM.nmObj, NB[k], a, b, fl);
  let s;
  /* 상태 */
  function reset() {
    s = {
      x: W / 2,
      y: -20,
      vx: 0,
      vy: JUMP,
      face: 1,
      sq: 0,
      cam: 0,
      top: 0,
      fly: 0,
      fish: 0,
      dead: false,
      won: false,
      hadBest: options.bestScore ?? 0,
      past: false,
      t: 0,
      P: [],
      B: [],
      F: [],
      fx: [],
      txt: [],
      genY: 0,
      lastBird: 0,
      zone: -1,
      seen: {},
    };
    s.cam = -(H - 84);
    s.P.push({ x: W / 2 - W / 2, y: 0, w: W, k: "ground" });
    gen();
  }
  function gen() {
    while (s.genY > s.cam - 260) {
      const h = -s.genY,
        easy = h < 2000,
        d = easy ? 0 : Math.min(1, (h - 2000) / 20000);
      const gap = easy ? rnd(60, 76) : rnd(64 + 34 * d, 80 + 44 * d);
      s.genY -= gap;
      const y = s.genY,
        w = PW,
        px = rnd(4, W - w - 4);
      const mv = !easy && h > 2600 && Math.random() < 0.06 + 0.3 * d;
      const p = {
        x: px,
        y,
        w,
        k: mv || h > GOALPX ? "cloud" : "roof",
        vx: mv ? rnd(45, 75 + 55 * d) * (Math.random() < 0.5 ? -1 : 1) : 0,
        shake: 0,
        c: Math.floor(Math.random() * 4),
      };
      if (!mv && !easy && Math.random() < 0.09) p.drum = true;
      s.P.push(p);
      if (!p.drum && Math.random() < 0.2) s.F.push({ x: rnd(24, W - 24), y: y - rnd(45, 75) });
      if (h > 3000 && Math.random() < 0.12 + 0.2 * d) {
        const cx = px > W / 2 ? rnd(4, W / 2 - w - 8) : rnd(W / 2 + 8, W - w - 4);
        s.P.push({
          x: Math.max(4, Math.min(W - PW - 4, cx)),
          y: y + gap * 0.45,
          w: PW,
          k: "dalgona",
          vx: 0,
          c: 0,
        });
      }
      if (h > 5000 && h - s.lastBird > rnd(1700, 2500) - 400 * d) {
        s.lastBird = h;
        s.B.push({
          x: rnd(40, W - 40),
          y: y - gap * 0.5,
          vx: rnd(40, 60 + 30 * d) * (Math.random() < 0.5 ? -1 : 1),
          t: rnd(0, 6),
        });
      }
    }
  }
  const say = (t, x, y, c = "#ffe05c") => s.txt.push({ t, x, y, c, l: 1 });
  function burst(px, py, c, n = 10) {
    for (let i = 0; i < n; i++)
      s.fx.push({
        x: px,
        y: py,
        vx: rnd(-150, 150),
        vy: rnd(-220, 40),
        l: rnd(0.35, 0.8),
        c: Array.isArray(c) ? c[i % c.length] : c,
      });
  }
  const ZONES = [
    [0, "남산 숲길"],
    [160, "노을 지는 남산"],
    [320, "남산의 밤"],
    [440, "거의 다 왔어!"],
  ];

  function step(dt) {
    s.t += dt;
    const dir = (key[1] ? 1 : 0) - (key[0] ? 1 : 0);
    if (!s.dead) {
      s.vx += dir * 2300 * dt;
      if (!dir || Math.sign(dir) !== Math.sign(s.vx)) s.vx *= Math.exp(-9 * dt);
      s.vx = Math.max(-310, Math.min(310, s.vx));
      if (dir) s.face = dir;
    }
    const py = s.y;
    if (s.fly > 0) {
      s.fly -= dt;
      s.vy = -860;
      if (s.fly <= 0) s.vy = -700;
    } else s.vy = Math.min(s.vy + GR * dt, 950);
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.x < -16) s.x = W + 16;
    if (s.x > W + 16) s.x = -16;
    s.sq = Math.max(0, s.sq - dt * 5);

    for (const p of s.P) {
      if (p.vx) {
        p.x += p.vx * dt;
        if (p.x < 2 || p.x + p.w > W - 2) {
          p.vx *= -1;
          p.x = Math.max(2, Math.min(W - 2 - p.w, p.x));
        }
      }
      if (p.gone !== undefined) p.gone += dt;
    }
    if (!s.dead && s.vy > 0 && s.fly <= 0) {
      for (const p of s.P) {
        if (p.gone !== undefined || py > p.y + 2 || s.y < p.y || s.x < p.x - 13 || s.x > p.x + p.w + 13)
          continue;
        s.y = p.y;
        s.sq = 1;
        if (p.drum && Math.abs(s.x - p.x - p.w / 2) < 32) {
          s.vy = -1260;
          beep(180, 900, 0.3, "square", 0.07);
          say("덩!", s.x, s.y - 50);
          burst(s.x, s.y, ["#ff5c5c", "#4d8bff", "#ffe05c"], 14);
        } else {
          s.vy = JUMP;
          beep(330, 620, 0.1);
        }
        if (p.k === "dalgona") {
          p.gone = 0;
          burst(s.x, s.y, "#e8a53a", 12);
          beep(160, 70, 0.15, "sawtooth");
        } else burst(s.x, s.y, "#ffffff55", 4);
        break;
      }
    }
    for (const b of s.B) {
      b.t += dt;
      if (b.hit) {
        b.vy = (b.vy || 0) + 1400 * dt;
        b.y += b.vy * dt;
        continue;
      }
      b.x += b.vx * dt;
      if (b.x < 18 || b.x > W - 18) {
        b.vx *= -1;
        b.x = Math.max(18, Math.min(W - 18, b.x));
      }
      const by = b.y + Math.sin(b.t * 3) * 6;
      if (!s.dead && Math.abs(b.x - s.x) < 24 && s.y > by - 10 && s.y - 40 < by + 6) {
        /* 옆 판정은 좁게 */
        if (s.fly > 0) {
          b.hit = true;
          burst(b.x, by, "#b9c2dd", 12);
        } else if (s.vy > 0 && s.y < by + 26) {
          b.hit = true;
          /* 위에서 밟기는 넉넉하게 */ s.vy = -960;
          s.sq = 1;
          s.fish = Math.min(5, s.fish + 1);
          burst(b.x, by, "#b9c2dd", 14);
          say("구구! 붕어빵 +1", s.x, s.y - 60);
          beep(500, 1100, 0.16);
          cable();
        } else {
          s.dead = true;
          s.vy = -300;
          burst(s.x, s.y - 30, ["#b9c2dd", "#8cdb3c"], 16);
          say("앗!", s.x, s.y - 60, "#ff8a80");
          beep(300, 70, 0.4, "sawtooth", 0.07);
        }
      }
    }
    if (!s.dead)
      for (const f of s.F) {
        if (!f.got && Math.abs(f.x - s.x) < 29 && f.y > s.y - 72 && f.y < s.y + 10) {
          f.got = true;
          s.fish++;
          beep(880, 1320, 0.12, "triangle", 0.09);
          burst(f.x, f.y, "#ffcf6b", 8);
          cable();
        }
      }
    for (const f of s.fx) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 500 * dt;
      f.l -= dt;
    }
    for (const t of s.txt) {
      t.y -= 45 * dt;
      t.l -= dt * 0.8;
    }
    s.cam = Math.min(s.cam, s.y - (H - 330));
    s.top = Math.max(s.top, -s.y);
    gen();
    const vis = (v) => v.y > s.cam + 60 && v.y < s.cam + H * 0.7,
      tell = (k, t, v) => {
        if (s.seen[k]) return;
        s.seen[k] = 1;
        s.txt.push({ t, x: v.x + (v.w || 0) / 2, y: v.y - 30, c: "#8bf0e0", l: 2.6 });
      };
    for (const p of s.P) {
      if (!vis(p)) continue;
      if (p.k === "dalgona") tell("d", "달고나 발판: 밟으면 부서져요!", p);
      else if (p.vx) tell("c", "구름 발판: 옆으로 움직여요", p);
      if (p.drum) tell("j", "장구: 밟으면 높이 튀어요!", p);
    }
    for (const f of s.F)
      if (vis(f)) {
        tell("f", "붕어빵 5개 = 케이블카 출동!", f);
        break;
      }
    for (const b of s.B)
      if (vis(b)) {
        tell("b", "비둘기: 위에서 밟으면 OK, 옆은 위험!", b);
        break;
      }
    const low = s.cam + VH + 80;
    s.P = s.P.filter((p) => p.y < low && !(p.gone > 0.5));
    s.B = s.B.filter((b) => b.y < low);
    s.F = s.F.filter((f) => f.y < low && !f.got);
    s.fx = s.fx.filter((f) => f.l > 0);
    s.txt = s.txt.filter((t) => t.l > 0);
    const m = Math.floor(s.top / PX);
    let z = 0;
    ZONES.forEach((v, i) => {
      if (m >= v[0]) z = i;
    });
    if (z !== s.zone && m < GOAL) {
      s.zone = z;
      s.banner = { t: ZONES[z][1], l: 1.6 };
    }
    if (!s.won && m >= GOAL) {
      s.won = true;
      s.banner = { t: "남산타워 격파!", l: 3 };
      burst(s.x, s.y - 40, ["#ff5c5c", "#ffe05c", "#8cdb3c", "#6db3ff"], 70);
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, f, 0.18, "square", 0.06), i * 110));
    }
    if (!s.past && s.hadBest > 0 && m > s.hadBest) {
      s.past = true;
      say("신기록!", s.x, s.y - 70, "#8bf0e0");
      beep(700, 1400, 0.25, "triangle", 0.09);
    }
    if (s.banner && (s.banner.l -= dt) <= 0) s.banner = null;
    S = m;
    if (s.y > s.cam + VH + 70) {
      s.saved = (s.saved || 0) + 1;
      bad();
      shake = 0.8;
      if (s.saved < 3) {
        s.dead = false;
        s.x = W / 2;
        s.vx = 0;
        s.y = s.cam + H - 10;
        s.fly = 1.1;
        say("케이블카가 구해줬다! (" + (3 - s.saved) + "번 남음)", W / 2, s.y - 150);
        beep(220, 880, 0.6, "triangle", 0.1);
      } else {
        s.dead = false;
        s.x = clamp(s.x, 30, W - 30);
        s.y = s.cam + VH - 8;
        s.vy = 0;
        end();
      }
    }
  }
  function cable() {
    if (s.fish < 5 || s.fly > 0) return;
    s.fish = 0;
    s.fly = 1.8;
    say("케이블카 출동!", W / 2, s.y - 110);
    beep(220, 880, 0.6, "triangle", 0.1);
  }
  /* 그리기 */
  const starAt = (i) => [(i * 97.3) % W, (i * 61.7) % 600, 1 + (i % 3) * 0.6];
  function draw() {
    const climb = Math.max(0, -(s.cam + H - 84)),
      m = climb / PX,
      b0 = VH - 466 * DOT,
      sky = Math.min(1, Math.max(0, (climb - GOALPX) / 4000));
    /* 배경은 화면 아래에 맞춰 시작해서 천천히 내려감. 480m에 타워 꼭대기(115줄)가 포포 높이에 오고, 그 위로는 더 빨리 멀어짐 */
    const top = b0 + (310 - b0 - 115 * DOT) * Math.min(1, climb / GOALPX) + Math.max(0, climb - GOALPX) * 0.2;
    /* 낮, 저녁, 밤 : 235m와 475m 앞뒤 25m 동안 섞어서 바꿈. c = 그림 맨 위 하늘색 */
    const lay = (im, c, al) => {
      if (al <= 0) return;
      x.globalAlpha = al;
      x.fillStyle = c;
      x.fillRect(0, 0, W, VH);
      if (im.naturalWidth && top < VH) snap((z) => x.drawImage(bigOf(im, z), 0, Math.round(top * z)));
      x.globalAlpha = 1;
    };
    const e = clamp((m - 210) / 50, 0, 1),
      n = clamp((m - 450) / 50, 0, 1);
    if (e < 1) lay(IM.nmDay, "#529aeb", 1);
    if (n < 1) lay(IM.nmEve, "#98abf6", e);
    lay(IM.nmNight, "#21213b", n);
    if (sky) {
      x.globalAlpha = sky;
      x.fillStyle = "#0b0b1c";
      x.fillRect(0, 0, W, VH);
      x.globalAlpha = 1;
    }
    if (n) {
      x.fillStyle = "#fff";
      for (let i = 0; i < 70; i++) {
        const [a, b, r] = starAt(i),
          yy = (b + climb * 0.06) % 600;
        if (yy < top + 40) {
          x.globalAlpha = n * (0.25 + 0.6 * sky);
          const q = DOT * (r > 2 ? 2 : 1);
          x.fillRect(Math.round(a / DOT) * DOT, Math.round(yy / DOT) * DOT, q, q);
        }
      }
      x.globalAlpha = 1;
    }
    /* 단풍 가지 : 시작할 때만 보이고 왼쪽 위로 빠짐 */
    if (climb < 520 && IM.nmMaple.naturalWidth)
      snap((z) =>
        x.drawImage(
          bigOf(IM.nmMaple, z),
          -Math.round(climb * 0.5 * z),
          Math.round((Math.max(0, b0) - climb * 0.15) * z),
        ),
      );

    x.save();
    x.translate(0, -s.cam);
    const line = (h, t, c) => {
      const y = -h * PX;
      if (y < s.cam - 5 || y > s.cam + VH) return;
      x.strokeStyle = c;
      x.lineWidth = 2;
      x.setLineDash([8, 7]);
      x.beginPath();
      x.moveTo(0, y);
      x.lineTo(W, y);
      x.stroke();
      x.setLineDash([]);
      setF(14);
      x.textAlign = "right";
      x.lineWidth = 5;
      x.lineJoin = "round";
      x.strokeStyle = INK;
      x.strokeText(t, W - 8, y - 6);
      x.fillStyle = c;
      x.fillText(t, W - 8, y - 6);
    };
    if (s.hadBest) line(s.hadBest, "최고 기록 " + s.hadBest + "m", "#8bf0e0");
    line(GOAL, "남산타워 480m", "#ffe05c");
    for (const p of s.P) {
      if (p.k === "ground") {
        nob("wall", W / 2, 14 * DOT);
        continue;
      }
      const a = p.x + p.w / 2;
      if (p.k === "dalgona") {
        x.globalAlpha = p.gone === undefined ? 1 : Math.max(0, 1 - p.gone * 2);
        nob(p.gone === undefined ? "dalg0" : "dalg1", a, p.y + (p.gone || 0) * 160 + 13 * DOT);
        x.globalAlpha = 1;
      } else if (p.k === "roof") nob("roof" + p.c, a, p.y + 14 * DOT);
      else nob(p.y < -320 * PX && p.c < 2 ? "cloud1" : "cloud0", a, p.y + 15 * DOT);
      if (p.drum) nob("drum", a, p.y + DOT);
    }
    for (const f of s.F) pix("fish", f.x, f.y + Math.sin(s.t * 4 + f.x) * 3);
    for (const b of s.B) at(b.x, b.y + Math.sin(b.t * 3) * 6, () => bird(b.t, b.vx > 0), 1, b.hit ? -1 : 1);
    const ch = CAT2; /* 배경 도트와 같은 크기. 올라갈 때 늘리면 도트가 길쭉해져서 착지할 때만 찌그러짐 */
    const body = (off) => {
      const q = s.sq * 0.22;
      at(
        s.x + off,
        s.y + (s.fly > 0 ? -2 : 0),
        () => {
          if (s.dead) x.rotate(s.t * 9);
          cocoAt(0, 0, ch, 1, 1, 0, s.dead ? 5 : s.vy < -250 ? 2 : -1, 1);
        },
        s.face * (1 + q),
        1 - q,
      );
    };
    if (s.fly > 0 && mode !== "over") {
      x.fillStyle = "#dfe6ff";
      x.fillRect(s.x - DOT, s.y - 700, 2 * DOT, 610);
      nob("car", s.x, s.y + 6 * DOT);
      x.save();
      x.beginPath();
      x.rect(s.x - 36, s.y - 60, 72, 34);
      x.clip();
      cocoAt(s.x, s.y + 4, ch, 1, 1, 0, 6, 1);
      x.restore();
    } else {
      body(0);
      if (s.x < 26) body(W + 32);
      if (s.x > W - 26) body(-W - 32);
    }
    for (const f of s.fx) {
      x.fillStyle = f.c;
      x.fillRect(Math.round(f.x / DOT - 1) * DOT, Math.round(f.y / DOT - 1) * DOT, 2 * DOT, 2 * DOT);
    }
    x.textAlign = "center";
    x.lineJoin = "round";
    for (const t of s.txt) {
      x.globalAlpha = Math.min(1, t.l * 2);
      setF(20);
      x.lineWidth = 5;
      x.strokeStyle = INK;
      const hw = x.measureText(t.t).width / 2 + 8,
        tx = clamp(t.x, hw, W - hw);
      x.strokeText(t.t, tx, t.y);
      x.fillStyle = t.c;
      x.fillText(t.t, tx, t.y);
    }
    x.globalAlpha = 1;
    x.restore();

    if (s.banner) {
      x.globalAlpha = Math.min(1, s.banner.l * 2);
      setF(28);
      x.textAlign = "center";
      x.lineWidth = 7;
      x.strokeStyle = INK;
      x.strokeText(s.banner.t, W / 2, 116);
      x.fillStyle = "#ffe05c";
      x.fillText(s.banner.t, W / 2, 116);
      x.globalAlpha = 1;
    }
  }

  games.push({
    instructions: {
      g: "남산 계단을 끝없이 올라가요",
      m: "화면 왼쪽·오른쪽을 눌러 움직여요. 점프는 저절로 해요",
      pc: "← → 로 움직여요. 점프는 저절로 해요",
      w: "떨어지면 하트가 줄어요. 3개를 다 쓰면 끝!",
    },
    id: "namsan",
    noFast: true,
    title: "끝없는 남산",
    bg: "#1e2a66",
    goal: 300,
    unit: "m",
    side: true,
    hint: "낮 → 노을 → 밤 → 우주!",
    how: "처음 보는 발판은 이름이 떠요",
    pad: LR,
    coach: {
      steps: [
        {
          t: "← →를 누르면 옆으로 움직여요",
          pt: "양옆을 누르면 옆으로 움직여요",
          s: "점프는 저절로 해요. 직접 눌러 봐요",
          pc: "점프는 저절로 해요. ← → 키를 눌러도 돼요",
          holes: () => coSides({ x: W / 2 - 125, y: H - 330, w: 250, h: 246 }),
          act(k) {
            s.face = k ? 1 : -1;
            s.to = clamp(s.x + s.face * 80, 40, W - 40);
          },
        },
        coGoal("하트를 지키며 높이 올라가면 별을 받아요", "발판을 밟고 올라가요. 떨어지면 하트가 줄어요"),
      ],
      move(dt) {
        s.vy += GR * dt;
        s.y += s.vy * dt;
        if (s.y >= -20) {
          s.y = -20;
          s.vy = JUMP;
        }
        if (s.to != null) s.x += (s.to - s.x) * Math.min(1, dt * 9);
      },
    },
    init: reset,
    step,
    draw,
    top() {
      hearts(3 - (s.saved || 0));
      for (let i = 0; i < 5; i++) {
        x.globalAlpha = i < s.fish ? 1 : 0.35;
        pix("fish", 22 + i * 23, 84);
      }
      x.globalAlpha = 1;
    },
  });
}
