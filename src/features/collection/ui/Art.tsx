import { asset } from "../../../shared/assets/room";
import { rewardSprites, type Game } from "../../games";
import { findPlace, usePlaces } from "../../places";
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
  size?: "sm" | "normal";
}) {
  usePlaces();
  const dest = place && findPlace(place);
  if (locked && dest?.lockedThumb) {
    return (
      <span className="rm-art" data-locked="true">
        <img className="rm-shadow rm-place" src={dest.lockedThumb} alt="" />
      </span>
    );
  }
  if (locked && (place || ["케이블카", "계단 블록", "책장"].includes(name))) {
    return (
      <span className="rm-art" data-locked="true">
        <img className="rm-shape" src={place ? "/v8/profile/Pin.svg" : "/v8/collection.svg"} alt="" />
      </span>
    );
  }
  let src = asset(icons[name] ?? "book.webp");
  if (name === "호떡 쿠션" && size !== "normal") src = asset("hotteok-" + size + ".svg");
  if (place) src = dest?.thumb ?? "/v8/profile/Pin.svg";
  return (
    <span className="rm-art" data-locked={locked}>
      {name === "OX 팻말" ? (
        <span className="rm-ox">
          <img alt="" src={rewardSprites.o} />
          <img alt="" src={rewardSprites.x} />
        </span>
      ) : tiles[name] ? (
        <Sprite tile={tiles[name]} />
      ) : tints[name] ? (
        <span style={{ backgroundColor: tints[name] }} />
      ) : (
        <img
          src={src}
          alt=""
          className={
            place && !locked
              ? "rm-photo"
              : name === "케이블카" && !locked
                ? "rm-cable"
                : ""
          }
        />
      )}
    </span>
  );
}
