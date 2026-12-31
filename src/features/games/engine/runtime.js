// Canvas runtime from the local chapter-game export. Navigation and durable
// rewards live in React. The frame never reads account or browser storage.
{
  const options = /* OPTIONS */ {};
  /* 번역 : 게임은 한국어로 쓰고, 글자를 화면에 내보낼 때만 바꾼다. {}가 든 문구는 숫자나 이름을 끼워 넣는다 */
  const words = new Map(Object.entries(options.words || {})),
    phrases = [...words]
      .filter(([k]) => k.includes("{}"))
      .sort(([a], [b]) => b.length - a.length)
      .map(([k, v]) => [new RegExp("^" + k.replace(/[.*+?^$|()[\]\\]/g, "\\$&").replaceAll("{}", "(.+?)") + "$"), v]),
    done = new Map();
  function tr(t) {
    if (!words.size || !/[가-힣]/.test(t)) return t;
    if (words.has(t)) return words.get(t);
    if (done.has(t)) return done.get(t);
    let to = t;
    for (const [rule, text] of phrases) {
      const found = rule.exec(t);
      if (!found) continue;
      to = text.replace(/\{(\d)\}/g, (_, n) => tr(found[+n + 1]));
      break;
    }
    if (done.size > 500) done.clear();
    done.set(t, to);
    return to;
  }
  // 일본어와 중국어는 바깥 앱과 같은 글꼴을 stageDocument.ts가 GameLang으로 넣어 준다.
  const CJK = /^(ja|zh)/.test(options.lang || "");
  let posted = false;
  let startedPlaying = false;
  // 바깥 소개 글이 위에 떠 있는 동안은 배경만 그리고 기다린다.
  let holding = !!options.hold;
  function report(type, result = {}) {
    if (posted) return;
    posted = true;
    parent.postMessage({ type, code: options.code, ...result }, options.parentOrigin);
  }
  /* 안내를 끝까지 봤거나 건너뛰었다. 결과가 아니라 여러 번 보내도 된다 */
  function guideSeen() {
    parent.postMessage({ type: "arcade:guided", code: options.code }, options.parentOrigin);
  }
  function menu() {
    if (mode === "over") {
      endSkip(1);
      return;
    }
    release();
    BGM.stop();
    report("arcade:exit");
  }
  function codeOf() {
    return options.code;
  }
  const nameOf = (g) => codeOf(g) + " " + tr(g.title);
  window.addEventListener("error", () => report("arcade:error"));
  const assets = [];
  function img(src) {
    const image = new Image();
    image.src = src;
    assets.push(image.decode());
    return image;
  }
  const IM = {
    coco: img("@media/coco.webp@"),
    pigeon: img("@media/pigeon.webp@"),
  };
  const $ = (id) => document.getElementById(id),
    cv = $("c"),
    x = cv.getContext("2d");
  const W = 354,
    TOP = 72,
    INK = "#0c0820",
    YEL = "#ffe05c";
  document.body.style.setProperty("--safe-top", (options.safeTop || 0) + "px");
  /* H: 게임이 쓰는 높이(고정). VH: 화면 맨 아래까지의 높이. 배경은 VH까지 그린다 */
  const H0 = 632;
  let H = 632,
    VH = 632,
    sound = options.sound,
    mode = "menu",
    G = null,
    S = 0,
    T = 0; // S 점수, T 게임 시간
  const key = [false, false, false, false],
    games = [];
  const rnd = (a, b) => a + Math.random() * (b - a),
    pick = (a) => a[Math.floor(Math.random() * a.length)],
    clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  /* 소리 */
  let ac;
  const beep = (f, to, t = 0.12, type = "square", v = 0.05) => {
    if (!sound || !ac) return;
    const o = ac.createOscillator(),
      g = ac.createGain(),
      n = ac.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(f, n);
    o.frequency.exponentialRampToValueAtTime(to, n + t);
    g.gain.setValueAtTime(v, n);
    g.gain.exponentialRampToValueAtTime(0.001, n + t);
    o.connect(g).connect(ac.destination);
    o.start();
    o.stop(n + t);
  };
  /* 리캡에 쓰는 이번 판의 횟수. 무엇을 세는지는 게임마다 다르다 */
  let feats = 0;
  const feat = (n = 1) => {
    if (mode === "play") feats += n;
  };
  let moodT = 0,
    moodP = -1;
  const good = () => {
      beep(700, 1200, 0.12, "triangle", 0.09);
      moodP = 6;
      moodT = 0.6;
    },
    bad = () => {
      beep(200, 80, 0.25, "sawtooth", 0.06);
      moodP = 7;
      moodT = 0.7;
    };

  /* 공용 그리기 */
  const path = (d, f, st, lw = 3) => {
    const p = new Path2D(d);
    if (f) {
      x.fillStyle = f;
      x.fill(p);
    }
    if (st) {
      x.strokeStyle = st;
      x.lineWidth = lw;
      x.lineJoin = x.lineCap = "round";
      x.stroke(p);
    }
  };
  const ell = (a, b, rx, ry, f, st, lw = 2.5) => {
    x.beginPath();
    x.ellipse(a, b, rx, ry, 0, 0, 7);
    if (f) {
      x.fillStyle = f;
      x.fill();
    }
    if (st) {
      x.strokeStyle = st;
      x.lineWidth = lw;
      x.stroke();
    }
  };
  const rr = (a, b, w, h, r, f, st, lw = 3) => {
    x.beginPath();
    x.roundRect(a, b, w, h, r);
    if (f) {
      x.fillStyle = f;
      x.fill();
    }
    if (st) {
      x.strokeStyle = st;
      x.lineWidth = lw;
      x.stroke();
    }
  };
  function at(a, b, fn, sx = 1, sy = 1, rot = 0) {
    x.save();
    x.translate(a, b);
    if (rot) x.rotate(rot);
    x.scale(sx, sy);
    fn();
    x.restore();
  }
  /* 피그마 디자인 시스템 글자 [크기, 굵기]. 게임 위 글씨는 이 크기만 씀 (24·36은 Medium뿐이라 얇아서 뺌) */
  const DS = [
    [12, 400],
    [14, 700],
    [16, 700],
    [18, 600],
    [20, 600],
    [22, 700],
    [28, 600],
    [30, 600],
    [32, 700],
    [44, 600],
    [64, 700],
  ];
  const dsOf = (z) =>
    z >= 13 && z < 14 ? DS[1] : DS.reduce((a, b) => (Math.abs(b[0] - z) < Math.abs(a[0] - z) ? b : a));
  /* o.k 커졌다 작아지는 배율, o.raw 그림에 박힌 글씨(크기 그대로) */
  const setF = (size, o = {}) => {
    if (o.dot) {
      /* 스토리 대사창과 같은 도트 글씨 */
      x.font = `400 ${size}px ${CJK ? "GameLang," : ""}"Galmuri11",monospace`;
      x.letterSpacing = "0px";
      return;
    }
    const [z, w] = o.raw ? [size, 700] : dsOf(size);
    x.font = `${o.w === 500 && z < 17 ? 500 : w} ${z * (o.k || 1)}px ${CJK ? "GameLang," : ""}${z < 18 ? '"Pretendard"' : '"Paperlogy","Galmuri11"'},sans-serif`;
    x.letterSpacing = CJK ? "0px" : -(z < 18 ? 0.02 : 0.025) * z * (o.k || 1) + "px";
  };
  /* o.max 칸의 폭. 번역이 더 길면 칸에 맞게 줄인다 */
  const txt = (t, a, b, size, c = "#fff", o = {}) => {
    t = tr(String(t));
    setF(size, o);
    if (o.max && words.size) {
      const w = x.measureText(t).width;
      if (w > o.max) setF(size, { ...o, k: ((o.k || 1) * o.max) / w });
    }
    x.textAlign = o.al || "center";
    x.textBaseline = "alphabetic";
    /* o.st 글자 뒤 그림자 색. 테두리 없이 배경과 구분되게 한다. 그림자는 화면 배율을 안 따라가서 직접 곱한다 */
    if (o.st) {
      const s = cv.width / W;
      x.shadowColor = o.st;
      x.shadowBlur = 4 * s;
      x.shadowOffsetY = s;
    }
    x.fillStyle = c;
    x.fillText(t, a, b);
    x.shadowColor = "transparent";
    x.shadowBlur = x.shadowOffsetY = 0;
  };
  /* 스토리 대사창(story.scss의 .st-box)과 같은 상자와 색 */
  const EDGE = "#14152f",
    PAPER = "#ffffff",
    SHADE = "#dcdce2",
    TEXT = "#1c1c1e";
  const talkBox = (a, b, w, h, r = 20, f = PAPER, shade = SHADE) => {
    rr(a, b + 4, w, h, r, "rgb(0 0 0/.3)");
    rr(a, b, w, h, r, EDGE);
    rr(a + 2, b + 2, w - 4, h - 4, r - 2, shade);
    rr(a + 2, b + 2, w - 4, h - 7, r - 2, f);
  };
  /* 점수 말고 게임마다 세는 숫자: 오른쪽 별 아래. 막대나 판이 있으면 그 아래 */
  const stat = (t, b = 90, c = "#fff") => holding || txt(t, W - 14, b, 16, c, { al: "right", st: INK });
  /* 폭에 맞춰 줄을 나눈다. 일본어와 중국어는 글자 사이에서 나누고 문장부호는 앞 글자에 붙인다 */
  const lines = (t, size, max) => {
    setF(size);
    const han = /[\u3040-\u30ff\u4e00-\u9fff]/.test(t),
      gap = han ? "" : " ",
      parts = han
        ? t.match(/[「“（《]*(?:[!-~]+ ?|[^「“（《])[、。！？，：；）」》”…ーぁぃぅぇぉっゃゅょァィゥェォッャュョ]*/gu)
        : t.split(" ");
    return parts.reduce((rows, part) => {
      const next = rows.length ? rows.at(-1) + gap + part : part;
      if (rows.length && x.measureText(next).width <= max) rows[rows.length - 1] = next;
      else rows.push(part);
      return rows;
    }, []);
  };
  const pill = (t, a, b, size) => {
    t = tr(t);
    setF(size);
    const w = x.measureText(t).width + size * 1.8,
      h = size * 2.2;
    talkBox(a - w / 2, b - h / 2, w, h, h / 2, YEL, "#e8b93a");
    txt(t, a, b + size * 0.32, size, EDGE);
  };
  const dim = (a) => {
    x.fillStyle = `rgb(8 8 34/${a})`;
    x.fillRect(0, 0, W, VH);
  };
  /* 코코 동작: 0 서기 1 눈감기 2 점프 3,4 달리기 5 넘어짐 6 신남 7 속상함 */
  /* 포포: 원본 한 장(popo_sheet.png, 30x26 도트 8칸)을 고른 색으로 칠해서 씀. 부위별 기준색 → 몸/그림자/귀/흰자/눈동자/하이라이트 */
  /* 피그마 00 Prototype의 고양이 5마리 색. 마지막은 배경에 안 묻히게 두르는 1도트 테두리의 밝기(까망은 흰색 255, 나머지는 어두운 28) */
  /* 원본 그림에서 눈동자인데 몸 색으로 칠해진 칸 [자세,x,y]. 색 포포에서 눈이 비어 보여서 눈동자 색으로 칠함 */
  const POPO_EYE = [[2, 13, 6]];
  /* 미간 그림자 [자세,x,y] : 두 눈 사이 칸. 원본에는 눈동자와 같은 검정으로 찍힌 칸이 많아서, 모든 색에서 그 포포의 그림자 색으로 맞춤 */
  const POPO_BROW = [
    [0, 13, 12],
    [0, 14, 12],
    [0, 13, 17],
    [0, 14, 17],
    [2, 15, 6],
    [3, 20, 14],
    [3, 21, 14],
    [3, 20, 18],
    [3, 21, 18],
    [4, 22, 15],
    [4, 23, 15],
    [4, 22, 19],
    [4, 23, 19],
    [6, 13, 10],
    [6, 14, 10],
    [6, 14, 11],
    [7, 12, 14],
    [7, 13, 14],
    [7, 14, 14],
    [7, 13, 15],
    [7, 13, 16],
    [7, 13, 17],
    [7, 13, 18],
  ];
  const POPO_C = [
    ["까망", "#1c1c1e", "#383737", "#d4fc4f", "#ffffff", "#1c1c1e", "#aeaeb2", 255],
    ["주황", "#ff6f00", "#d95015", "#ffe44a", "#ffffff", "#1c1c1e", "#ffffff", 28],
    ["분홍", "#ff3ba7", "#b90a6b", "#ffa2d5", "#ffffff", "#1c1c1e", "#ffffff", 28],
    ["라임", "#d4fc4f", "#b5d742", "#1c1c1e", "#ffffff", "#1c1c1e", "#ffffff", 28],
    ["보라", "#893fff", "#5d0ce0", "#ffe44a", "#ffffff", "#1c1c1e", "#ffffff", 28],
    ["민트", "#00e9a7", "#008962", "#ff9ec4", "#ffffff", "#1c1c1e", "#ffffff", 28],
  ];
  const POPO = {
    cv: document.createElement("canvas"),
    url: "",
    c: Math.min(POPO_C.length - 1, options.colorIndex),
  };
  function popoPaint() {
    const m = IM.coco;
    if (!m.naturalWidth) return;
    const w = m.naturalWidth,
      h = m.naturalHeight,
      cv = POPO.cv;
    cv.width = w;
    cv.height = h;
    const g = cv.getContext("2d");
    g.clearRect(0, 0, w, h);
    g.drawImage(m, 0, 0);
    const d = g.getImageData(0, 0, w, h),
      a = d.data,
      src = [
        [0, 0, 0],
        [56, 55, 55],
        [130, 141, 79],
        [250, 249, 250],
        [20, 0, 40],
        [187, 186, 187],
      ],
      th = POPO_C[POPO.c],
      to = th.slice(1, 7).map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))),
      o = new Uint8ClampedArray(a),
      K = new Uint8Array(w * h);
    for (let i = 0; i < a.length; i += 4) {
      if (a[i + 3] < 128) continue;
      let k = 0,
        bd = 1e9;
      src.forEach((c, j) => {
        const e = (a[i] - c[0]) ** 2 + (a[i + 1] - c[1]) ** 2 + (a[i + 2] - c[2]) ** 2;
        if (e < bd) {
          bd = e;
          k = j;
        }
      });
      o.set(to[k], i);
      o[i + 3] = 255;
      K[i / 4] = k;
    }
    const put = (L, k) => {
      for (const [p, X, Y] of L) {
        const i = Y * w + p * 30 + X;
        o.set(to[k], i * 4);
        K[i] = k;
      }
    };
    put(POPO_EYE, 4);
    put(POPO_BROW, 1);
    for (let y = 0; y < h; y++)
      for (let xx = 0; xx < w; xx++) {
        const i = (y * w + xx) * 4;
        if (a[i + 3] >= 128) continue;
        const on = (X, Y) => X >= 0 && Y >= 0 && X < w && Y < h && a[(Y * w + X) * 4 + 3] >= 128;
        if (on(xx + 1, y) || on(xx - 1, y) || on(xx, y + 1) || on(xx, y - 1)) {
          o[i] = o[i + 1] = th[7];
          o[i + 2] = th[7] + 2;
          o[i + 3] = 255;
        }
      }
    popoFine(a, o, w, h, th[7], K);
    d.data.set(o);
    g.putImageData(d, 0, 0);
    document.body.classList.toggle("wline", th[7] > 200);
    try {
      POPO.url = cv.toDataURL();
    } catch (e) {}
    document
      .querySelectorAll(".ppic")
      .forEach((e) => (e.style.backgroundImage = "url(" + POPO.url + ")"));
  }
  /* 게임 안 포포(모든 게임): 눈과 얼굴은 그대로, 바깥 모양만 반 칸 도트로 다듬은 그림(POPO.hd, 60x52 한 칸). cocoAt 마지막에 1을 넣으면 화면 픽셀에 딱 맞춰 그림(도트 배경 게임용)
   키를 CAT2로 하면 다듬은 도트 한 칸 = 배경 도트 한 칸. */
  const CAT2 = (48 * W) / 215;
  /* al = 테두리 없는 원본(투명도), co = 색 입힌 그림, ol = 테두리 밝기. 몸 모양을 두 배로 키우며 계단 모서리만 깎고, 테두리는 1도트(2pt) 두께로 새로 두름 */
  function popoFine(al, co, w, h, ol, K) {
    const c = (POPO.hd = document.createElement("canvas")),
      W = (c.width = w * 2),
      H = (c.height = h * 2),
      g = c.getContext("2d"),
      o = g.createImageData(W, H),
      b = new Uint32Array(o.data.buffer),
      s = new Uint32Array(co.slice().buffer),
      OL = ((255 << 24) | (Math.min(255, ol + 2) << 16) | (ol << 8) | ol) >>> 0;
    const P = (i, j, f) =>
      i >= f * 30 && i < f * 30 + 30 && j >= 0 && j < h && al[(j * w + i) * 4 + 3] >= 128 ? 1 : 0;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const f = Math.floor(i / 30),
          p = P(i, j, f),
          A = P(i, j - 1, f),
          B = P(i + 1, j, f),
          C = P(i - 1, j, f),
          D = P(i, j + 1, f);
        [
          [A, C, B, D, -1],
          [A, B, C, D, -1],
          [D, C, B, A, 1],
          [D, B, C, A, 1],
        ].forEach(([u, v, v2, u2, dy], k) => {
          if (u === v && u !== u2 && v !== v2 ? u : p)
            b[(j * 2 + (k >> 1)) * W + i * 2 + (k & 1)] = p ? s[j * w + i] : s[(j + dy) * w + i];
        });
      }
    /* 안쪽(눈, 귀, 그림자): 원래 칸은 그대로 두고, 꺾인 모서리마다 도트 하나씩만 더함. 순서는 몸 < 그림자 < 귀 < 흰자 < 눈동자 */
    const RK = [0, 1, 2, 3, 4, 3],
      R = (i, j, f) => (P(i, j, f) ? RK[K[j * w + i]] : -1);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const f = Math.floor(i / 30),
          p = R(i, j, f);
        if (p < 0) continue;
        const A = R(i, j - 1, f),
          B = R(i + 1, j, f),
          C = R(i - 1, j, f),
          D = R(i, j + 1, f);
        [
          [A, C, D, B, -1],
          [A, B, D, C, -1],
          [D, C, A, B, 1],
          [D, B, A, C, 1],
        ].forEach(([v, u, v2, u2, dy], k) => {
          const q = (j * 2 + (k >> 1)) * W + i * 2 + (k & 1);
          if (!b[q]) return;
          if (u === v && u > p && u2 !== u && v2 !== v) b[q] = s[(j + dy) * w + i];
          /* 눈동자는 흰자와 닿은 바깥 모서리를 도트 하나씩 깎아 동그랗게 */
          else if (p === 4 && u === 3 && v === 3 && u2 !== 3) b[q] = s[(j + dy) * w + i];
        });
      }
    const body = b.slice(),
      near = []; /* 테두리 두께 1도트 */
    for (let y = -1; y < 2; y++)
      for (let z = -1; z < 2; z++) if (Math.abs(z) + Math.abs(y) === 1) near.push([z, y]);
    const on = (m, X, Y, f) => X >= f * 60 && X < f * 60 + 60 && Y >= 0 && Y < H && m[Y * W + X];
    for (let y = 0; y < H; y++)
      for (let X = 0; X < W; X++) {
        const f = Math.floor(X / 60);
        if (!body[y * W + X] && near.some(([p, q]) => on(body, X + p, y + q, f))) b[y * W + X] = OL;
      }
    for (let k = 0; k < 2; k++) {
      const m = b.slice();
      for (let y = 0; y < H; y++)
        for (let X = 0; X < W; X++) {
          const f = Math.floor(X / 60);
          if (
            !m[y * W + X] &&
            [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ].filter(([p, q]) => on(m, X + p, y + q, f)).length > 2
          )
            b[y * W + X] = OL;
        }
    }
    g.putImageData(o, 0, 0);
  }
  /* 도트 한 칸이 화면 픽셀로 딱 안 떨어지면 줄일 때 테두리가 얇아지거나 빠짐. 그래서 정수 배로 먼저 키워 두고(popoBig) 부드럽게 줄여서 두께를 고르게 함 */
  const popoBig = (im, n) => {
    const m = (im.big ||= {});
    if (!m[n]) {
      const c = (m[n] = document.createElement("canvas")),
        g = ((c.width = im.width * n), (c.height = im.height * n), c.getContext("2d"));
      g.imageSmoothingEnabled = false;
      g.drawImage(im, 0, 0, c.width, c.height);
    }
    return m[n];
  };
  const cocoAt = (a, b, h = 80, sx = 1, sy = 1, rot = 0, pose = -1, fine = 0) => {
    const cv = fine === 2 ? POPO.cv : POPO.hd || POPO.cv,
      q = cv === POPO.hd ? 2 : 1;
    if (!cv.width) return;
    if (fine && !rot) {
      const s = x.canvas.width / W;
      a = Math.round(a * s) / s;
      b = Math.round(b * s) / s;
    }
    const k = h / 24,
      p =
        mode === "over"
          ? endWin
            ? 6
            : pose === 5
              ? 5
              : 7
          : pose < 0
            ? performance.now() % 3200 > 3060
              ? 1
              : 0
            : pose;
    const fl = fevBlink() && x.globalAlpha > 0.5;
    at(
      a,
      b,
      () => {
        if (fl) x.globalAlpha *= 0.45;
        const n = Math.max(1, Math.min(8, Math.ceil(((k / q) * x.canvas.width) / W - 0.01))),
          u = 30 * q * n,
          sm = x.imageSmoothingEnabled;
        x.imageSmoothingEnabled = true;
        x.imageSmoothingQuality = "high";
        x.drawImage(popoBig(cv, n), p * u, 0, u, 26 * q * n, -15 * k, -25 * k, 30 * k, 26 * k);
        x.imageSmoothingEnabled = sm;
      },
      sx,
      sy,
      rot,
    );
  };
  /* 도트 배경 공통: 그림 1도트 = DOT. 폰 너비가 215도트 */
  const DOT = W / 215;
  /* 도트가 화면 픽셀 사이에 걸치면 움직일 때 자글거림. 그래서 화면 크기에 맞게 한 번 키워 두고(bigOf) 정수 픽셀 자리에만 그림(snap) */
  const BIG = new Map(),
    bigOf = (im, s) => {
      let b = BIG.get(im);
      if (!b || b.s !== s) {
        const c = document.createElement("canvas"),
          g = c.getContext("2d");
        c.width = Math.round(im.width * s * DOT);
        c.height = Math.round(im.height * s * DOT);
        g.imageSmoothingEnabled = false;
        g.drawImage(im, 0, 0, c.width, c.height);
        BIG.set(im, (b = { s, c }));
      }
      return b.c;
    };
  const snap = (fn) => {
    const t = x.getTransform(),
      s = cv.width / W;
    x.save();
    if (Math.abs(t.a - s) < 0.001) x.setTransform(1, 0, 0, 1, Math.round(t.e), Math.round(t.f));
    else x.scale(1 / s, 1 / s);
    fn(s);
    x.restore();
  };
  /* 도트 네모. 자리와 크기는 도트 단위 */
  const dt2 = (a, b, w, h, c) =>
    snap((z) => {
      const k = z * DOT;
      x.fillStyle = c;
      const l = Math.round(Math.round(a) * k),
        t = Math.round(Math.round(b) * k);
      x.fillRect(l, t, Math.round((Math.round(a) + w) * k) - l, Math.round((Math.round(b) + h) * k) - t);
    });
  /* 도트 판 : 모서리를 계단으로 깎고 1도트 테두리. c 속, k 테두리(없으면 안 그림), r 모서리(1~4). 자리와 크기는 도트 단위 */
  const CN = { 1: [1], 2: [2, 1], 3: [3, 1, 1], 4: [4, 2, 1, 1] },
    dfill = (a, b, w, h, c, r) => {
      const q = CN[r] || [];
      q.forEach((v, i) => {
        dt2(a + v, b + i, w - v * 2, 1, c);
        dt2(a + v, b + h - 1 - i, w - v * 2, 1, c);
      });
      dt2(a, b + q.length, w, h - q.length * 2, c);
    };
  const dbox = (a, b, w, h, c, k, r = 4) => {
    if (k) {
      dfill(a, b, w, h, k, r);
      dfill(a + 1, b + 1, w - 2, h - 2, c, Math.max(1, r - 1));
    } else dfill(a, b, w, h, c, r);
  };
  /* 글자 그림을 도트로. m = 줄 목록, '.'은 빈칸, 나머지는 p의 색 */
  const dmap = (m, a, b, p) =>
    m.forEach((r, j) => {
      for (let i = 0; i < r.length;) {
        let n = 1;
        while (r[i + n] === r[i]) n++;
        if (r[i] !== ".") dt2(a + i, b + j, n, 1, p[r[i]]);
        i += n;
      }
    });
  /* 가로로 끝없이 이어지는 배경 한 층. v = 왼쪽으로 민 도트 수, b = 윗변 */
  const strip = (im, v, b) => {
    if (im.naturalWidth)
      snap((s) => {
        const c = bigOf(im, s),
          w = c.width,
          o = ((Math.round(v * DOT * s) % w) + w) % w,
          t = Math.round(b * s);
        x.drawImage(c, -o, t);
        if (w - o < cv.width) x.drawImage(c, w - o, t);
      });
  };
  /* 여러 그림이 한 장에 든 시트에서 하나 그리기. q = [왼쪽, 폭, 높이], a 가운데, b 바닥, fl 좌우 뒤집기 */
  const sheetAt = (im, q, a, b, fl) => {
    if (im.naturalWidth)
      snap((s) => {
        const [u, w, h] = q,
          k = s * DOT,
          l = Math.round(u * k),
          r = Math.round((u + w) * k),
          H = Math.round(h * k),
          X = Math.round(a * s - (w * k) / 2),
          Y = Math.round(b * s - h * k);
        if (fl) {
          x.translate(X + r - l, 0);
          x.scale(-1, 1);
          x.drawImage(bigOf(im, s), l, 0, r - l, H, 0, Y, r - l, H);
        } else x.drawImage(bigOf(im, s), l, 0, r - l, H, X, Y, r - l, H);
      });
  };
  /* 상단 도트 그림: 하트, 별, 피버 칸. 글자 하나 = 한 도트, 1도트는 배경과 같은 W/215에 가장 가까운 정수 픽셀 */
  const PXC = {
    "#": "#1c1830",
    R: "#ff5c6c",
    D: "#d43a56",
    L: "#ff9aa2",
    W: "#ffffff",
    Y: "#ffe05c",
    O: "#f2b33d",
    G: "#f9c66c",
    B: "#b5733a",
    T: "#d99a45",
    C: "#8bf0e0",
    E: "#4cc4c0",
    g: "#8e8e93",
    d: "#6f6f78",
    l: "#b4b4ba",
    k: "#2e2a44",
    y: "#b08f3c",
  };
  const PXM = {
    heart: [
      "..###...###..",
      ".#LRR#.#RRR#.",
      "#LWRRR#RRRRD#",
      "#RWRRRRRRRRD#",
      "#RRRRRRRRRRD#",
      ".#RRRRRRRRD#.",
      "..#RRRRRRD#..",
      "...#RRRRD#...",
      "....#RRD#....",
      ".....#D#.....",
      "......#......",
    ],
    star: [
      "......#......",
      ".....#Y#.....",
      ".....#Y#.....",
      "....#YYY#....",
      "#####YYY#####",
      "#WWYYYYYYYYO#",
      ".#YYYYYYYYO#.",
      "..#YYYYYYO#..",
      "..#YYYYYYO#..",
      ".#YYYYYYYYO#.",
      ".#YYYO#YYYO#.",
      "#YYO##.##YYO#",
      ".###.....###.",
    ],
    coin: [
      "....#####....",
      "..##YYYYY##..",
      ".#YYGGGGGYO#.",
      ".#YGGGGGGGO#.",
      "#YGGBBGBBGGO#",
      "#YGGBGBGBGGO#",
      "#YGGBGBGBGGO#",
      "#YGGBGBGBGGO#",
      "#YGGGGGGGGGO#",
      ".#YGGGGGGGO#.",
      ".#YOGGGGGOO#.",
      "..##OOOOO##..",
      "....#####....",
    ],
    fish: [
      "....#####....#.",
      "..##TTTTT##.#T#",
      ".#TTTBTTBTT#TT#",
      "#TTTTBTTBTTTTB#",
      "#T#TTTBTTBTTTB#",
      "#TTTTBTTBTTTTB#",
      ".#TTTBTTBTT#TT#",
      "..##BBBBB##.#B#",
      "....#####....#.",
    ],
    spark: [
      "......#......",
      ".....#C#.....",
      ".....#C#.....",
      "....#CWC#....",
      "..##CCWCC##..",
      ".#CCWWWWWCC#.",
      "#CCWWWWWWWCE#",
      ".#CCWWWWWCE#.",
      "..##CCWCE##..",
      "....#CWE#....",
      ".....#C#.....",
      ".....#E#.....",
      "......#......",
    ],
  };
  PXM.heart0 = PXM.heart.map((r) => r.replace(/[RDLW]/g, (v) => ({ R: "g", D: "d", L: "l", W: "l" })[v]));
  /* 빈 별은 빈 하트와 같은 회색 */
  PXM.star0 = PXM.star.map((r) => r.replace(/[YOW]/g, (v) => ({ Y: "g", O: "d", W: "l" })[v]));
  const PXV = {},
    pix = (n, a = 0, b = 0) => {
      const t = x.getTransform(),
        s = cv.width / W,
        q = Math.max(1, Math.round((s * W) / 215)),
        id = n + q,
        m = PXM[n];
      let c = PXV[id];
      if (!c) {
        c = PXV[id] = document.createElement("canvas");
        c.width = m[0].length * q;
        c.height = m.length * q;
        const g = c.getContext("2d");
        m.forEach((r, j) =>
          [...r].forEach((v, i) => {
            if (PXC[v]) {
              g.fillStyle = PXC[v];
              g.fillRect(i * q, j * q, q, q);
            }
          }),
        );
      }
      const k = t.a / s,
        w = Math.round(c.width * k),
        h = Math.round(c.height * k);
      x.save();
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.drawImage(c, Math.round(t.a * a + t.e - w / 2), Math.round(t.d * b + t.f - h / 2), w, h);
      x.restore();
    };
  const heart = (a, b, on) => pix(on ? "heart" : "heart0", a, b);
  /* 둘째 줄: 왼쪽 하트, 가운데 점수, 오른쪽 별. 판 없이 외곽선만 */
  const hearts = (n, m = 3) => {
    for (let i = 0; i < m; i++) heart(22 + i * (m > 3 ? 20 : 23), 58, i < n);
  };
  const hudStar = (a, b, on) => pix(on ? "star" : "star0", a, b);
  /* 비둘기 4컷 (그림/비둘기/bird.js). 왼쪽을 봄, fl이면 오른쪽. t = 시간(초), 몸통 가운데가 0,0 */
  const bird = (t, fl) => sheetAt(IM.pigeon, [(Math.floor(t * 11) % 4) * 42, 42, 42], 0, 21 * DOT, fl);

  /* 반짝이와 글자 */
  let fx = [],
    pops = [],
    shake = 0;
  const burst = (a, b, c, n = 10) => {
    for (let i = 0; i < n; i++)
      fx.push({
        x: a,
        y: b,
        vx: rnd(-160, 160),
        vy: rnd(-240, 40),
        l: rnd(0.35, 0.8),
        c: Array.isArray(c) ? c[i % c.length] : c,
      });
  };
  /* 튀어나오는 글씨. 크기는 셋: 큰일, 보통, 덧붙이는 말. 좋은 일은 노랑, 안내는 흰색, 나쁜 일은 BAD, 피버는 MINT */
  const TALL = 44,
    MID = 28,
    SMALL = 20,
    BAD = "#ff8a80",
    MINT = "#8bf0e0";
  const pop = (t, a, b, c = YEL, size = MID) => {
    pops.push({ t: tr(t), x: clamp(a, 60, W - 60), y: b, c, l: 1, size });
  };
  const PARTY = ["#ff5c5c", "#ffe05c", "#8cdb3c", "#6db3ff"];
  let flyS = [];
  let fev = 0,
    fevT = 0;
  const FEV = () => fevT > 0;
  /* 피버 끝나기 1.6초 전: 포포와 탈것이 같이 깜빡임 */
  /* 공통 보호: inv = 안 부딪히는 남은 시간. 부딪히면 HITT, 피버가 끝나면 FEVT초. 모든 게임이 이 inv 하나를 같이 씀(게임 안에 따로 만들지 말 것)
   깜빡임의 뜻도 하나: "지금은 안 부딪히지만 곧 끝나요". 마지막 0.5초는 더 빠름. 사라지지 않고 흐려지기만 함 */
  const HITT = 1.5,
    FEVT = 3,
    FEND = 1.5;
  let inv = 0;
  const fevBlink = () =>
    mode === "play" &&
    (fevT > 0 ? fevT < FEND && Math.sin(T * 22) < 0 : inv > 0 && Math.sin(T * (inv < 0.5 ? 48 : 22)) < 0);
  const rideA = (fn) => {
    const a = x.globalAlpha;
    if (fevBlink()) x.globalAlpha = a * 0.45;
    fn();
    x.globalAlpha = a;
  };
  /* 포포 없는 게임: 구석에 앉아서 good/bad에 반응 */
  const sitPopo = (a, b, h = CAT2, idle = -1) => cocoAt(a, b, h, 1, 1, 0, moodT > 0 ? moodP : idle, 1);
  function add(n) {
    S += n * (fevT > 0 && n > 0 ? 2 : 1);
  }
  function feed(v) {
    if (!G || !G.fever || fevT > 0 || mode !== "play") return;
    fev = Math.min(1, fev + v);
    slotT = T;
    if (fev >= 1) {
      fevT = G.fevDur || 5;
      fev = 1;
      pop(G.fever, W / 2, G.fevY || H * 0.3, YEL, TALL);
      pop(G.fevSub || "점수 2배!", W / 2, (G.fevY || H * 0.3) + 40, "#fff", SMALL);
      burst(W / 2, H * 0.35, PARTY, 50);
      BGM.fast = 1.25;
      [659, 784, 988, 1319].forEach((f, i) => setTimeout(() => beep(f, f, 0.12, "square", 0.06), i * 70));
      G.onFever?.();
    }
  }
  /* 피버 칸: 모은 개수만큼 아이템 그림이 켜짐(하트 아랫줄). 새로 찬 칸은 통 튀고, 하나 남으면 마지막 칸이 반짝임 */
  let slotT = -9;
  function slots(n, icon, a = 22, b = 84, gap = 23, k = 1) {
    for (let i = 0; i < 3; i++) {
      const on = i < n,
        last = n === 2 && i === 2,
        s =
          k *
          (on && i === n - 1
            ? 1 + 0.7 * Math.max(0, 1 - (T - slotT) * 3.5)
            : last
              ? 1 + 0.08 * Math.sin(T * 8)
              : 1);
      x.save();
      x.globalAlpha = on ? 1 : last ? 0.5 + 0.2 * Math.sin(T * 8) : 0.35;
      at(a + i * gap, b, icon, s, s);
      x.restore();
    }
  }
  /* 피버 바: 피버 중에만 나옴. 남은 시간만큼 줄어듦 */
  function fevBar(v, t, y = TOP + 4) {
    const b = Math.round(y / DOT),
      w0 = 195,
      q = Math.round(w0 * clamp(v, 0, 1));
    dbox(8, b, w0 + 4, 11, "#1c1838", "#14152f", 3);
    for (let i = 0; i < q; i += 5)
      dt2(
        10 + i,
        b + 2,
        Math.min(5, q - i),
        7,
        `hsl(${(Math.round((T * 300 + i * 3) / 20) * 20) % 360} 90% 62%)`,
      );
    if (q > 2) dt2(11, b + 2, q - 2, 1, "rgb(255 255 255/.5)");
    txt(t, W / 2, (b + 5.5) * DOT + 5, 13, "#fff", { st: INK });
  }
  const slotN = () => Math.min(3, Math.round(fev / 0.34));
  function fevHud() {
    if (!G.fever) return;
    const end = fevT > 0 && fevT < FEND,
      bl = !end || Math.sin(T * 22) >= 0;
    if (fevT <= 0) {
      if (G.slot && !G.slotIn) slots(slotN(), G.slot);
    }
    if (end && bl)
      txt(G.fevEnd || "피버 곧 끝나요!", W / 2, G.fevTxtY || TOP + 44, 20, "#fff", { st: INK });
    if (fevT > 0 && bl) {
      const a = end ? 0.95 : 0.55 + 0.35 * Math.sin(T * 14);
      x.save();
      x.lineWidth = 10;
      x.strokeStyle = `hsl(${(T * 300) % 360} 95% 62% / ${a})`;
      x.strokeRect(5, TOP + 5, W - 10, VH - TOP - 10);
      x.restore();
      if (Math.random() < 0.5)
        fx.push({
          x: rnd(0, W),
          y: rnd(TOP, VH),
          vx: rnd(-40, 40),
          vy: rnd(-160, -60),
          l: rnd(0.3, 0.6),
          c: pick(PARTY),
        });
    }
    if (fevT > 0 && !G.noGauge) fevBar(fevT / (G.fevDur || 5), "피버!", G.fevBarY);
  }
  // Use an integer comparison so e.g. 45 × 2.2 awards the third star at exactly 99.
  const stars = (game, score) => {
    const points = Math.floor(score) * 10;
    return points >= game.goal * 22 ? 3 : points >= game.goal * 14 ? 2 : points >= game.goal * 10 ? 1 : 0;
  };
  let endWin = false;
  let shownSt = 0,
    goalT = 0,
    armed = false;
  const themeOf = (g) => CH.find((c) => c[1].some((v) => v[1] === g.id))?.[0];
  /* 게임 위쪽 빈자리(시간과 배터리 자리)까지 캔버스를 넓혀 y < 0인 그림도 보여 준다. lift: 빈자리 높이(픽셀), up: 게임 단위 */
  let lift = 0,
    up = 0;
  const edge = document.createElement("canvas"),
    ex = edge.getContext("2d"),
    fillRect = x.fillRect.bind(x);
  /* 맨 위부터 화면 폭을 다 칠하는 배경과 어둡게 하기는 빈자리의 그림에도 똑같이 칠한다 */
  x.fillRect = (a, b, w, h) => {
    fillRect(a, b, w, h);
    if (!up || a > 0 || b || w < W) return;
    const mix = x.globalCompositeOperation;
    x.globalCompositeOperation = "source-atop";
    fillRect(a, -up - 1, w, up + 1);
    x.globalCompositeOperation = mix;
  };
  /* 배경 그림이 y = 0에서 끝나는 게임은 맨 윗줄의 색으로 빈자리를 채운다 */
  function fillUp() {
    if (!lift) return;
    const w = cv.width;
    ex.drawImage(cv, 0, lift + 2, w, 1, 0, 0, w, 1);
    x.save();
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = "destination-over";
    x.drawImage(edge, 0, 0, w, 1, 0, 0, w, lift + 1);
    x.restore();
  }
  /* 빈자리를 뺀 게임 화면의 자리 */
  const area = () => {
    const r = cv.getBoundingClientRect(),
      t = (lift * r.height) / cv.height;
    return { left: r.left, right: r.right, width: r.width, top: r.top + t, bottom: r.bottom, height: r.height - t };
  };
  let unit = 1; /* 게임 1칸의 화면 픽셀 */
  /* 탐사 맵 머리말과 같은 그늘: 화면 위 32px 밖에서 시작해 100.5px에서 사라진다 */
  function shade(c, w, h, top, px) {
    const g = c.createLinearGradient(0, (-32 - top) * px, 0, (100.5 - top) * px);
    g.addColorStop(0, "rgb(12 8 32/.5)");
    g.addColorStop(1, "rgb(12 8 32/0)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
  function hudShade() {
    shade(x, W, VH, up * unit, 1 / unit);
  }
  function hud() {
    hudShade();
    txt(nameOf(G), W / 2, 25, 14, "#fff", { st: INK, max: 186 });
    txt(Math.floor(S).toLocaleString("ko-KR") + G.unit, W / 2, 65, 20, "#fff", { st: INK });
    const n = stars(G, S);
    for (let i = 0; i < 3; i++) hudStar(W - 65 + i * 23, 58, i < n);
  }
  function howTo() {
    /* 카드 너비를 넘으면 낱말 단위로 줄을 바꾼다 */
    const wrap = (t, size) => lines(tr(t), size, W - 88);
    const rows = [
      ...wrap(G.hint, 16).map((t) => [t, 16, TEXT, 24]),
      ...(G.how ? wrap(G.how, 13).map((t, i) => [t, 13, "#746b8e", i ? 20 : 25]) : []),
    ];
    const h = 38 + rows.reduce((sum, row) => sum + row[3], 0),
      y = H * 0.5 - 46,
      k = 1 + 0.03 * Math.sin(performance.now() / 160);
    dim(0.35);
    talkBox(24, y, W - 48, h);
    rr(44, y - 14, 50, 24, 8, EDGE);
    txt("포포", 69, y + 3, 14, "#c6f36b", { dot: 1 });
    let b = y + 16;
    for (const [t, size, c, gap] of rows) txt(t, 44, (b += gap), size, c, { al: "left" });
    at(
      W / 2,
      y + h + 42,
      () => pill("시작하기", 0, 0, 16),
      k,
      k,
    );
  }
  function flyHud() {
    for (const s of flyS) {
      const u = Math.max(0, (s.t - 0.35) / 0.8),
        e = u * u * (3 - 2 * u),
        tx = W - 65 + (s.n - 1) * 23,
        ty = 58,
        sx = W / 2,
        sy = H * 0.42,
        px = sx + (tx - sx) * e,
        py = sy + (ty - sy) * e - Math.sin(e * Math.PI) * 60,
        k = s.t < 0.35 ? (s.t / 0.35) * 1.3 : 1.3 - e * 1.1;
      at(px, py, () => pix("star"), k * 2, k * 2);
      if (u >= 1 && s.t < 1.3) burst(tx, ty, [YEL, "#fff"], 2);
    }
  }
  function overlayFx() {
    for (const f of fx)
      if (G.dot) dt2(f.x / DOT - 1, f.y / DOT - 1, 2, 2, f.c);
      else {
        x.fillStyle = f.c;
        x.fillRect(f.x - 2.5, f.y - 2.5, 5, 5);
      }
    for (const p of pops) {
      x.globalAlpha = Math.min(1, p.l * 2);
      let z = p.size,
        w;
      for (;;) {
        setF(z);
        w = x.measureText(p.t).width;
        if (w < W - 16 || z <= 14) break;
        z = DS[DS.indexOf(dsOf(z)) - 1][0];
      }
      txt(p.t, clamp(p.x, w / 2 + 8, W - w / 2 - 8), p.y, z, p.c, { st: INK });
    }
    x.globalAlpha = 1;
  }

  /* 진행 */
  function levelBtns() {
    $("lv").replaceChildren(
      ...G.levels.map((t, i) => {
        const b = document.createElement("button");
        b.textContent = tr(t);
        b.className = i === G.level ? "sel" : "";
        b.setAttribute("aria-pressed", i === G.level);
        b.addEventListener("click", () => {
          G.level = i;
          levelBtns();
          $("lv").children[i].focus({ preventScroll: true });
        });
        return b;
      }),
    );
  }
  /* 끝나면 OUT초 동안 느린 화면으로 마무리하고(outro) 결과 화면이 나타남. 0.25초 뒤부터는 누르면 바로 넘어감 */
  const OUT = 0.85;
  let endFn = null,
    endT = 0,
    endAt = 0;
  const outU = () => (mode === "over" ? clamp((performance.now() - endAt) / 1000 / OUT, 0, 1) : 0);
  function endSkip(now) {
    if (!endFn || (now !== 1 && performance.now() - endAt < 250)) return;
    const f = endFn;
    endFn = null;
    clearTimeout(endT);
    f();
  }
  /* 띠로리~ : 바흐 토카타 첫 소절 */
  function failTune() {
    [
      [880, 0, 0.1],
      [784, 0.1, 0.1],
      [880, 0.2, 0.5],
      [784, 0.78, 0.09],
      [698, 0.87, 0.09],
      [659, 0.96, 0.09],
      [587, 1.05, 0.09],
      [554, 1.14, 0.22],
      [587, 1.38, 0.6],
    ].forEach(([f, t, d]) =>
      setTimeout(() => {
        if (mode === "over") {
          beep(f, f, d, "square", 0.05);
          beep(f / 2, f / 2, d, "triangle", 0.07);
        }
      }, t * 1000),
    );
  }
  function end() {
    if (mode !== "play") return;
    mode = "over";
    release();

    BGM.stop();
    const score = Math.floor(S),
      sn = stars(G, score),
      unit = G.unit;
    endWin = sn > 0;
    if (sn) burst(W / 2, H * 0.36, PARTY, 46);
    if (sn)
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, f, 0.2, "triangle", 0.09), i * 110));
    else failTune();

    endAt = performance.now();
    // Capture only the current game canvas for the transient result background.
    // No screenshot or gameplay state is persisted.
    let preview;
    try {
      const snapshot = document.createElement("canvas");
      snapshot.width = Math.min(430, cv.width);
      snapshot.height = Math.min(932, Math.round(cv.height * snapshot.width / cv.width));
      const ctx = snapshot.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(cv, 0, 0, snapshot.width, snapshot.height);
      const data = snapshot.toDataURL("image/webp", 0.8);
      if (data.length <= 350000) preview = data;
    } catch {}
    endFn = () => report("arcade:finish", { stars: sn, score, unit, preview, feats });
    endT = setTimeout(endSkip, OUT * 1000, 1);
  }
  const release = () => {
    cancelSwipe();
    G?.resetInput?.();
    key.fill(false);
    for (const b of $("pad").children) b.classList.remove("on");
  };
  let skipArm = false;
  function start() {
    feats = 0;
    moodT = 0;
    flyS = [];
    fev = 0;
    fevT = 0;
    inv = 0;
    slotT = -9;
    BGM.fast = 1;
    S = 0;
    T = 0;
    goalT = 0;
    shownSt = 0;
    fx = [];
    pops = [];
    shake = 0;
    G.init();
  }
  function play() {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      ac.resume();
    } catch (e) {}
    if (!G) return;
    if (mode !== "pause") {
      start();
      armed = !skipArm;
      hintT = G._first ? 4 : 0;
      G._first = 0;
    }
    skipArm = false;
    mode = "play";
    if (!startedPlaying) {
      startedPlaying = true;
      parent.postMessage({ type: "arcade:playing", code: options.code }, options.parentOrigin);
    }
    $("over").hidden = true;
    $("stage").inert = $("pad").inert = false;
    cv.focus({ preventScroll: true });
    BGM.start(G);
  }
  function pause() {
    if (mode !== "play") return;
    mode = "pause";
    release();
    BGM.stop();
    panel({
      layout: "paused",
      h: nameOf(G),
      p: "잠깐 쉬는 중이에요",
      btns: [
        ["계속하기", play, 1],
        ["처음부터", restart],
        ["나가기", menu],
      ],
    });
  }
  function begin(fromTut) {
    if (G.levels) {
      mode = "ready";
      panel({
        h: nameOf(G),
        p: "난이도를 골라요",
        lv: 1,
        btns: [
          [
            "시작하기",
            () => {
              skipArm = true;
              play();
            },
            1,
          ],
          ["탐사 맵으로", menu],
        ],
      });
    } else {
      skipArm = fromTut;
      play();
    }
  }
  /* 틀(frame.html)에 적힌 글자 */
  function localize() {
    if (!words.size) return;
    document.documentElement.lang = options.lang;
    for (const e of document.querySelectorAll("[aria-label]")) e.setAttribute("aria-label", tr(e.getAttribute("aria-label")));
    $("cname").textContent = tr($("cname").textContent);
  }
  function enterStage(g) {
    G = g;
    mode = "ready";
    $("game").hidden = false;
    $("over").hidden = true;
    $("tut").hidden = $("coach").hidden = true;
    $("game").style.setProperty("--bg", g.bg);
    buildPad(g);
    start();
    $("game").classList.toggle("hold", holding);
    fit();
    if (!holding) opening();
  }
  function opening() {
    if (options.showTutorial && G.coach) coachStart();
    else if (options.showTutorial) tutStart();
    // 소개 화면에서 이미 시작하기를 눌렀으면 조작 설명 카드를 또 띄우지 않는다.
    else begin(!!options.hold);
  }
  const padButton = (index) => $("pad").querySelector(`button[data-input="${index}"]`);
  function hit(i) {
    if (armed && mode === "play") {
      armed = false;
      if (!G.swipe) return;
    }
    if (mode !== "play" || !G.pad?.[i]) return;
    key[i] = true;
    padButton(i)?.classList.add("on");
    G.press?.(i);
  }
  const CH = [
    [
      "남산",
      [
        ["타워", "namsan"],
        ["돈까스", "mg.katsu"],
        ["케이블카", "mg.cable"],
      ],
    ],
    [
      "망원동",
      [
        ["시장", "mg.market"],
        ["한강", "mg.ramen"],
        ["한강공원", "mg.flappy"],
      ],
    ],
    [
      "강남",
      [
        ["코엑스", "mg.cross"],
        ["별마당", "mg.book"],
        ["지하철", "mg.run"],
      ],
    ],
    [
      "성수",
      [
        ["서울숲", "mg.bike"],
        ["연무장길", "mg.quiz"],
        ["팝업스토어", "mg.queue"],
      ],
    ],
    [
      "을지로",
      [
        ["해방촌", "mg.stair"],
        ["익선동", "mg.dalgona"],
        ["을지로", "mg.catch"],
        ["청계천", "mg.coin"],
      ],
    ],
  ];
  function tick(dt) {
    if (inv > 0) inv -= dt;
    if (fevT > 0 && mode === "play") {
      const o = fevT;
      fevT -= dt;
      if (o < FEND && Math.floor(o * 4) !== Math.floor(fevT * 4) && fevT > 0)
        beep(1320, 1320, 0.05, "square", 0.04);
      if (fevT <= 0) {
        fevT = 0;
        fev = 0;
        BGM.fast = 1;
        inv = FEVT;
        pop(G.fevBye || "피버 끝!", W / 2, G.byeY || H * 0.35, "#fff", MID);
        pop(G.safeSub || "3초 동안은 안 부딪혀요!", W / 2, (G.byeY || H * 0.35) + 36, "#fff", SMALL);
        G.onFeverEnd?.();
      }
    }
    T += dt;
    if (hintT > 0) hintT -= dt;
    if (moodT > 0) moodT -= dt;
    const sp = shownSt && !G.noFast ? Math.min(G.ramp?.[1] || 1.8, 1 + (T - goalT) / (G.ramp?.[0] || 35)) : 1;
    G.step(dt * sp);
    if (mode === "play" && G) {
      const st = stars(G, S);
      if (st > shownSt) {
        if (!shownSt) goalT = T;
        shownSt = st;
        pop(st === 1 ? "격파! ★" : "★".repeat(st) + " 획득!", W / 2, H * 0.35, YEL, st === 1 ? TALL : TALL);
        flyS.push({ t: 0, n: st });
        pop(st > 1 || G.noFast ? "계속 가 봐요!" : "이제 점점 빨라져요!", W / 2, H * 0.35 + 44, "#fff", SMALL);
        burst(W / 2, H * 0.4, PARTY, 60);
        [523, 659, 784, 1047].forEach((f, i) =>
          setTimeout(() => beep(f * (1 + st * 0.12), f * (1 + st * 0.12), 0.18, "square", 0.06), i * 110),
        );
      }
    }
    fxStep(dt);
  }
  function fxStep(dt) {
    for (const s of flyS) s.t += dt;
    flyS = flyS.filter((s) => s.t < 1.3);
    for (const f of fx) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 500 * dt;
      f.l -= dt;
    }
    fx = fx.filter((f) => f.l > 0);
    for (const p of pops) {
      p.y -= 40 * dt;
      p.l -= dt * 0.9;
    }
    pops = pops.filter((p) => p.l > 0);
    shake = Math.max(0, shake - dt * 4);
  }
  function draw() {
    if (!G) return;
    const sc = cv.width / W;
    x.setTransform(sc, 0, 0, sc, 0, lift);
    x.imageSmoothingEnabled = false;
    x.clearRect(0, -up - 1, W, up + 1);
    x.fillStyle = G.bg;
    x.fillRect(0, 0, W, VH);
    const ou = outU();
    x.save();
    if (ou) {
      const z = 1 + 0.06 * ou * (2 - ou);
      x.translate(W / 2, H * 0.45);
      x.scale(z, z);
      x.translate(-W / 2, -H * 0.45);
    }
    if (shake) x.translate(Math.sin(T * 70) * 5 * shake, 0);
    G.draw();
    x.restore();
    fillUp();
    overlayFx();
    if (holding) return hudShade();
    hud();
    fevHud();
    flyHud();
    G.top?.();
    firstHint();
    if (armed && mode === "play") howTo();
    if (ou && !endWin) {
      x.fillStyle = `rgb(12 8 32/${0.6 * ou * ou})`;
      x.fillRect(0, 0, W, VH);
    }
    $("pad").style.visibility = mode === "play" || !$("coach").hidden ? "" : "hidden";
  }
  function fit() {
    const gm = $("game"),
      st = $("stage");
    if (gm.hidden || !G) return;
    const pt = parseFloat(getComputedStyle(gm).paddingTop) || 0,
      aw = gm.clientWidth,
      ah = gm.clientHeight - pt;
    const rs = LAY === "pick" || (!isPC() && LAY.startsWith("dpad")) ? $("pad").offsetHeight + 24 : 0;
    if (aw > 50 && ah > 50) {
      const w = Math.min(aw, ((ah - rs) * W) / H0);
      st.style.width = w + "px";
      st.style.height = ah + "px";
      st.style.setProperty("--u", w / W + "px");
      $("pad").style.setProperty("--d", w / 215 + "px");
    }
    const r = cv.getBoundingClientRect(),
      d = Math.min(2.5, devicePixelRatio || 1);
    if (!r.width || !r.height) return;
    cv.width = Math.round(r.width * d);
    cv.height = Math.round(r.height * d);
    unit = r.width / W;
    lift = Math.round(pt * d);
    up = (lift * W) / cv.width;
    edge.width = cv.width;
    edge.height = 1;
    H = H0;
    /* 캔버스 실제 픽셀로 계산: 소수점 때문에 맨 아래 한 줄이 안 그려져 전 화면이 비치던 것 막기 */ VH =
      Math.max(H0, ((cv.height - lift + 1) * W) / cv.width);
    G.layout?.();
    if (mode === "ready" && $("tut").hidden && $("coach").hidden && $("over").hidden) start();
    draw();
  }
  let last = 0,
    acc = 0;
  const DT = 1 / 120;
  function loop(t) {
    const f = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    if (mode === "play" && !armed) {
      acc += f;
      while (acc >= DT && mode === "play") {
        tick(DT);
        acc -= DT;
      }
    } else acc = 0;
    const eu = outU();
    if (eu && eu < 1) {
      T += f * 0.4;
      fxStep(f * 0.7);
    }
    coachTick(f);
    if (G) draw();
    requestAnimationFrame(loop);
  }
  const ro = new ResizeObserver(fit);

  /* 조작 */
  const pos = (e) => {
    const r = area();
    return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * VH) / r.height];
  };
  for (const [ev, fn] of [
    ["pointerdown", "down"],
    ["pointermove", "move"],
    ["pointerup", "up"],
    ["pointercancel", "up"],
  ])
    cv.addEventListener(ev, (e) => {
      if (mode === "over" && ev === "pointerdown") endSkip();
      if (G?.swipe) return; // 빈 여백까지 포함한 게임 화면에서 한 번만 처리한다.
      if (mode !== "play") return;
      if (ev === "pointerdown") cv.focus({ preventScroll: true });
      if (armed) {
        if (ev === "pointerdown") armed = false;
        return;
      }
      if (ev === "pointerdown")
        try {
          cv.setPointerCapture(e.pointerId);
        } catch (_) {}
      if (G[fn]) G[fn](...pos(e));
      else if (G.side) {
        if (fn === "down") {
          const l = pos(e)[0] < W / 2;
          key[0] = l;
          key[1] = !l;
        }
        if (fn === "up") key[0] = key[1] = false;
      } else if (G.pad && G.pad.length === 1 && fn === "down") hit(0);
    });
  const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const confirmKey = (k) => k === " " || k === "Enter";

  function focusBox(a, b, w, h) {
    x.save();
    for (const [width, color] of [[6, INK], [3, "#fff"]]) {
      x.lineWidth = width;
      x.strokeStyle = color;
      x.strokeRect(a, b, w, h);
    }
    x.restore();
  }

  // 같은 행이나 열에서 빈 칸을 건너뛰고 가장 가까운 대상을 선택한다.
  function gridTarget(items, current, direction) {
    const [dx, dy] = direction;
    const here = items.find((item) => item.id === current);
    if (!here) return items[0]?.id;
    const distance = (item) => (item.col - here.col) * dx + (item.row - here.row) * dy;
    const next = items.filter((item) =>
      (dx ? item.row === here.row : item.col === here.col) && distance(item) > 0
    ).sort((a, b) => distance(a) - distance(b))[0];
    return next?.id ?? current;
  }

  addEventListener("keydown", (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return;
    if (!$("coach").hidden) return coachKey(e);
    if (!$("tut").hidden) {
      if ([" ", "Enter", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        tutNext();
      } else if (e.key === "Escape") {
        e.preventDefault();
        tutDone();
      }
      return;
    }
    if (mode === "menu" || !G) return;
    if (e.key === "Escape") {
      e.preventDefault();
      return mode === "play" ? pause() : mode === "pause" ? play() : null;
    }
    if (mode === "play") {
      if (e.target !== cv && e.target.tagName !== "BODY") return;
      if (e.target !== cv && e.key !== "Tab") cv.focus({ preventScroll: true });
      if (G.keyInput && (directions[e.key] || confirmKey(e.key))) {
        e.preventDefault();
        if (armed) {
          armed = false;
          return;
        }
        if (!e.repeat || directions[e.key]) G.keyInput(directions[e.key]);
        return;
      }
      const M = G._K || {};
      if (e.key in M) {
        e.preventDefault();
        if (!e.repeat) hit(M[e.key]);
      } else if (armed && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        armed = false;
      }
    } else if (mode === "over" && $("over").hidden && (e.key === " " || e.key === "Enter")) {
      e.preventDefault();
      if (!e.repeat) endSkip();
    } else if (!$("over").hidden && (e.key === " " || e.key === "Enter") && e.target.tagName !== "BUTTON") {
      e.preventDefault();
      if (!e.repeat) $("btns").querySelector(".pri")?.click();
    }
  });
  addEventListener("keyup", (e) => {
    const M = G?._K || {};
    if (e.key in M) {
      key[M[e.key]] = false;
      padButton(M[e.key])?.classList.remove("on");
    }
  });
  addEventListener("blur", release);
  cv.addEventListener("blur", release);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  $("pz").addEventListener("click", () => {
    if (mode === "play") pause();
  });
  $("pz").addEventListener("pointerdown", (e) => e.stopPropagation());
  $("skip").addEventListener("click", tutDone);
  $("tnext").addEventListener("click", tutNext);
  const LR = [
    { t: "◀︎", a: "왼쪽" },
    { t: "▶︎", a: "오른쪽" },
  ];

  // 모바일 웹뷰에서 내부의 화면 배율과 앱의 CSS 픽셀 배율이 다를 수 있다.
  let viewport;
  function frame() {
    const h = viewport?.height ?? Math.round(window.visualViewport?.height ?? innerHeight);
    if (h > 0) document.documentElement.style.setProperty("--apph", h + "px");
    if (viewport) document.body.style.width = viewport.width + "px";
    fit();
  }
  addEventListener("message", (event) => {
    if (event.origin !== options.parentOrigin || event.source !== parent) return;
    const data = event.data;
    if (data?.type === "arcade:begin" && holding && G) {
      holding = false;
      $("game").classList.remove("hold");
      return opening();
    }
    if (data?.type === "arcade:sound") {
      if (data.code !== options.code || typeof data.sound !== "boolean" || sound === data.sound) return;
      sound = data.sound;
      if (!sound) BGM.stop();
      else if (mode === "play") BGM.start(G);
      return;
    }
    if (data?.type !== "arcade:viewport") return;
    const {width,height} = data;
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
        width <= 0 || height <= 0 || width > 4096 || height > 4096) return;
    if (width === viewport?.width && height === viewport?.height) return;
    viewport={width,height};
    frame();
  });
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) document.body.classList.add("pc");
  addEventListener("resize", frame);
  addEventListener("orientationchange", () => setTimeout(frame, 250));
  addEventListener("pageshow", frame);
  if (window.visualViewport) visualViewport.addEventListener("resize", frame);
  frame();

  const PWR = (a, b, w, h, c, g) => {
    g.fillStyle = c;
    g.fillRect(Math.round(a), Math.round(b), w, h);
  };
  /* 포포 앞발(돈까스 집게, 달고나 누르개). 색은 고른 포포(POPO_C)를 따라감. 왼쪽을 향함, 1이면 꽉 쥔 모양 */
  const PAW = {},
    paw = (z) => {
      const id = POPO.c + "_" + z;
      if (PAW[id]) return PAW[id];
      const t = POPO_C[POPO.c],
        w = 170,
        h = 46,
        c = (PAW[id] = document.createElement("canvas"));
      c.width = w;
      c.height = h;
      const g = c.getContext("2d"),
        cy = 22,
        e = z ? 0 : 1,
        M = (a, b) => {
          const y = b - cy;
          if (b < 0 || b >= h || a < 0) return 0;
          return (
            (a - 18) ** 2 / 196 + (y * y) / 196 <= 1 ||
            (a >= 18 && Math.abs(y) <= 10.6 + Math.min(2, (a - 18) / 30)) ||
            [
              [8, -10 - e],
              [4.5, 0],
              [8, 10 + e],
            ].some((q) => (a - q[0] - 2) ** 2 + (y - q[1]) ** 2 <= 34)
          );
        },
        ol = t[7] > 200 ? "#ffffff" : "#1c1c1e";
      for (let b = 0; b < h; b++)
        for (let a = 0; a < w; a++) {
          const n = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ];
          if (M(a, b)) {
            const y = b - cy;
            PWR(a, b, 1, 1, (y > 8 && a > 16) || !M(a, b + 2) ? t[2] : t[1], g);
          } else if (n.some(([p, q]) => M(a + p, b + q))) PWR(a, b, 1, 1, ol, g);
        }
      /* 발가락 사이 선과 털 하이라이트 */
      const ln = t[7] > 200 ? "#8e8e93" : t[2];
      for (const k of [-1, 1])
        for (let i = 0; i < 11; i++) PWR(2 + i, cy + k * (5 + (i < 3 ? 0 : i < 8 ? 0 : -1)), 1, 1, ln, g);
      for (const y of [-12 - e, -3, 7 + e])
        PWR(y === -3 ? 5 : 8, cy + y + 1, 4, 1, t[7] > 200 ? "#5a5a60" : "#ffffff55", g);
      PWR(22, cy - 10, 8, 1, t[7] > 200 ? "#5a5a60" : "#ffffff55", g);
      for (const a of [62, 74, 86]) PWR(a, cy - 9, 4, 12, t[2], g);
      return c;
    };

  /* 게임 막대 : 모든 게임이 같은 자리(하트 줄 바로 아래, 50도트), 같은 도트 모양. v 0~1, ic 아이콘(time 시계, food 밥그릇, door 문), low 이 아래면 빨갛게 깜빡임 */
  const GBI = {
      time: [
        "...kkk...",
        "....k....",
        "..kkkkk..",
        ".kwwwwwk.",
        "kwwwrwwwk",
        "kwwwrwwwk",
        "kwwwrrwwk",
        "kwwwwwwwk",
        ".kwwwwwk.",
        "..kkkkk..",
      ],
      food: [
        ".s..s..s.",
        "..s..s...",
        ".kkkkkkk.",
        "kwwwwwwwk",
        "kkkkkkkkk",
        "kbbbbbbbk",
        ".kbbbbbk.",
        "..kbbbk..",
        "...kkk...",
        ".........",
      ],
      door: [
        ".kkkkkkk.",
        ".kdddddk.",
        ".kdhhhdk.",
        ".kdhhhdk.",
        ".kdddddk.",
        ".kddddyk.",
        ".kdddddk.",
        ".kdddddk.",
        "kkkkkkkkk",
        ".........",
      ],
    },
    GBC = {
      k: "#14152f",
      w: "#fffaf0",
      r: "#e8342e",
      s: "#d8dcf0",
      b: "#e8342e",
      d: "#b8743c",
      h: "#8fe3ff",
      y: "#ffe05c",
    };
  const GBY = 50,
    gbar = (v, ic, low = 0) => {
    if (holding) return;
      dmap(GBI[ic], 8, GBY, GBC);
      const w0 = 181,
        q = Math.round(w0 * clamp(v, 0, 1)),
        lo = v < low,
        k = lo
          ? Math.sin(T * 16) > 0
            ? ["#f0483c", "#ff9a84", "#b82a30"]
            : ["#ffb0a0", "#ffe0d8", "#e08070"]
          : ["#ffd85a", "#fff6c0", "#d89a30"];
      dbox(20, GBY, w0 + 4, 10, "#2a2444", "#14152f", 3);
      if (q > 1) {
        dfill(22, GBY + 2, q, 6, k[0], Math.min(2, q >> 1));
        dt2(23, GBY + 2, q - 2, 2, k[1]);
        dt2(23, GBY + 7, q - 2, 1, k[2]);
      }
    };

  const isPC = () => document.body.classList.contains("pc");

  const descOf = (game) => game.instructions;
  /* 조작 버튼 모양 고르기 */
  const ARROWS = ["←", "→", "↑", "↓", "◀", "▶"],
    gl = (t) => String(t).replace(/[︎️]/g, "");
  function layOf(g) {
    const P = g.pad || [];
    if (!P.length) return "none";
    const ar = P.filter((p) => ARROWS.includes(gl(p.t)));
    if (ar.length === P.length) return ar.every((p) => "←→◀▶".includes(gl(p.t))) ? "lr" : "dpad";
    if (ar.length) return "dpad act";
    return P.length === 1 ? "one" : "pick";
  }
  function keyMap(g) {
    const P = g.pad || [],
      M = {};
    P.forEach((p, i) => {
      const t = gl(p.t);
      if (t === "←" || t === "◀") M.ArrowLeft = M.a = i;
      else if (t === "→" || t === "▶") M.ArrowRight = M.d = i;
      else if (t === "↑") M.ArrowUp = M.w = i;
      else if (t === "↓") M.ArrowDown = M.s = i;
    });
    const acts = P.map((p, i) => [gl(p.t), i]).filter(([t]) => !ARROWS.includes(t));
    if (acts.length === 1) {
      M[" "] = M.Enter = acts[0][1];
      if (!("ArrowUp" in M)) M.ArrowUp = M.w = acts[0][1];
    } else
      acts.forEach(([t, i], k) => {
        M[String(k + 1)] = i;
        if (/^[OX]$/.test(t)) {
          M[t] = M[t.toLowerCase()] = i;
        }
      });
    if (!acts.length && "ArrowUp" in M) M[" "] = M.ArrowUp;
    return M;
  }
  function keyRows(g) {
    const P = g.pad || [],
      l = layOf(g),
      R = [];
    if (l === "lr") R.push(["← →", "움직이기"]);
    if (l.startsWith("dpad")) {
      const a = P.filter((p) => ARROWS.includes(gl(p.t))).map((p) => gl(p.t));
      R.push([a.join(" "), "움직이기"]);
    }
    if (l === "one" || l === "dpad act") R.push(["Space", P.find((p) => !ARROWS.includes(gl(p.t))).t]);
    if (l === "pick") P.forEach((p, i) => R.push([(/^[OX]$/.test(p.t) ? p.t + " / " : "") + (i + 1), p.t]));
    if (g.keyboard) R.push(...g.keyboard);
    if (l === "none") {
      const f = descOf(g).f;
      R.push(["마우스", f === "drag" ? "누른 채 긋기" : f === "hold" ? "꾹 눌렀다 떼기" : "클릭"]);
    }
    R.push(["Esc", "일시정지"]);
    return R;
  }
  // 한 손가락의 시작점과 끝점으로 방향을 정한다. 안내와 본 게임의 판정 기준이 같다.
  let activeSwipe;
  function cancelSwipe() {
    if (!activeSwipe) return;
    activeSwipe.abort();
    activeSwipe = null;
  }
  function trackSwipe(e, complete) {
    if (activeSwipe || !e.isPrimary || e.button !== 0) return;
    const node = e.currentTarget;
    try { node.setPointerCapture(e.pointerId); } catch { return; }
    activeSwipe = new AbortController();
    function finish(end) {
      if (end.pointerId !== e.pointerId) return;
      cancelSwipe();
      if (end.type !== "pointerup") return;
      const k = G.swipe(end.clientX - e.clientX, end.clientY - e.clientY);
      if (k != null) complete(k);
    }
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
      node.addEventListener(type, finish, { signal: activeSwipe.signal });
    window.addEventListener("blur", cancelSwipe, { signal: activeSwipe.signal });
  }
  let LAY = "none";
  function buildPad(g) {
    // 스와이프 게임은 방향키만 숨긴다. 나머지 버튼과 키보드는 원래 입력 번호를 쓴다.
    LAY = g.swipe ? "none" : layOf(g);
    G._K = keyMap(g);
    const pad = $("pad");
    pad.className = LAY + (g.dot ? " dot" : "");
    pad.dataset.stage = options.code;
    pad.replaceChildren(
      ...(g.pad || []).flatMap((p, i) => {
        if (g.swipe && ARROWS.includes(gl(p.t))) return [];
        const b = document.createElement("button"),
          t = gl(p.t);
        b.dataset.input = i;
        b.textContent = p.no ? "" : tr(p.t);
        b.style.setProperty("--c", p.c || YEL);
        b.className =
          { "←": "k-l", "◀": "k-l", "→": "k-r", "▶": "k-r", "↑": "k-u", "↓": "k-d" }[t] || "k-act";
        if (p.img) {
          b.classList.add("pic");
          const m = new Image();
          m.src = IM[p.img].src;
          m.alt = "";
          b.prepend(m);
        }
        if (p.a) b.setAttribute("aria-label", tr(p.a));
        if (LAY === "pick") b.dataset.k = /^[OX]$/.test(t) ? t : i + 1;
        b.addEventListener("click", (e) => {
          if (e.detail === 0) {
            hit(i);
            key[i] = false;
            b.classList.remove("on");
          }
        });
        b.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          e.stopPropagation();
          try {
            b.setPointerCapture(e.pointerId);
          } catch (_) {}
          hit(i);
        });
        for (const n of ["pointerup", "pointercancel", "lostpointercapture"])
          b.addEventListener(n, () => {
            key[i] = false;
            b.classList.remove("on");
          });
        return b;
      }),
    );
    // 좁은 화면에서도 게임 화면에 초점을 두면 조작 안내를 읽을 수 있다.
    const keys = keyRows(g).map((row) => row.map(tr));
    cv.setAttribute("aria-label", [nameOf(g), ...keys.map((row) => row.join(" "))].join(". "));
    parent.postMessage(
      { type: "arcade:controls", code: options.code, title: nameOf(g), text: tr(descOf(g).pc), keys },
      options.parentOrigin,
    );
  }

  /* 화면 아래 빈 곳 누르기 (좌우형·버튼 하나형) */
  let zoneHeld = false;
  $("game").addEventListener("pointerdown", (e) => {
    if (G?.swipe && mode === "play") {
      if (e.target !== cv && e.target !== $("stage") && e.target !== $("game")) return;
      e.preventDefault();
      return trackSwipe(e, (k) => {
        if (mode !== "play") return;
        armed = false;
        G.press(k);
      });
    }
    if (e.target !== $("game") && e.target !== $("pad")) return;
    if (mode !== "play" || !G) return;
    e.preventDefault();
    if (armed) {
      armed = false;
      return;
    }
    const r = area(),
      l = e.clientX < r.left + r.width / 2;
    if (G.side) {
      key[0] = l;
      key[1] = !l;
      zoneHeld = true;
    } else if (LAY === "one") hit(0);
    else if (LAY === "lr") {
      hit(G._K[l ? "ArrowLeft" : "ArrowRight"]);
      key.fill(false);
    }
  });
  addEventListener("pointerup", () => {
    if (zoneHeld) {
      zoneHeld = false;
      key[0] = key[1] = false;
    }
  });
  addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType === "touch" && isPC()) {
        document.body.classList.remove("pc");
        fit();
      }
    },
    true,
  );

  const popoPic = (p) => {
    const d = el("div", "ppic");
    d.style.backgroundImage = `url(${POPO.url})`;
    d.style.backgroundPositionX = -p * 90 + "px";
    return d;
  };
  function panel(o) {
    $("over").className = o.layout || "card";
    $("pause-title").hidden = o.layout !== "paused";
    $("pause-popo").hidden = o.layout !== "paused";
    $("phelp").hidden = o.layout !== "paused" || !G.coach;
    $("ot").textContent = o.h;
    $("op").textContent = tr(o.p || "");
    $("lv").hidden = !o.lv;
    if (o.lv) levelBtns();
    $("btns").replaceChildren(
      ...o.btns.map(([label, action, primary]) => {
        const button = document.createElement("button");
        button.textContent = tr(label);
        button.className = primary ? "pri" : "sec";
        button.addEventListener("click", action);
        return button;
      }),
    );
    $("stage").inert = $("pad").inert = true;
    $("over").hidden = false;
    $("over").scrollTop = 0;
    setTimeout(() => {
      if (!$("over").hidden) $("btns").querySelector(".pri")?.focus({ preventScroll: true });
    }, 0);
  }
  function restart() {
    mode = "ready";
    play();
  }

  /* 게임 설명 카드 3장 (와이어프레임 5-3~5-5): 뭐 하는지 · 조작 · 조심할 것 */
  let tutC = [],
    tutI = 0;
  function tutStart() {
    const d = descOf(G);
    draw();
    tutC = [
      { t: d.g, demo: "shot" },
      { t: isPC() ? d.pc : d.m, demo: "ctl" },
      { t: d.w || "준비됐으면 시작!", demo: "warn" },
    ];
    tutI = 0;
    $("over").hidden = true;
    $("tut").hidden = false;
    tutShow();
  }
  /* 1장 그림: 그 게임의 실제 화면을 잘라 씀. [자를 높이, 미리 돌려 볼 초] */
  const SHV = {
    "mg.bike": 0.58,
    "mg.coin": 1,
    "mg.katsu": 0.2,
    "mg.market": 0.5,
    "mg.dalgona": 0.5,
    "mg.queue": 0.64,
    "mg.run": 0.45,
    "mg.book": 0.45,
  };
  const SHOT = {
    namsan: [290, 0],
    "mg.katsu": [170, 4],
    "mg.cable": [110, 3.6],
    "mg.market": [170, 0],
    "mg.ramen": [330, 0],
    "mg.flappy": [130, 0],
    "mg.cross": [330, 0],
    "mg.book": [350, 0],
    "mg.run": [340, 2],
    "mg.bike": [250, 2.5],
    "mg.quiz": [400, 0],
    "mg.queue": [235, 1],
    "mg.stair": [220, 0],
    "mg.dalgona": [170, 0],
    "mg.catch": [330, 2.5],
    "mg.coin": [230, 0],
  };
  function shot() {
    const c = document.createElement("canvas"),
      s = cv.width / W,
      h = 236,
      [y0, pre] = SHOT[G.id] || [200, 0],
      y = clamp(y0 + 32 + (SHV[G.id] || 0) * (VH - H), 0, VH - 236),
      so = sound;
    sound = false;
    for (let t = 0; t < pre; t += 1 / 60) tick(1 / 60);
    c.width = cv.width;
    c.height = h * s;
    x.setTransform(s, 0, 0, s, 0, 0);
    x.imageSmoothingEnabled = false;
    x.clearRect(0, 0, W, VH);
    G.draw();
    c.getContext("2d").drawImage(cv, 0, -y * s);
    start();
    sound = so;
    draw();
    c.className = "shot";
    return c;
  }
  function tutShow() {
    const c = tutC[tutI],
      last = tutI === tutC.length - 1;
    $("tcode").textContent = nameOf(G);
    $("tline").textContent = tr(c.t);
    $("tsub").textContent = tr(last ? "목표 점수를 넘으면 별을 받아요. 3개까지!" : "");
    $("tnext").textContent = tr(last ? "시작하기" : "다음");
    $("skip").style.visibility = last ? "hidden" : "";
    $("dots").replaceChildren(...tutC.map((_, i) => el("i", i === tutI ? "on" : "")));
    $("demo").replaceChildren(...demoEls(c.demo, c.t));
    setTimeout(() => $("tnext").focus({ preventScroll: true }), 0);
  }
  function tutNext() {
    if (tutI < tutC.length - 1) {
      tutI++;
      tutShow();
    } else tutDone();
  }
  function tutDone() {
    $("tut").hidden = true;
    G._first = 1;
    guideSeen();
    begin(true);
  }
  function el(tag, cls, txt) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = tr(txt);
    return e;
  }
  function demoEls(kind, t) {
    if (!kind) return [];
    const box = el("div", "dbox");
    if (kind === "shot") return [shot()];
    if (kind === "warn") {
      const bonus = /피버|차요|구해|타임|점수가 커|빨라요/.test(t) && !/줄어/.test(t);
      box.classList.add("warn");
      if (/하트가 줄/.test(t)) box.append(el("div", "dh", "♥♥♡"));
      box.append(popoPic(bonus ? 6 : 7));
      if (bonus) box.prepend(el("div", "dh y", "★"));
      return [box];
    }
    const l = LAY,
      f = descOf(G).f || "tap";
    if (isPC()) {
      if (l === "none") {
        box.append(el("div", "fg mouse " + f, "🖱️"));
        if (f === "tap" || f === "hold") box.append(el("div", "rp " + f));
        return [box];
      }
      const caps = el("div", "caps");
      keyRows(G)
        .filter((r) => r[0] !== "Esc")
        .forEach((r, i) => {
          const row = el("div", "crow");
          r[0]
            .split(" ")
            .filter((k) => k && k !== "/")
            .forEach((k, j) => {
              const c = el("kbd", "kc", k);
              c.style.setProperty("--i", i * 2 + j);
              row.append(c);
            });
          row.append(el("span", "", r[1]));
          caps.append(row);
        });
      box.append(caps);
      return [box];
    }
    if (l === "lr") {
      box.classList.add("halves");
      box.append(el("div", "half a", "◀"), el("div", "half b", "▶"), el("div", "fg lr", "👆"));
      return [box];
    }
    if (l === "none") {
      box.append(el("div", "fg " + f, "👆"));
      if (f === "tap" || f === "hold") box.append(el("div", "rp " + f));
      return [box];
    }
    if (l === "one") {
      box.append(el("div", "fg tap", "👆"), el("div", "rp tap"), el("div", "dpill", G.pad[0].t));
      return [box];
    }
    const row = el("div", "mbtns");
    (G.pad || []).forEach((p, i) => {
      const b = el("span", "mb", p.t);
      b.style.setProperty("--i", i);
      row.append(b);
    });
    box.append(row);
    return [box];
  }

  /* 밝히기 안내 : 게임에 coach가 있으면 설명 카드 대신, 멈춘 게임 화면에서 누를 곳만 밝힌다.
     coach.steps = [{ t: 제목, s: 설명, pt·pc: 컴퓨터에서 쓸 제목·설명, holes, act, miss }]
       holes() = [{ x, y, w, h, k } | { pad, k }] (캔버스 좌표 또는 버튼 번호). k가 있으면 눌러야 하는 곳, quiet면 눌러도 되지만 밝히지 않는 곳
       act(k)  = 연습 동작. false면 miss 문구를 보이고 다시, "more"면 같은 단계에서 더 눌러 본다. 없으면 아무 데나 눌러 넘어간다
       drag    = { down, move, up } 긋거나 꾹 누르는 연습. true를 돌려주면 성공, false면 miss
       enter() = 연습을 시작할 때 장면 준비. off = 밝은 곳 밖을 눌렀을 때 문구
     coach.move(dt) = 연습 중에만 움직이는 것. true·false를 돌려주면 drag와 같다. 시작하면 init으로 모두 되돌아간다.
     일시정지에서 다시 볼 때(review)는 진행 중인 판이 바뀌지 않도록 연습 없이 보기만 한다. */
  const HAND = (() => {
    const rows = [
        "...oo......",
        "..owwo.....",
        "..owwo.....",
        "..owwo.....",
        "..owwooo...",
        "..owwowwoo.",
        "oo.wwowwowo",
        "owowwwwwwwo",
        "owwwwwwwwwo",
        ".owwwwwwwwo",
        "..owwwwwwwo",
        "..owwwwwwo.",
        "...oooooo..",
      ],
      c = document.createElement("canvas"),
      g = c.getContext("2d");
    c.width = 11;
    c.height = 13;
    rows.forEach((r, j) =>
      [...r].forEach((v, i) => {
        if (v === ".") return;
        g.fillStyle = v === "o" ? "#14152f" : "#fff";
        g.fillRect(i, j, 1, 1);
      }),
    );
    return c.toDataURL();
  })();
  let coI = 0,
    coReview = false,
    coWait = 0,
    coKey = "",
    coAt = 0;
  const coStep = () => G.coach.steps[coI],
    coTry = () => !!(coStep().act || coStep().drag) && !coReview;
  /* 여러 게임이 같이 쓰는 자리 : 좌우, 톡 버튼, 마지막 하트와 별 */
  function coSides(spot) {
    const half = (k, o) => ({ x: k ? W / 2 + 2 : 6, w: W / 2 - 8, k, ...o });
    return isPC()
      ? [0, 1].flatMap((k) => [half(k, { y: spot.y, h: spot.h }), half(k, { y: 44, h: VH, quiet: 1 })])
      : [0, 1].flatMap((k) => [{ pad: k, k }, half(k, { y: 44, h: VH, quiet: 1 })]).concat(spot);
  }
  function coTap(spot) {
    return [
      isPC() ? { ...spot, k: 0 } : spot,
      ...(isPC() ? [] : [{ pad: 0, k: 0 }]),
      { x: 0, y: 44, w: W, h: VH, k: 0, quiet: 1 },
    ];
  }
  function coGoal(t, s, n = 3) {
    return {
      t,
      s,
      holes: () => [
        { x: 4, y: 42, w: n > 3 ? 116 : 84, h: 34 },
        { x: W - 84, y: 42, w: 80, h: 34 },
      ],
    };
  }
  function coachStart(review = false) {
    coReview = review;
    coI = 0;
    $("over").hidden = true;
    $("stage").inert = $("pad").inert = true;
    $("coach").hidden = false;
    coachShow();
  }
  function coachShow(miss) {
    cancelSwipe();
    if (!miss && !coReview) coStep().enter?.();
    const s = coStep(),
      last = coI === G.coach.steps.length - 1;
    coWait = 0;
    coKey = "";
    coAt = performance.now();
    $("cnum").textContent = coI + 1 + " / " + G.coach.steps.length;
    $("ctitle").textContent = tr((isPC() && s.pt) || s.t);
    $("csub").textContent = tr(miss || (coReview && (s.act || s.drag) ? "" : (isPC() && s.pc) || s.s || ""));
    $("csub").hidden = !$("csub").textContent;
    $("cbub").classList.toggle("miss", !!miss);
    $("chands").classList.toggle("vertical", !!(G.swipe && s.gestures?.includes(0) && s.gestures.includes(2)));
    $("chands").classList.toggle("sideways", !!(G.swipe && s.gestures?.includes(3)));
    $("cnext").hidden = coTry();
    $("cnext").textContent = tr(last ? (coReview ? "계속하기" : G.levels ? "난이도 고르기" : "시작하기") : "다음");
    $("cskip").hidden = last;
    (coTry() ? $("coach") : $("cnext")).focus({ preventScroll: true });
    coachPlace();
  }
  /* 밝힐 자리를 화면 좌표로. 포포나 바늘이 움직이면 따라간다 */
  function coachHoles() {
    const box = $("coach").getBoundingClientRect(),
      r = area(),
      k = r.width / W;
    return coStep()
      .holes(coReview)
      .map((h) => {
        if (h.pad == null)
          return { x: r.left - box.left + h.x * k, y: r.top - box.top + h.y * k, w: h.w * k, h: h.h * k, k: h.k, quiet: h.quiet, at: h.at && [h.at[0] * k, h.at[1] * k] };
        const b = padButton(h.pad).getBoundingClientRect();
        return { x: b.left - box.left - 5, y: b.top - box.top - 5, w: b.width + 10, h: b.height + 10, k: h.k, quiet: h.quiet, low: 1 };
      });
  }
  function coachPlace() {
    const L = coachHoles().filter((h) => !h.quiet),
      box = $("coach"),
      bub = $("cbub"),
      vh = box.clientHeight,
      id = JSON.stringify([L, vh, box.clientWidth, bub.offsetHeight, coI]);
    if (id === coKey) return;
    coKey = id;
    const rects = (a) =>
      a.map((h) => {
        const e = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        for (const [n, v] of Object.entries({ x: h.x, y: h.y, width: h.w, height: h.h, rx: 14 })) e.setAttribute(n, v);
        return e;
      });
    $("choles").replaceChildren(...rects(L));
    $("crings").replaceChildren(...rects(L));
    $("chands").replaceChildren(
      ...L.filter((h) => h.k != null).map((h) => {
        const d = el("div", "chand"),
          i = new Image();
        i.src = HAND;
        i.alt = "";
        d.append(i);
        /* 화면 끝에 있는 버튼에서도 손가락이 잘리지 않게 */
        d.style.left = h.x + (h.at ? h.at[0] : h.w / 2) + "px";
        d.style.top = Math.min(vh - 50, h.y + (h.at ? h.at[1] : h.h * (h.low ? 0.66 : 0.5))) + "px";
        return d;
      }),
    );
    /* 말풍선 자리 : 밝힌 곳, 그중에서도 누를 곳을 가장 덜 가리면서 누를 곳에 가까운 높이 */
    const bh = bub.offsetHeight,
      tap = L.filter((h) => h.k != null),
      aim = Math.max(...(tap.length ? tap : L).map((h) => h.y + h.h / 2)),
      cost = (y) =>
        L.reduce(
          (n, h) =>
            n + Math.max(0, Math.min(y + bh + 16, h.y + h.h + 24) - Math.max(y, h.y)) * (h.k != null ? 10 : 2),
          Math.abs(y + bh / 2 - aim) * 0.05,
        );
    let best = 62;
    for (let y = 62; y <= vh - 12 - bh; y += 2) if (cost(y) < cost(best)) best = y;
    bub.style.top = best + "px";
  }
  function coachNext() {
    if (coI < G.coach.steps.length - 1) {
      coI++;
      coachShow();
    } else coachDone();
  }
  function coachDone() {
    release();
    $("coach").hidden = true;
    if (coReview) {
      mode = "pause";
      play();
    } else {
      guideSeen();
      begin(true);
    }
  }
  function coachAct(k) {
    if (coWait > 0) return;
    if (k == null) return coachShow(coStep().off || "밝은 곳을 눌러 봐요");
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      ac.resume();
    } catch (_) {}
    coachResult(coStep().act(k) ?? true);
  }
  function coachResult(r) {
    if (coWait > 0 || r == null) return;
    if (r === false) return coachShow(coStep().miss);
    if (r === "more") return;
    G.resetInput?.();
    $("csub").hidden = false;
    $("csub").textContent = tr("좋아요!");
    $("cbub").classList.remove("miss");
    $("chands").replaceChildren();
    coWait = 0.75;
  }
  function coachTick(dt) {
    if ($("coach").hidden) return;
    if (!coReview) {
      const r = G.coach.move?.(dt);
      if (typeof r === "boolean") coachResult(r);
      fxStep(dt);
    }
    if (coWait > 0) {
      if ((coWait -= dt) <= 0) coachNext();
    } else coachPlace();
  }
  function coachKey(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      return coachDone();
    }
    if (e.key === "Tab" || (e.repeat && !(coTry() && G.keyInput && directions[e.key]))) return;
    const M = G._K || {},
      onSkip = e.target === $("cskip");
    if (coTry()) {
      if (onSkip || coWait > 0) return;
      if (G.keyInput && (confirmKey(e.key) || directions[e.key])) {
        e.preventDefault();
        if (coStep().drag) G.keyInput(directions[e.key], coStep().drag);
        else if (confirmKey(e.key)) coachAct(coachHoles().find((h) => h.k != null)?.k);
        return;
      }
      if (!(e.key in M)) return;
      e.preventDefault();
      const k = M[e.key];
      coachAct((coStep().gestures?.includes(k) ?? coachHoles().some((h) => h.k === k)) ? k : null);
    } else if (!onSkip && [" ", "Enter", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      coachNext();
    }
  }
  $("coach").addEventListener("pointerdown", (e) => {
    if (e.target === $("cskip") || e.target === $("cnext")) return;
    e.preventDefault();
    if (performance.now() - coAt < 200) return;
    if (!coTry()) return coachNext();
    if (G.swipe && coStep().gestures) {
      if (coWait > 0) return;
      return trackSwipe(e, (k) => {
        if (coStep().gestures.includes(k)) coachAct(k);
        else coachShow(coStep().s);
      });
    }
    if (coStep().drag) {
      try {
        $("coach").setPointerCapture(e.pointerId);
      } catch (_) {}
      if (coWait <= 0) coachResult(coStep().drag.down(...pos(e)));
      return;
    }
    const b = $("coach").getBoundingClientRect(),
      a = e.clientX - b.left,
      c = e.clientY - b.top;
    coachAct(coachHoles().find((h) => h.k != null && a >= h.x && a <= h.x + h.w && c >= h.y && c <= h.y + h.h)?.k);
  });
  for (const [ev, fn] of [
    ["pointermove", "move"],
    ["pointerup", "up"],
    ["pointercancel", "up"],
  ])
    $("coach").addEventListener(ev, (e) => {
      if (!$("coach").hidden && coTry() && coStep().drag && coWait <= 0) coachResult(coStep().drag[fn]?.(...pos(e)));
    });
  $("cskip").addEventListener("click", coachDone);
  $("phelp").addEventListener("click", () => coachStart(true));
  $("cnext").addEventListener("click", coachNext);

  /* 처음 판: 게임 안 손가락 안내 */
  let hintT = 0;
  function firstHint() {
    if (hintT <= 0 || mode !== "play" || armed) return;
    x.globalAlpha = Math.min(1, hintT);
    const pr = $("pad").getBoundingClientRect(),
      cr = area(),
      y =
        pr.height && pr.top < cr.bottom
          ? Math.min(VH - 82, ((pr.top - cr.top) * VH) / cr.height - 58)
          : VH - 82,
      t = isPC() ? descOf(G).pc : descOf(G).m;
    talkBox(24, y, W - 48, 48);
    txt(t, W / 2, y + 29, words.size ? 15 : Math.min(15, 330 / t.length), TEXT, { max: W - 72 });
    x.globalAlpha = 1;
  }

  /* 배경음악 : 챕터마다 다른 신나는 8비트 곡 (파일 없이 소리를 직접 만들어요)
   lead : 8분음표 32개 (4마디). 숫자 = 음계 몇 번째 음, - = 쉼표
   bass : 반 마디마다 1개씩 8개 */
  const BGM = (() => {
    const SC = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], pen: [0, 2, 4, 7, 9] };
    const TH = {
      남산: {
        bpm: 132,
        root: 60,
        sc: "maj",
        lw: "square",
        lv: 0.045,
        lead: "0 2 4 7 4 2 4 - 5 4 3 5 4 2 0 - 0 2 4 7 9 8 7 4 5 6 7 6 5 4 7 -",
        bass: "0 0 3 4 0 0 3 4",
      },
      망원동: {
        bpm: 144,
        root: 65,
        sc: "maj",
        lw: "square",
        lv: 0.04,
        lead: "4 - 4 5 4 2 0 - 2 - 2 4 2 1 0 - 4 5 7 5 4 2 4 5 4 2 1 2 0 - 0 -",
        bass: "0 4 0 4 3 4 0 0",
      },
      강남: {
        bpm: 124,
        root: 57,
        sc: "min",
        lw: "sawtooth",
        lv: 0.03,
        lead: "0 - 0 2 3 - 2 0 4 - 4 3 2 - 0 - 0 - 0 2 3 - 4 5 4 3 2 3 0 - - -",
        bass: "0 0 5 5 3 3 4 4",
      },
      성수: {
        bpm: 112,
        root: 62,
        sc: "pen",
        lw: "triangle",
        lv: 0.07,
        lead: "0 - 2 - 3 2 0 - 4 - 3 - 2 - 3 - 0 - 2 - 3 4 5 - 4 3 2 - 0 - - -",
        bass: "0 0 3 3 2 2 3 3",
      },
      을지로: {
        bpm: 120,
        root: 64,
        sc: "min",
        lw: "square",
        lv: 0.04,
        lead: "4 - 3 4 - 2 0 - 2 - 0 2 - 4 3 - 4 - 3 4 7 6 4 - 3 2 1 2 0 - - -",
        bass: "0 0 5 5 2 2 4 4",
      },
      이태원: {
        bpm: 128,
        root: 62,
        sc: "min",
        lw: "square",
        lv: 0.04,
        lead: "0 - 0 3 - 0 4 3 0 - 0 3 - 4 6 5 4 - 4 3 - 0 2 - 0 - 7 - 6 4 3 -",
        bass: "0 0 0 0 3 3 4 4",
      },
    };
    let on = null,
      n = 0,
      next = 0,
      timer = null,
      mg = null,
      fast = 1;
    const hz = (m) => 440 * 2 ** ((m - 69) / 12);
    const deg = (t, d) => {
      const s = SC[t.sc],
        k = s.length;
      return t.root + s[((d % k) + k) % k] + 12 * Math.floor(d / k);
    };
    function tone(f, t0, dur, type, v) {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(v, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      o.connect(g).connect(mg);
      o.start(t0);
      o.stop(t0 + dur + 0.02);
    }
    let nb = null;
    function hat(t0, v) {
      if (!nb) {
        nb = ac.createBuffer(1, (ac.sampleRate * 0.05) | 0, ac.sampleRate);
        const d = nb.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const s = ac.createBufferSource(),
        f = ac.createBiquadFilter(),
        g = ac.createGain();
      f.type = "highpass";
      f.frequency.value = 7000;
      s.buffer = nb;
      g.gain.setValueAtTime(v, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.045);
      s.connect(f).connect(g).connect(mg);
      s.start(t0);
    }
    function kick(t0) {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.frequency.setValueAtTime(150, t0);
      o.frequency.exponentialRampToValueAtTime(45, t0 + 0.12);
      g.gain.setValueAtTime(0.35, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.15);
      o.connect(g).connect(mg);
      o.start(t0);
      o.stop(t0 + 0.16);
    }
    function sched() {
      if (!on || !mg) return;
      const t = on,
        e = 60 / (t.bpm * fast) / 2;
      if (next < ac.currentTime) next = ac.currentTime + 0.02;
      while (next < ac.currentTime + 0.15) {
        const i = n % 32,
          L = t.L[i];
        if (L !== null) tone(hz(deg(t, L) + 12), next, e * 0.9, t.lw, t.lv);
        tone(hz(deg(t, t.B[i >> 2]) - 12 + (i % 2 ? 12 : 0)), next, e * 0.8, "triangle", 0.11);
        if (i % 4 === 0) kick(next);
        if (i % 2 === 1) hat(next, 0.035);
        next += e;
        n++;
      }
    }
    /* 게임마다 다른 곡 : 챕터의 악기·음계는 같고, 멜로디·빠르기·조는 게임 이름으로 만들어요 */
    const made = {};
    function song(g) {
      if (made[g.id]) return made[g.id];
      const ch = themeOf(g) || "남산",
        base = TH[ch],
        L = CH.find((c) => c[0] === ch)?.[1] || [],
        first = L[0]?.[1] === g.id;
      let h = 2166136261;
      for (const c of g.id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
      const rn = () =>
        ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) /
        4294967296;
      const t = { ...base };
      if (first) {
        t.L = base.lead.split(/\s+/).map((v) => (v === "-" ? null : +v));
        t.B = base.bass.split(/\s+/).map(Number);
      } else {
        const top = SC[base.sc].length + 3;
        t.bpm = base.bpm + Math.round(rn() * 20 - 6);
        t.root = base.root + [-3, -2, 0, 2, 3, 5][Math.floor(rn() * 6)];
        const mot = [];
        let d = [0, 2, 4][Math.floor(rn() * 3)];
        for (let i = 0; i < 8; i++) {
          if (i && rn() < 0.22) {
            mot.push(null);
            continue;
          }
          mot.push(d);
          d = clamp(d + [-2, -1, 1, 2, 1, -1, 3, 0][Math.floor(rn() * 8)], 0, top);
        }
        const end = (m, e) => {
            const o = m.slice();
            o[6] = e + 1;
            o[7] = e;
            return o;
          },
          up = (k) => mot.map((v) => (v === null ? null : Math.min(top + 2, v + k)));
        const sh = [2, 3, 4][Math.floor(rn() * 3)],
          A2 = end(mot, 4),
          B = up(sh),
          Z = end(mot, 0);
        Z[7] = null;
        Z[6] = 0;
        t.L = [...mot, ...A2, ...B, ...Z];
        const pr = [
          [0, 0, 3, 4],
          [0, 5, 3, 4],
          [0, 3, 4, 4],
          [0, 4, 5, 3],
          [5, 3, 0, 4],
        ][Math.floor(rn() * 5)];
        t.B = pr.flatMap((v) => [v, v]);
      }
      return (made[g.id] = t);
    }
    return {
      set fast(v) {
        fast = v;
      },
      start(g) {
        if (!sound || !ac || !g) return;
        const t = song(g);
        if (on === t && timer) return;
        this.stop();
        on = t;
        mg = ac.createGain();
        mg.gain.value = 0.7;
        mg.connect(ac.destination);
        n = 0;
        next = ac.currentTime + 0.08;
        timer = setInterval(sched, 25);
        sched();
      },
      stop() {
        clearInterval(timer);
        timer = null;
        on = null;
        if (mg && ac) {
          const g = mg;
          g.gain.setTargetAtTime(0, ac.currentTime, 0.04);
          setTimeout(() => g.disconnect(), 300);
        }
        mg = null;
      },
    };
  })();
  /* 챕터 게임 (팀 표 기준) */
  const bgc = (a, b) => {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    x.fillStyle = g;
    x.fillRect(0, 0, W, VH);
  };

  // One self-contained game definition is inserted per frame.
  /* STAGE */
  $("leave").addEventListener("click", menu);
  window.addEventListener("pagehide", () => {
    BGM.stop();
    clearTimeout(endT);
    if (ac && ac.state !== "closed") ac.close();
  });
  async function boot() {
    try {
      // A viewport change during startup can replace the CSS FontFace objects in srcdoc.
      await Promise.all(assets);
      // WebKit은 load 직후 디코딩 전의 포포를 투명하게 그릴 수 있다.
      popoPaint();
      do {
        await Promise.all(Array.from(document.fonts, face => face.load()));
      } while (Array.from(document.fonts).some(face => face.status !== "loaded"));
      localize();
      enterStage(games[0]);
      ro.observe($("game"));
      requestAnimationFrame(loop);
    } catch (error) {
      console.error(error);
      report("arcade:error");
    }
  }
  boot();
}
