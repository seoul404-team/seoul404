import { asset } from "../../../shared/assets/room";
import { rewardSprites, type Game } from "../../games";
import { findPlace } from "../../places";
import { icons, tiles, tints, type Tile } from "../data/art";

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
    src = dest?.thumb ?? "/v8/travel/stair.png";
    if (place.code === "2-1") src = asset("alley.png");
    if (locked && place.code === "2-2") src = asset("bench.svg");
    if (locked && place.code === "2-3") src = asset("telescope.svg");
  }
  return (
    <span className="rm-art" data-locked={locked}>
      {name === "OX 팻말" ? (
        <span className="rm-ox">
          <img alt="" src={rewardSprites.o} />
          <img alt="" src={rewardSprites.x} />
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
