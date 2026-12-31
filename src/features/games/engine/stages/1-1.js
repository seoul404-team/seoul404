Object.assign(IM, {
  nmDay: img("@media/nmDay.webp@"),
  nmEve: img("@media/nmEve.webp@"),
  nmMaple: img("@media/nmMaple.webp@"),
  nmNight: img("@media/nmNight.webp@"),
  nmSky: img("@media/nmSky.webp@"),
  nmOrbit: img("@media/nmOrbit.webp@"),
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
      charge: 0,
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
      // 타워까지는 기존 경로를 유지한다. 지구 궤도까지 빠르게, 이후에는 완만하게 조인다.
      const m = h / PX;
      const pressure = 0.72 * clamp((m - GOAL) / (ORBIT - GOAL), 0, 1)
        + 0.28 * clamp((m - ORBIT) / (4 * SPAN), 0, 1);
      // 기본 점프의 상승폭은 약 189. 최대 간격 148에서도 다음 발판에 닿는다.
      const gap = easy ? rnd(60, 76) : rnd(64 + 34 * d, 80 + 44 * d) + 24 * pressure;
      s.genY -= gap;
      const y = s.genY,
        w = PW - Math.round(32 * pressure),
        px = rnd(4, W - w - 4);
      const mv = !easy && h > 2600 && Math.random() < 0.06 + 0.3 * d + 0.36 * pressure;
      const p = {
        x: px,
        y,
        w,
        k: mv || aboveTower(y) ? "cloud" : "roof",
        vx: mv ? rnd(45 + 165 * pressure, 75 + 55 * d + 160 * pressure) * (Math.random() < 0.5 ? -1 : 1) : 0,
        shake: 0,
        c: Math.floor(Math.random() * 4),
      };
      if (!mv && !easy && Math.random() < 0.09) p.drum = true;
      s.P.push(p);
      if (!p.drum && Math.random() < 0.2) s.F.push({ x: rnd(24, W - 24), y: y - rnd(45, 75) });
      if (h > 3000 && Math.random() < 0.12 + 0.2 * d - 0.18 * pressure) {
        const cx = px > W / 2 ? rnd(4, W / 2 - w - 8) : rnd(W / 2 + 8, W - w - 4);
        s.P.push({
          x: Math.max(4, Math.min(W - w - 4, cx)),
          y: y + gap * 0.45,
          w,
          k: "fragile",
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
  const say = (t, x, y, c = "#ffe05c") => s.txt.push({ t: tr(t), x, y, c, l: 1 });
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
  // 높이는 게임 기록(m). 고도별 배경과 착지할 물체를 같은 경계에서 교체한다.
  const SPAN = 400;
  const ORBIT = GOAL + 2 * SPAN;
  // 두 번째 값은 nmOrbit 원화의 칸 번호다. 지구 궤도 다음부터 여섯 장을 순환한다.
  const SKY_ZONES = [
    ["서울 상공", 2],
    ["성층권", 3],
    ["지구 궤도", 4],
    ["우주정거장", 6],
    ["달 기지", 7],
    ["화성 협곡", 8],
    ["토성의 고리", 9],
    ["은하수", 5],
    ["얼음 행성", 10],
  ];
  function zoneAt(m) {
    if (m < 220) return { start: 0, end: 220, name: "남산 자락", scene: 0 };
    if (m < GOAL) return { start: 220, end: GOAL, name: "노을 전망대", scene: 1 };
    const leg = Math.floor((m - GOAL) / SPAN);
    const start = GOAL + leg * SPAN;
    const repeat = SKY_ZONES.length - 3;
    const index = leg < 3 ? leg : 3 + ((leg - 3) % repeat);
    const [name, scene] = SKY_ZONES[index];
    const lap = leg < SKY_ZONES.length ? 0 : 1 + Math.floor((leg - 3) / repeat);
    // 첫 정거장 아래는 지구 궤도, 두 번째부터는 얼음 행성이다.
    const link = index === 3 && lap ? SKY_ZONES.length - 1 : index - 1;
    return { start, end: start + SPAN, name, scene, lap, link };
  }
  const altitude = (y) => -y / PX;
  const rideName = () => Math.max(s.top, -s.y) >= GOALPX ? "로켓" : "케이블카";
  const inSpace = (y) => altitude(y) >= ORBIT;
  const aboveTower = (y) => altitude(y) >= GOAL;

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
          say(aboveTower(p.y) ? "점화!" : "덩!", s.x, s.y - 50);
          burst(s.x, s.y, ["#ff5c5c", "#4d8bff", "#ffe05c"], 14);
        } else {
          s.vy = JUMP;
          beep(330, 620, 0.1);
        }
        if (p.k === "fragile") {
          p.gone = 0;
          burst(s.x, s.y, aboveTower(p.y) ? "#acefff" : "#e8a53a", 12);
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
          feat();
          s.sq = 1;
          s.charge = Math.min(5, s.charge + 1);
          burst(b.x, by, "#b9c2dd", 14);
          say(aboveTower(b.y) ? "붕어빵 +1" : "구구! 붕어빵 +1", s.x, s.y - 60);
          beep(500, 1100, 0.16);
          launch();
        } else {
          s.dead = true;
          s.vy = -300;
          burst(s.x, s.y - 30, ["#b9c2dd", "#8cdb3c"], 16);
          say("앗!", s.x, s.y - 60, BAD);
          beep(300, 70, 0.4, "sawtooth", 0.07);
        }
      }
    }
    if (!s.dead)
      for (const f of s.F) {
        if (!f.got && Math.abs(f.x - s.x) < 29 && f.y > s.y - 72 && f.y < s.y + 10) {
          f.got = true;
          s.charge++;
          beep(880, 1320, 0.12, "triangle", 0.09);
          burst(f.x, f.y, "#ffcf6b", 8);
          launch();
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
        s.txt.push({ t: tr(t), x: v.x + (v.w || 0) / 2, y: v.y - 30, c: "#fff", l: 2.6 });
      };
    for (const p of s.P) {
      if (!vis(p)) continue;
      if (p.k === "fragile") {
        if (aboveTower(p.y)) tell("glass", "금 간 유리는 한 번만!", p);
        else tell("d", "달고나는 밟으면 부서져요", p);
      } else if (p.vx) {
        if (inSpace(p.y)) tell("rail", "화살표 발판은 움직여요", p);
        else tell("c", "흰구름은 고정, 먹구름만 움직여요", p);
      }
      if (p.drum) {
        if (aboveTower(p.y)) tell("boost", "추진판으로 높이 점프!", p);
        else tell("j", "장구로 높이 점프!", p);
      }
    }
    for (const f of s.F) {
      if (!vis(f)) continue;
      if (aboveTower(f.y)) tell("rocket", "붕어빵 5개로 로켓 발사!", f);
      else tell("f", "붕어빵 5개로 케이블카 타기!", f);
    }
    for (const b of s.B) {
      if (!vis(b)) continue;
      if (aboveTower(b.y)) tell("bot", "드론은 위에서만 밟아요", b);
      else tell("b", "비둘기는 위에서만 밟아요", b);
    }
    const low = s.cam + VH + 80;
    s.P = s.P.filter((p) => p.y < low && !(p.gone > 0.5));
    s.B = s.B.filter((b) => b.y < low);
    s.F = s.F.filter((f) => f.y < low && !f.got);
    s.fx = s.fx.filter((f) => f.l > 0);
    s.txt = s.txt.filter((t) => t.l > 0);
    const m = Math.floor(s.top / PX);
    const zone = zoneAt(m);
    if (zone.start !== s.zone) {
      s.zone = zone.start;
      s.banner = { t: zone.name + (zone.lap ? " · " + zone.lap + "회차" : ""), l: 1.8 };
    }
    if (!s.won && m >= GOAL) {
      s.won = true;
      s.banner = { t: "남산타워 통과!", l: 3 };
      burst(s.x, s.y - 40, ["#ff5c5c", "#ffe05c", "#8cdb3c", "#6db3ff"], 70);
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, f, 0.18, "square", 0.06), i * 110));
    }
    if (!s.past && s.hadBest > 0 && m > s.hadBest) {
      s.past = true;
      say("신기록!", s.x, s.y - 70);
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
        say(rideName() + " 구조! 하트 " + (3 - s.saved) + "개 남음", W / 2, s.y - 150);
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
  function launch() {
    if (s.charge < 5 || s.fly > 0) return;
    s.charge = 0;
    s.fly = 1.8;
    say(rideName() + " 출동!", W / 2, s.y - 110);
    beep(220, 880, 0.6, "triangle", 0.1);
  }
  /* 그리기 */
  // nmOrbit의 첫 칸은 출발점 표지판, 다음 아홉 칸은 상공부터의 배경이다.
  const PANEL = 500;
  function sprite(u, v, w, h, cx, cy, scaleX = 1, image = IM.nmOrbit) {
    snap((z) => {
      const k = DOT * z;
      const width = Math.round(w * k * scaleX);
      const row = image === IM.nmOrbit ? 5 * PANEL + v : v;
      x.drawImage(image, u, row, w, h, Math.round(cx * z - width / 2),
        Math.round(cy * z - h * k / 2), width, Math.round(h * k));
    });
  }
  // 하늘 205도트가 원화 위로 이어지고, 정상에서는 송신탑 끝이 포포에 닿는다.
  const SKY = 205, MOUNTAIN = SKY + 466, LINK = 320;
  const dawn = (H - 330) / DOT - 115 - SKY;
  const fromGround = (330 - 84) / PX;
  const summitSpeed = 0.8;
  let hill;
  function makeHill() {
    const canvas = document.createElement("canvas");
    canvas.width = 215;
    canvas.height = MOUNTAIN;
    const g = canvas.getContext("2d", { willReadFrequently: true });
    g.imageSmoothingEnabled = false;
    const colors = [IM.nmDay, IM.nmEve, IM.nmNight].map(image => {
      if (image === IM.nmNight) {
        g.drawImage(IM.nmSky, 0, 0, 215, SKY, 0, 0, 215, SKY);
      } else {
        g.drawImage(image, 0, 0, 215, 1, 0, 0, 215, SKY);
      }
      g.drawImage(image, 0, SKY);
      return g.getImageData(0, 0, 215, MOUNTAIN);
    });
    return { canvas, g, pixels: g.createImageData(215, MOUNTAIN), colors };
  }

  // 세 원화는 구도가 같다. 구름·탑·숲의 좌표를 고정하고 위쪽부터
  // 고도에 맞춰 같은 위치의 픽셀 색만 낮 → 노을 → 밤으로 바꾼다.
  function hillside(m) {
    hill ??= makeHill();
    const light = clamp(Math.round(m) / GOAL, 0, 1);
    if (hill.light !== light) {
      const { pixels, colors, g } = hill;
      for (let y = 0; y < MOUNTAIN; y++) {
        // 정상까지의 비율로 색을 바꿔 구간이 길어져도 밤이 너무 일찍 오지 않게 한다.
        const phase = light - (y - SKY) / (MOUNTAIN - SKY) * 0.22;
        const night = phase >= 0.54;
        const t = clamp((phase - (night ? 0.54 : 0.22)) / 0.24, 0, 1);
        const a = colors[night ? 1 : 0].data, b = colors[night ? 2 : 1].data;
        const start = y * 215 * 4, end = start + 215 * 4;
        if (t === 0 || t === 1) {
          pixels.data.set((t ? b : a).subarray(start, end), start);
        } else {
          for (let i = start; i < end; i++) pixels.data[i] = a[i] + (b[i] - a[i]) * t;
        }
      }
      g.putImageData(pixels, 0, 0);
      hill.light = light;
    }
    return hill.canvas;
  }
  // 확대 높이를 고정해야 한 픽셀씩 스크롤할 때 별과 윤곽선이 흔들리지 않는다.
  function scaledHeight(height) {
    const k = cv.width / 215;
    return Math.round(height * k) / k;
  }
  function strip(image, u, v, height, y) {
    if (y * DOT >= VH || (y + height) * DOT < -up - DOT) return;
    snap(z => {
      const k = DOT * z;
      x.drawImage(image, u, v, 215, height, 0, Math.round(y * k + 1e-7), cv.width, Math.round(height * k));
    });
  }

  function mountain(y, m) {
    if (y * DOT >= VH) return;
    const landscape = hillside(m);
    strip(landscape, 0, 0, MOUNTAIN, y);
    // 세로로 긴 기기에서는 지면까지 숲 아래쪽을 연장한다.
    for (let tail = y + scaledHeight(MOUNTAIN); tail * DOT < VH; tail += scaledHeight(64)) {
      strip(landscape, 0, MOUNTAIN - 64, 64, tail);
    }
    // 표지판과 수풀까지만 읽는다. 지면은 drawGround가 충돌 위치에 따로 그린다.
    if (-s.cam - 82 * DOT < VH) {
      snap((z) => {
        const ground = Math.round(-s.cam * z);
        const height = Math.round(387 * DOT * z);
        x.drawImage(IM.nmOrbit, 0, 0, 215, 387, 0, ground - height, cv.width, height);
      });
    }
    const climb = -s.cam - (H - 84);
    if (climb < 520)
      snap((z) => x.drawImage(bigOf(IM.nmMaple, z), -Math.round(climb * 0.5 * z),
        Math.round((-up - climb * 0.15) * z)));
  }
  function scenery() {
    const m = (-s.cam - (H - 330)) / PX;
    const height = scaledHeight(PANEL);
    const span = height + scaledHeight(LINK);
    const panel = ({ scene: id, link }, y) => {
      const tile = id - 1;
      strip(IM.nmOrbit, (tile % 2) * 215, Math.floor(tile / 2) * PANEL, PANEL, y);
      const bottom = y + height;
      if (id === 2) mountain(bottom, GOAL);
      else strip(IM.nmSky, 0, SKY + link * LINK, LINK, bottom);
      if (id === 2) sprite(268, 22, 69, 39, (s.t * 24 + 220) % (W + 120) - 60, (y + 135) * DOT);
      if (id === 3) sprite(341, 17, 29, 47, 68 + Math.sin(s.t) * 6, (y + 170) * DOT);
      if (id === 4 || id === 6) sprite(375, 20, 52, 36, W - 75 + Math.sin(s.t * 0.45) * 22, (y + 115) * DOT);
    };

    if (m < GOAL) {
      const distance = Math.max(0, m - fromGround);
      const foot = Math.min(0, VH / DOT - 466) - SKY;
      // 마지막 70m에서 풍경 전체가 서울 상공의 시작 속도에 도달한다.
      const ramp = 70;
      const speed = (dawn - foot - summitSpeed * ramp / 2) / (GOAL - fromGround - ramp / 2);
      const near = Math.max(0, m - GOAL + ramp);
      const top = foot + speed * distance + (summitSpeed - speed) * near ** 2 / (2 * ramp);
      mountain(top, m);
      strip(IM.nmOrbit, 215, 0, PANEL, top - height);
      return;
    }

    const zone = zoneAt(m);
    const progress = (m - zone.start) / (zone.end - zone.start);
    // 각 구간의 중간에서 주제 그림 중앙이 포포 높이에 오도록 배치한다.
    const entry = (H - 330) / DOT - (height + span) / 2;
    let top = entry + span * progress;
    if (zone.scene === 2) {
      // 정상 통과 직후의 급가속을 막고 성층권의 스크롤 속도까지 부드럽게 잇는다.
      const start = dawn - height;
      const travel = entry + span - start;
      const initial = summitSpeed * SPAN;
      const t = progress;
      top = start + travel * t + t * (1 - t) * ((1 - t) * (initial - travel) + t * (travel - span));
    }
    panel(zone, top);
    if (top * DOT > -up) {
      const next = zoneAt(zone.end);
      panel(next, top - span);
    }
    let current = zone;
    for (let y = top + span; current.scene !== 2 && y * DOT < VH; y += span) {
      current = zoneAt(current.start - 1);
      panel(current, y);
    }
  }
  // 윗돌과 석축을 한 번에 그려 두면 카메라가 움직여도 줄눈과 바닥 사이가 벌어지지 않는다.
  let wall;
  function drawGround(y) {
    if (y >= s.cam + VH) return;
    snap((z) => {
      const top = Math.round(y * z);
      const depth = Math.ceil((s.cam + VH) * z) - top + 1;
      if (!wall || wall.width !== cv.width || wall.height < depth) {
        const [u, w, h] = NB.wall;
        const k = DOT * z;
        const edge = Math.round(h * k);
        wall = document.createElement("canvas");
        wall.width = cv.width;
        wall.height = Math.max(depth, edge);
        const g = wall.getContext("2d");
        g.imageSmoothingEnabled = false;
        g.drawImage(IM.nmObj, u, 0, w, h, 0, 0, wall.width, edge);

        // 마지막 두 줄의 돌을 두 배 크기로 쌓고 줄눈을 엇갈리게 배치한다.
        const rows = Math.max(1, Math.round(20 * k));
        const width = Math.ceil(w / 2);
        for (let a = edge, i = 0; a < wall.height; a += rows, i++) {
          const offset = (i * 37) % (w - width);
          g.drawImage(IM.nmObj, u + offset, h - 10, width, 10, 0, a, wall.width, rows);
        }
        const shade = g.createLinearGradient(0, edge, 0, edge + 110 * k);
        shade.addColorStop(0, "#1b193c88");
        shade.addColorStop(0.12, "#29244255");
        shade.addColorStop(1, "#17132fd9");
        g.fillStyle = shade;
        g.fillRect(0, edge, wall.width, wall.height - edge);
      }
      x.drawImage(wall, 0, top);
    });
  }
  function platform(p, a) {
    const scale = p.w / PW;
    if (p.k === "fragile") {
      const y = p.y + (p.gone || 0) * 160;
      x.globalAlpha = p.gone === undefined ? 1 : Math.max(0, 1 - p.gone * 2);
      if (!aboveTower(p.y)) nob(p.gone === undefined ? "dalg0" : "dalg1", a, y + 13 * DOT);
      else sprite(118, 0, 56, 15, a, y + 7 * DOT, scale);
      x.globalAlpha = 1;
    } else if (inSpace(p.y)) {
      const scene = zoneAt(altitude(p.y)).scene;
      const index = p.vx ? 1 : scene >= 7 ? scene - 4 : 0;
      sprite(index * 59, 0, 56, 15, a, p.y + 7 * DOT, scale);
    } else if (p.k === "roof") nob("roof" + p.c, a, p.y + 14 * DOT);
    else {
      const [u, w, h] = p.vx ? NB.cloud1 : NB.cloud0;
      sprite(u, 0, w, h, a, p.y + (15 - h / 2) * DOT, scale, IM.nmObj);
    }
    if (p.drum) {
      if (aboveTower(p.y)) sprite(0, 22, 34, 15, a, p.y - 6 * DOT);
      else nob("drum", a, p.y + DOT);
    }
  }
  function rocket(ch) {
    const cy = s.y - 35;
    sprite(258 + 28 * (Math.floor(s.t * 12) % 2), 72, 21, 24, s.x, cy + 38 * DOT);
    sprite(198, 16, 58, 56, s.x, cy);
    x.save();
    x.beginPath();
    x.ellipse(s.x, cy + DOT * 2, 13 * DOT, 12 * DOT, 0, 0, Math.PI * 2);
    x.clip();
    cocoAt(s.x, cy + 28, ch * 0.63, 1, 1, 0, 6, 1);
    x.restore();
  }
  function draw() {
    scenery();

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
      txt(t, W - 8, y - 6, 14, c, { al: "right", st: INK });
    };
    if (s.hadBest) line(s.hadBest, "최고 기록 " + s.hadBest + "m", "#8bf0e0");
    for (const p of s.P) {
      if (p.k === "ground") {
        drawGround(p.y);
        continue;
      }
      platform(p, p.x + p.w / 2);
    }
    for (const f of s.F) {
      const y = f.y + Math.sin(s.t * 4 + f.x) * 3;
      pix("fish", f.x, y);
    }
    for (const b of s.B) {
      const variant = inSpace(b.y) ? (zoneAt(altitude(b.y)).scene % 2) + 1 : 0;
      at(b.x, b.y + Math.sin(b.t * 3) * 6, () => {
        if (aboveTower(b.y)) sprite(70 + 42 * variant, 18, 37, 32, 0, 0);
        else bird(b.t, b.vx > 0);
      }, 1, b.hit ? -1 : 1);
    }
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
    if (s.fly > 0 && mode !== "over" && s.top >= GOALPX) rocket(ch);
    else if (s.fly > 0 && mode !== "over") {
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
    for (const t of s.txt) {
      x.globalAlpha = Math.min(1, t.l * 2);
      setF(16);
      const hw = Math.min(W / 2, x.measureText(t.t).width / 2 + 8),
        tx = clamp(t.x, hw, W - hw);
      txt(t.t, tx, t.y, 16, t.c, { st: INK, max: W - 16 });
    }
    x.globalAlpha = 1;
    x.restore();

    if (s.banner) {
      x.globalAlpha = Math.min(1, s.banner.l * 2);
      txt(s.banner.t, W / 2, 116, 28, "#ffe05c", { st: INK, max: W - 16 });
      x.globalAlpha = 1;
    }
  }

  games.push({
    instructions: {
      g: "남산에서 우주까지 올라가요",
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
    hint: "남산타워 너머, 화성까지 도전!",
    how: "흰구름은 제자리, 먹구름은 좌우로 움직여요",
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
        x.globalAlpha = i < s.charge ? 1 : 0.35;
        pix("fish", 22 + i * 23, 84);
      }
      x.globalAlpha = 1;
    },
  });
}
