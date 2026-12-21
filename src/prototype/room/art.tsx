import { type ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { paths } from "../../shared/navigation/paths";
import { places } from "../travel/catalog";
import { games, type Game } from "../store";
import bike from "../engine/media/bkObj.png";
import market from "../engine/media/ppObj.png";
import sweets from "../engine/media/5-1-4.png";
import food from "../engine/media/5-2-5.png";
import ramen from "../engine/media/rmObj.png";
import o from "../engine/media/qzO.png";
import x from "../engine/media/qzX.png";

export const asset = (name: string) => "/v8/room/" + name;
export const findPlace = (game: Game) =>
  places.find((p) => p.name === game.place) ?? places.find((p) => p.game === game.code);
export const cardCount = games.reduce((n, g) => n + (g.place ? 2 : 1), 0);
export const collected = (cleared: (code: string) => boolean) =>
  games.reduce((n, g) => n + (cleared(g.code) ? (g.place ? 2 : 1) : 0), 0);

export const categories = ["착용", "서울템", "가구", "벽지", "바닥"];
export const decor = [
  ["갓", "노리개", "선글라스", "한복"],
  games.map((g) => g.item),
  ["벤치", "망원경"],
  ["은색", "하늘색", "보라색"],
  ["은색 바닥", "연두 바닥", "분홍 바닥"],
];
export const itemGroup = (name: string) => decor.findIndex((group) => group.includes(name));

// 아이템 전용 도형이 없는 경우 게임 스프라이트의 해당 영역을 사용합니다.
type Tile = [
  image: string,
  width: number,
  height: number,
  col: number,
  row: number,
  w: number,
  h: number,
];
const tiles: Record<string, Tile> = {
  "한강 라면": [ramen, 785, 58, 0, 0, 99, 58],
  따릉이: [bike, 621, 58, 489, 0, 59, 58],
  쇼핑백: [market, 849, 92, 568, 0, 25, 39],
  달고나: [sweets, 176, 120, 135, 1, 20, 26],
  포장마차: [food, 88, 120, 0, 4, 46, 37],
  "소원 동전": [bike, 621, 58, 550, 1, 15, 15],
  벤치: [bike, 621, 58, 278, 0, 39, 26],
};

function Sprite({ tile: [src, sw, sh, l, t, w, h] }: { tile: Tile }) {
  return (
    <span className="rm-sprite" style={{ aspectRatio: w / h, width: Math.min(74, (74 * w) / h) + "%" }}>
      <img
        src={src}
        alt=""
        style={{
          width: (sw / w) * 100 + "%",
          height: (sh / h) * 100 + "%",
          left: (-l / w) * 100 + "%",
          top: (-t / h) * 100 + "%",
        }}
      />
    </span>
  );
}

const icons: Record<string, string> = {
  갓: "hat-small.svg",
  노리개: "nori.svg",
  선글라스: "glasses.svg",
  한복: "hanbok.svg",
  자물쇠: "padlock.svg",
  "돈까스 접시": "cutlet.svg",
  케이블카: "cable.png",
  "계단 블록": "../travel/stair.png",
  "호떡 쿠션": "hotteok.svg",
  "한강 라면": "ramen.svg",
  드론: "drone.svg",
  신호등: "../stamp-3.png",
  책장: "../travel/books.png",
  교통카드: "ticket.png",
  도마: "food.svg",
  망원경: "telescope.svg",
};
export const tints: Record<string, string> = {
  하늘색: "#75b7e6",
  보라색: "#c4a0e5",
  "연두 바닥": "#d4fc4f",
  "분홍 바닥": "#ff94c4",
  은색: "#bdbdbd",
  "은색 바닥": "#a4a4a4",
};

export function Art({
  name,
  place,
  locked = false,
  size = "normal",
}: {
  name: string;
  place?: Game;
  locked?: boolean;
  size?: "lg" | "sm" | "normal";
}) {
  const dest = place && findPlace(place);
  if (locked && dest?.area === "namsan" && dest.game) {
    return (
      <span className="rm-art" data-locked="true">
        <img className="rm-shadow" src={"/v8/travel/" + dest.id + "-locked.png"} alt="" />
      </span>
    );
  }
  if (
    locked &&
    ((place && !["2-2", "2-3"].includes(place.code)) ||
      ["케이블카", "계단 블록", "책장", "신호등", "교통카드"].includes(name))
  ) {
    return (
      <span className="rm-art" data-locked="true">
        <img className="rm-shape" src={place ? "/v8/profile/Pin.svg" : "/v8/collection.svg"} alt="" />
      </span>
    );
  }
  let src = asset(icons[name] ?? "book.png");
  if (name === "한복" && !locked) src = asset("hanbok-earned.svg");
  if (name === "호떡 쿠션" && size !== "normal") src = asset("hotteok-" + size + ".svg");
  if (place) {
    src = findPlace(place)?.thumb ?? "/v8/travel/stair.png";
    if (place.code === "2-1") src = asset("alley.png");
    if (locked && place.code === "2-2") src = asset("bench.svg");
    if (locked && place.code === "2-3") src = asset("telescope.svg");
  }
  return (
    <span className="rm-art" data-locked={locked}>
      {name === "OX 팻말" ? (
        <span className="rm-ox">
          <img alt="" src={o} />
          <img alt="" src={x} />
        </span>
      ) : tiles[name] && !(locked && name === "한강 라면") ? (
        <Sprite tile={tiles[name]} />
      ) : tints[name] ? (
        <span style={{ backgroundColor: tints[name] }} />
      ) : (
        <img
          src={src}
          alt=""
          className={
            place && !locked
              ? place.code === "2-1"
                ? "rm-alley"
                : "rm-photo"
              : name === "케이블카" && !locked
                ? "rm-cable"
                : ""
          }
        />
      )}
    </span>
  );
}

export function Dialog({
  children,
  close,
  kind = "sheet",
  label,
}: {
  children: ReactNode;
  close: () => void;
  kind?: "sheet" | "intro" | "unlock";
  label: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal?.();
    return () => el?.close?.();
  }, []);
  return (
    <dialog
      ref={ref}
      className={"rm-dialog rm-" + kind}
      aria-label={label}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <article>
        {kind === "sheet" && <button className="rm-handle" aria-label="닫기" onClick={close} />}
        {children}
      </article>
    </dialog>
  );
}

export function Unlock({ total, delta }: { total: number; delta: number }) {
  const [dismissed, setDismissed] = useState(false);
  const tier = Math.floor(total / 5);
  const name = decor[0][tier];
  if (dismissed || !name || !tier || total - delta >= tier * 5) return null;
  const close = () => setDismissed(true);
  return (
    <Dialog label="아이템 열림" kind="unlock" close={close}>
      <Art name={name} />
      <h2>
        {name}
        {tier === 1 ? "가" : "이"} 열렸어요!
      </h2>
      <p>
        별 {total}개를 모았어요{tier < 3 && " · 다음은 ★ " + (tier + 1) * 5}
      </p>
      <Link className="v-btn" onClick={close} to={paths.customize} state={{ tab: 0, item: name }}>
        바로 입히기
      </Link>
      <button className="v-btn soft" onClick={close}>
        나중에
      </button>
    </Dialog>
  );
}
