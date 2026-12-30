Object.assign(IM, {
  qzO: img("@media/qzO.webp@"),
  qzX: img("@media/qzX.webp@"),
});
/* 9. 지구 예절 시험 */
{
  let q, left, life, fb, n, mxT;
  const Q = [
    ["인기 팝업스토어는 미리 예약하기도 한다", 1, "앱으로 예약하는 곳이 많아요"],
    ["줄이 길면 앞으로 슬쩍 끼어들어도 된다", 0, "새치기는 실례예요"],
    ["팝업스토어 굿즈는 1인당 개수 제한이 있기도 하다", 1, ""],
    ["카페에서 다 마신 컵은 반납대에 갖다 둔다", 1, ""],
    ["가게 앞에서 사진을 찍을 때 다른 사람 얼굴이 나와도 괜찮다", 0, "다른 사람 얼굴은 조심해요"],
    ["대기 번호를 받으면 그 자리에 계속 서 있어야만 한다", 0, "알림이 오면 가도 되는 곳이 많아요"],
    ["어른께 물건을 드릴 때는 두 손으로 드린다", 1, ""],
    ["식당 수저는 식탁 서랍에 있기도 하다", 1, ""],
    ["찜질방에는 신발을 벗고 들어간다", 1, ""],
    ["한국 식당에서는 팁을 꼭 내야 한다", 0, "팁은 안 내도 돼요"],
    ["지하철 분홍색 자리는 아무나 앉는 자리다", 0, "임산부를 위한 자리예요"],
    ["버스에서 내릴 때도 교통카드를 찍는다", 1, "찍어야 환승 할인이 돼요"],
    ["지하철에서 큰 소리로 통화해도 된다", 0, "작은 소리로 짧게!"],
    ["식당에서 물은 보통 공짜다", 1, ""],
    ["밥에 숟가락을 꽂아 둬도 괜찮다", 0, "제사를 떠올리게 해요"],
    ["컵라면을 편의점 안에서 먹을 수 있는 곳이 많다", 1, ""],
    ["뜨거운 커피를 들고 시내버스에 타도 된다", 0, "음료는 못 들고 타요"],
    ["빨간색으로 사람 이름을 쓰면 좋아한다", 0, "불길하다고 느껴요"],
    ["집에 들어갈 때 신발을 벗는다", 1, ""],
    ["아프거나 불이 나면 119에 전화한다", 1, ""],
    ["경찰을 부르려면 112에 전화한다", 1, ""],
    ["카페에서 다 마신 컵은 그냥 두고 나온다", 0, "반납하는 곳에 갖다 둬요"],
    ["어른이 먼저 숟가락을 들 때까지 기다린다", 1, ""],
    ["1330에 전화하면 여행 안내를 받을 수 있다", 1, ""],
    ["식탁 벨을 누르면 직원이 온다", 1, ""],
    ["교통카드로는 지하철만 탈 수 있다", 0, "버스도 탈 수 있어요"],
    ["목욕탕에서는 수영복을 입는다", 0, "옷을 다 벗고 들어가요"],
    ["탕에 들어가기 전에 먼저 씻는다", 1, ""],
    ["어른과 술을 마실 때 고개를 살짝 돌린다", 1, ""],
    ["고깃집 의자 속에 옷을 넣는 곳도 있다", 1, "뚜껑을 열어 보세요"],
    ["지하철은 내리는 사람보다 먼저 탄다", 0, "내린 다음에 타요"],
    ["쓰레기는 종류별로 나눠서 버린다", 1, ""],
  ];
  const EXPERT = [
    ["한글날은 10월 9일이다", 1, ""],
    ["현충일에는 태극기를 조금 내려서 단다", 1, "조기라고 해요"],
    ["무궁화는 법으로 정한 나라꽃이다", 0, "법으로 정하진 않았어요"],
    ["애국가는 4절까지 있다", 1, ""],
    ["제사상 생선은 머리를 동쪽으로 놓는다", 1, "두동미서라고 해요"],
    ["제사상 붉은 과일은 서쪽에 놓는다", 0, "홍동백서! 붉은 건 동쪽"],
    ["동지에는 팥죽을 먹는다", 1, ""],
    ["정월 대보름에는 부럼을 깨 먹는다", 1, "땅콩, 호두 같은 견과류"],
    ['"잘 먹겠습니다"는 다 먹고 하는 말이다', 0, "먹기 전에 해요"],
    ["어른과 밥 먹을 때 먼저 일어나도 된다", 0, "어른이 일어난 뒤에!"],
    ["장례식장에 빨간 옷을 입고 간다", 0, "검은 옷을 입어요"],
    ["장례식장 영정 앞에서는 절을 두 번 한다", 1, ""],
    ["어른께 술을 따를 때는 두 손으로 따른다", 1, ""],
    ['편지 받는 사람 이름 뒤에 "귀하"를 쓴다', 1, ""],
    ['윗사람에게 "수고하세요"는 실례로 듣기도 한다', 1, '"안녕히 계세요"가 무난해요'],
    ["복날에는 삼계탕을 많이 먹는다", 1, "초복, 중복, 말복"],
  ];
  const HARD = [
    ["결혼식 축의금은 보통 홀수로 낸다", 1, "3만, 5만, 7만, 10만 원처럼요"],
    ["생일에는 미역국을 먹는다", 1, ""],
    ["시험 보는 날 미역국을 먹으면 좋다", 0, "미끄러진다고 피해요"],
    ["밥그릇을 손에 들고 먹는 게 예의다", 0, "식탁에 놓고 먹어요"],
    ["숟가락과 젓가락을 한 손에 같이 쥔다", 0, "하나씩 써요"],
    ["집들이 선물로 휴지를 많이 준다", 1, "일이 술술 풀리라는 뜻"],
    ["음식물 쓰레기는 일반 쓰레기와 같이 버린다", 0, "따로 버려요"],
    ["엘리베이터에서 4층을 F로 쓰기도 한다", 1, "4를 피해서요"],
    ["설날에 어른이 아이에게 세뱃돈을 준다", 1, ""],
    ["어른이 주는 잔은 한 손으로 받는다", 0, "두 손으로 받아요"],
    ['택시의 "빈차" 표시는 탈 수 있다는 뜻이다', 1, ""],
    ["문지방을 밟으면 복이 들어온다고 한다", 0, "복이 나간다고 해요"],
    ["한국에서는 처음 만나 나이를 묻기도 한다", 1, "존댓말을 쓰려고요"],
    ["목욕탕 안에서 사진을 찍어도 된다", 0, "절대 안 돼요"],
    ["스승의 날은 5월 15일이다", 1, "세종대왕 생일이에요"],
    ["추석에 먹는 떡은 송편이다", 1, ""],
    ["설날에 먹는 대표 음식은 삼계탕이다", 0, "떡국이에요"],
    ["신발을 선물하면 애인이 떠난다는 말이 있다", 1, ""],
  ];
  /* 문제마다 붙는 그림 번호 (qz_pic.png 칸 차례 = 그림/예절시험_원본/pos.json) */
  [
    [
      Q,
      [
        0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 10, 13, 14, 15, 3, 16, 8, 17, 17, 3, 7, 17, 18, 12, 19, 19, 20,
        21, 10, 22,
      ],
    ],
    [HARD, [33, 35, 35, 14, 7, 36, 22, 37, 34, 20, 38, 39, 31, 4, 40, 41, 32, 8]],
    [EXPERT, [23, 24, 25, 24, 42, 26, 27, 28, 14, 7, 29, 29, 20, 30, 31, 32]],
  ].forEach(([a, p]) => a.forEach((v, i) => (v[3] = p[i])));
  const RM = img("@media/4-2-1.webp@"),
    PC = img("@media/4-2-2.webp@"),
    PX = 32,
    PY = 118,
    PW = 151,
    PH = 130;
  let tod = 0;
  /* 채점 도장: 빨간펜 X, 파란 O */
  const ring = (a, b, r, w, c) => {
      for (let j = -r; j <= r; j++) {
        const h = Math.round(Math.sqrt((r + 0.45) ** 2 - j * j) - 0.5),
          q = r - w,
          i = Math.abs(j) <= q ? Math.round(Math.sqrt((q + 0.45) ** 2 - j * j) - 0.5) : -1;
        if (i < 0) dt2(a - h, b + j, h * 2 + 1, 1, c);
        else {
          dt2(a - h, b + j, h - i, 1, c);
          dt2(a + i + 1, b + j, h - i, 1, c);
        }
      }
    },
    cross = (a, b, r, w, c) => {
      for (let j = -r; j <= r; j++) {
        dt2(a + j - (w >> 1), b + j, w, 1, c);
        dt2(a - j - (w >> 1), b + j, w, 1, c);
      }
    };
  let deck = [],
    streak = 0,
    inT = 0;
  const wrap = (t, m) => {
    const o = [""];
    for (const w of t.split(" ")) {
      const l = o[o.length - 1];
      if ((l + " " + w).trim().length > m) o.push(w);
      else o[o.length - 1] = (l + " " + w).trim();
    }
    return o;
  };
  /* 번역은 글자 폭이 달라서, 시험지 폭에 들어가는 가장 큰 크기를 고른다 */
  let fitted = [];
  const fitQ = (t) => {
    if (fitted[0] !== t)
      for (const [z, n, gap] of [[22, 2, 18], [20, 3, 13], [18, 3, 12], [16, 4, 10]]) {
        const full = (PW - 14) * DOT;
        let rows = lines(tr(t), z, full);
        /* 줄 수가 늘지 않는 만큼 폭을 좁혀 마지막 줄에 한두 글자만 남지 않게 한다 */
        for (let w = full - 8; w > full / 2; w -= 8) {
          const even = lines(tr(t), z, w);
          if (even.length > rows.length) break;
          rows = even;
        }
        fitted = [t, [rows, z, gap]];
        if (rows.length <= n) break;
      }
    return fitted[1];
  };
  games.push({
    instructions: {
      g: "한국 생활 예절 문제를 맞혀요",
      m: "맞으면 O, 아니면 X를 눌러요",
      pc: "O 키나 X 키로 답해요 (1 · 2도 돼요)",
      w: "틀리면 하트가 줄어요. 어려울수록 점수가 커요",
    },
    id: "mg.quiz",
    dot: 1,
    levels: ["쉬움", "보통", "어려움"],
    level: 0,
    title: "지구 예절 시험",
    bg: "#25406e",
    goal: 800,
    unit: "점",
    hint: "하트 3개가 다 없어질 때까지!",
    pad: [
      { t: "O", no: 1, a: "O, 맞아요", img: "qzO", c: "#6db3ff" },
      { t: "X", no: 1, a: "X, 틀려요", img: "qzX", c: "#ff6b5e" },
    ],
    coach: {
      steps: [
        {
          t: "맞으면 O, 아니면 X를 눌러요",
          s: "문제를 읽고 직접 답해 봐요",
          pc: "문제를 읽고 답해 봐요. O · X 키도 돼요",
          miss: "아쉬워요! 반대쪽을 눌러 봐요",
          holes: () => [
            { x: 10, y: 84, w: W - 20, h: H * 0.48 },
            { pad: 0, k: 0 },
            { pad: 1, k: 1 },
          ],
          act(k) {
            if ((k === 0) !== !!q[1]) return false;
            games[0].press(k);
          },
        },
        coGoal("하트를 지키며 점수를 모으면 별을 받아요", "틀리거나 시간이 다 되면 하트가 줄어요. 어려울수록 점수가 커요"),
      ],
      move(dt) {
        inT += dt;
        if (fb) fb.age = (fb.age || 0) + dt;
      },
    },
    init() {
      life = 3;
      n = 0;
      tod = 0;
      deck = this.mk();
      streak = 0;
      fb = null;
      this.next();
    },
    mk() {
      return shuffle(this.level === 0 ? Q : this.level === 1 ? [...Q, ...HARD] : [...EXPERT, ...HARD]);
    },
    next() {
      if (!deck.length) deck = this.mk();
      q = deck.pop();
      n++;
      inT = 0;
      const L = this.level;
      mxT = left = Math.max([5, 3.5, 2.2][L], [11, 8, 4.5][L] - n * [0.12, 0.2, 0.15][L]);
    },
    press(i) {
      if (fb) return;
      this.ans((i === 0) === !!q[1]);
    },
    ans(ok, late) {
      fb = { ok, t: ok ? 0.6 : 1.7, late };
      if (ok) {
        streak++;
        add(Math.round((60 + (left / mxT) * 60 + Math.min(50, streak * 5)) * [0.7, 1, 1.6][this.level]));
        good();
        burst(W / 2, H * 0.4, PARTY, 36);
        if (streak > 2) pop(streak + "연속 정답!", W / 2, H * 0.72, YEL, MID);
      } else {
        streak = 0;
        feat();
        life--;
        shake = 1;
        bad();
      }
    },
    step(dt) {
      inT += dt;
      tod += clamp((n > 30 ? 2 : n > 15 ? 1 : 0) - tod, -dt * 0.5, dt * 0.5);
      if (fb) {
        fb.age = (fb.age || 0) + dt;
        if ((fb.t -= dt) <= 0) {
          fb = null;
          if (life <= 0) return end();
          this.next();
        }
        return;
      }
      if ((left -= dt) <= 0) {
        left = 0;
        this.ans(false, true);
      }
    },
    draw() {
      const y0 = 466 * DOT,
        bg = (i) => sheetAt(RM, [i * 215, 215, 466], W / 2, y0),
        ti = Math.floor(tod),
        tf = tod - ti;
      bg(ti);
      if (tf > 0) {
        x.globalAlpha = tf;
        bg(ti + 1);
        x.globalAlpha = 1;
      }
      const ok = fb && fb.ok,
        age = fb ? fb.age || 0 : 0;
      if (fb) {
        x.fillStyle = ok ? "rgb(90 200 90/.22)" : "rgb(220 40 50/.24)";
        x.fillRect(0, 0, W, VH);
      }
      /* 시험지: 오른쪽에서 도트 단위로 미끄러져 들어옴 */
      const ez = 1 - Math.pow(1 - Math.min(1, inT * 3.2), 3),
        ox =
          PX +
          Math.round((1 - ez) * 215 + (fb && !ok ? Math.sin(age * 45) * 2.4 * Math.max(0, 1 - age * 2) : 0)),
        cx = (ox + PW / 2) * DOT;
      dfill(ox + 2, PY + 3, PW, PH, "rgb(10 30 24/.45)", 3);
      dbox(ox, PY, PW, PH, "#fffdf6", "#14152f", 3);
      dt2(ox + 2, PY + PH - 2, PW - 4, 1, "#d8ccb8");
      dt2(ox + PW - 2, PY + 2, 1, PH - 4, "#d8ccb8");
      for (const [a, c, h] of [
        [ox + 7, "#f0483c", "#ff9a84"],
        [ox + PW - 13, "#4a8ce0", "#9cc8ff"],
      ]) {
        dbox(a, PY - 3, 7, 7, c, "#14152f", 2);
        dt2(a + 2, PY - 1, 2, 1, h);
      }
      txt(n + "번째 문제", (ox + 9) * DOT, (PY + 14) * DOT, 15, "#2f5fd0", { sans: 1, w: 700, al: "left" });
      txt(
        fb ? "" : Math.ceil(left) + "초",
        (ox + PW - 9) * DOT,
        (PY + 14) * DOT,
        17,
        left < 3 ? "#d8343f" : "#4c5270",
        { al: "right" },
      );
      for (let i = 0; i < PW - 16; i += 4) dt2(ox + 8 + i, PY + 18, 2, 1, "#b9c6e8");
      sheetAt(PC, [q[3] * 44, 44, 40], cx, (PY + 61) * DOT);
      const [l, sz, gp] = options.words ? fitQ(q[0]) : ((r) => (r.length > 2 ? [r, 20.5, 13] : [r, 24, 18]))(wrap(q[0], 13));
      l.forEach((t, i) =>
        txt(t, cx, (PY + (l.length > 2 ? 85.5 : 87) + (i - (l.length - 1) / 2) * gp) * DOT, sz, "#14213d"),
      );
      if (fb) {
        const e = ok ? "" : q[2] || "정답은 " + (q[1] ? "O" : "X");
        txt(
          ok ? "정답!" : fb.late ? "시간 끝!" : "땡!",
          cx,
          (PY + (ok ? 119 : 115.5)) * DOT,
          ok ? 28 : 22,
          ok ? "#2e8b1f" : "#d8343f",
        );
        if (e) txt(e, cx, (PY + 125.5) * DOT, 15, "#4c5270", { max: (PW - 12) * DOT, sans: 1, w: 700 });
        const k = Math.min(1, age * 7),
          r = Math.round(16 + (1 - k) * 16),
          a = ox + PW - 27,
          b = PY + 41;
        x.globalAlpha = k;
        if (ok) {
          ring(a, b, r, 5, "#2f6fd0");
          ring(a, b, r - 1, 1, "#7cb0f4");
        } else {
          cross(a, b, r - 2, 7, "#c8283a");
          cross(a, b, r - 3, 3, "#f0585c");
        }
        x.globalAlpha = 1;
      } else {
        dbox(ox + 8, PY + 111, PW - 16, 9, "#e4ecfa", "#14152f", 3);
        const w = Math.round(((PW - 18) * left) / mxT),
          c = left < 3 ? ["#f0483c", "#ff9a84", "#b82a30"] : ["#4a8ce0", "#9cc8ff", "#2c60aa"];
        if (w > 0) {
          dt2(ox + 9, PY + 112, w, 7, c[0]);
          dt2(ox + 9, PY + 112, w, 2, c[1]);
          dt2(ox + 9, PY + 118, w, 1, c[2]);
        }
        for (const [i, h] of [
          [0, 2],
          [1, 1],
        ])
          for (const e of [0, 1]) {
            const u = e ? ox + PW - 10 - i : ox + 9 + i;
            dt2(u, PY + 112, 1, h, "#14152f");
            dt2(u, PY + 119 - h, 1, h, "#14152f");
          }
        dt2(ox + 8, PY + 111, 1, 3, "#fffdf6");
        dt2(ox + 8, PY + 117, 1, 3, "#fffdf6");
        dt2(ox + PW - 9, PY + 111, 1, 3, "#fffdf6");
        dt2(ox + PW - 9, PY + 117, 1, 3, "#fffdf6");
        dt2(ox + 9, PY + 111, 1, 1, "#fffdf6");
        dt2(ox + 9, PY + 119, 1, 1, "#fffdf6");
        dt2(ox + PW - 10, PY + 111, 1, 1, "#fffdf6");
        dt2(ox + PW - 10, PY + 119, 1, 1, "#fffdf6");
      }
      /* 포포는 책상 위에 */
      const jy = Math.round((ok ? Math.abs(Math.sin(age * 9)) * 34 : 0) / DOT),
        sh = fb && !ok ? Math.round(Math.sin(fb.t * 20) * 1.4) : 0;
      dfill(96 - (jy > 6 ? -3 : 0), 359, 23 - (jy > 6 ? 6 : 0), 3, "rgb(60 30 14/.35)", 1);
      cocoAt(W / 2 + sh * DOT, (361 - jy) * DOT, CAT2, 1, 1, 0, fb ? (ok ? 6 : 7) : -1, 1);
    },
    top() {
      hearts(life);
    },
  });
}
