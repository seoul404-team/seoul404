import { useEffect, useState } from "react";
import { Link } from "react-router";
import { paths } from "../../shared/navigation/paths";
import { games, useGameStore } from "../store";
import { Header } from "../ui";
import { Art, asset, collected } from "./art";

export function Ending() {
  const [intro, setIntro] = useState(true);
  useEffect(() => {
    if (!intro) return;
    const timer = window.setTimeout(() => setIntro(false), 3200);
    return () => window.clearTimeout(timer);
  }, [intro]);
  if (intro)
    return (
      <div className="rm-farewell">
        <button onClick={() => setIntro(false)}>SKIP</button>
        <img src={asset("farewell.png")} alt="우주선에 돌아온 포포" />
      </div>
    );
  return (
    <div className="rm-ending">
      <h1>
        포포의 여행은 끝났지만,
        <br />
        당신의 여행은 아직
        <br />
        끝나지 않았습니다
      </h1>
      <p>여행, 미니게임, 수집, 꾸미기는 계속할 수 있어요</p>
      <Link to={paths.base} className="v-btn">
        이어하기
      </Link>
      <Link to={paths.recap} className="v-btn">
        내 기록 돌아보기
      </Link>
    </div>
  );
}

export function Recap() {
  const { state, stamps, completed, stars, cleared } = useGameStore();
  const top = games.reduce((a, b) => ((state.plays[a.code] ?? 0) > (state.plays[b.code] ?? 0) ? a : b));
  const plays = Object.values(state.plays).reduce((a, b) => a + b, 0);
  return (
    <div className="rm-recap">
      <Header title="내 서울 탐사 기록" back={paths.base} />
      <section>
        <small>가장 많이 한 게임</small>
        <h2>{plays ? top.code + " " + top.name : "아직 플레이한 게임이 없어요"}</h2>
        <p>{state.plays[top.code] ?? 0}번 플레이</p>
      </section>
      <p>
        게임 플레이 횟수<b>{plays.toLocaleString()}</b>
      </p>
      <p>
        클리어한 게임<b>{completed}</b>
      </p>
      <p>
        모은 별<b>{stars}</b>
      </p>
      <p>
        모은 카드<b>{collected(cleared)}</b>
      </p>
      <Link className="rm-loot" to={paths.collection}>
        <b>
          모은 물건 <span>{completed}개</span>
        </b>
        <div>
          {games
            .filter((g) => cleared(g.code))
            .slice(-4)
            .map((g) => (
              <Art key={g.code} name={g.item} />
            ))}
        </div>
      </Link>
      <Link className="rm-stamps" to="/my/passport">
        동네 스탬프
        {[1, 2, 3, 4, 5].map((i) => (
          <img
            key={i}
            src={"/v8/" + (stamps.includes(i) ? "stamp" : "empty") + "-" + i + ".png"}
            alt=""
          />
        ))}
        <span>{stamps.length} / 5</span>
      </Link>
      <Link to={paths.share} className="v-btn">
        이미지 카드로 만들기
      </Link>
      <Link to={paths.base} className="v-btn light">
        기지로 돌아가기
      </Link>
    </div>
  );
}

async function loadImage(name: string) {
  const img = new Image();
  img.src = asset(name === "seated" ? "cat.svg" : name + ".png");
  await img.decode();
  return img;
}

async function shareImage(count: string, stats: string) {
  const [room, cat, logo] = await Promise.all(["room", "seated", "logo"].map(loadImage));
  await Promise.all([
    document.fonts.load("700 16px Paperlogy"),
    document.fonts.load("400 13px Paperlogy"),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 1040;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 300, 520);
  ctx.drawImage(room, 85, 232, 260, 300, 20, 20, 260, 300);
  ctx.drawImage(cat, 102, 159, 96, 106);
  ctx.drawImage(logo, 20, 440);
  ctx.fillStyle = "#1c1c1e";
  ctx.font = "700 16px Paperlogy";
  ctx.fillText(count, 20, 357);
  ctx.fillStyle = "#636366";
  ctx.font = "400 13px Paperlogy";
  ctx.fillText(stats, 20, 388);
  return canvas.toDataURL("image/png");
}

export function Share() {
  const { cleared, stamps } = useGameStore();
  const count = "모은 카드 " + collected(cleared) + "장";
  const stats = "챕터 " + stamps.length + " · 스탬프 " + stamps.length;
  const [image, setImage] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    shareImage(count, stats)
      .then(setImage)
      .catch(() => setNotice("카드를 만들지 못했어요. 다시 시도해 주세요."));
  }, [count, stats]);
  async function action(share: boolean) {
    try {
      if (share) {
        const blob = await (await fetch(image)).blob();
        const file = new File([blob], "서울404.png", { type: "image/png" });
        if (!navigator.canShare?.({ files: [file] })) {
          setNotice("이 브라우저에서는 카드를 저장한 뒤 공유해 주세요.");
          return;
        }
        await navigator.share({ files: [file] });
      } else {
        await navigator.clipboard.writeText(location.origin + paths.discover);
        setNotice("서울404 시작 링크를 복사했어요.");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        setNotice("브라우저 권한을 확인해 주세요.");
    }
  }
  return (
    <div className="rm-page rm-share">
      <Header title="" back={paths.recap} />
      {image && (
        <>
          <img src={image} alt={count + " " + stats} />
          <div>
            <button onClick={() => action(true)}>
              <b>↗</b>스토리
            </button>
            <a href={image} download="서울404.png">
              <b>↓</b>저장
            </a>
            <button onClick={() => action(false)}>
              <b>↗</b>링크
            </button>
          </div>
        </>
      )}
      <p role="status">{notice}</p>
    </div>
  );
}
