import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Dialog } from "../../../shared/ui/Dialog";
import { Art } from "../../collection";
import { games } from "../../games";
import { useGameStore } from "../../progress";
import { availableDecor, categories, decor, itemGroup } from "../model/decor";
import { arrange, equip, nextDirection, sprites } from "../model/room";
import { RoomSprite, type RoomEditor } from "../ui/RoomItem";
import { RoomAccessory } from "../ui/RoomPopo";
import { Scene } from "../ui/Scene";

export function Customize() {
  const { state, update, cleared, stars, completed } = useGameStore();
  const nav = useNavigate();
  const { state: incoming } = useLocation();
  const { owned, equipped } = availableDecor(state.equipped, stars, cleared);
  const reward = [...decor[0], ...decor[1]].find((name) => incoming?.item === name && owned.has(name));
  const [draft, setDraft] = useState(() => {
    const saved = reward ? equip(equipped, reward) : equipped;
    return { items: saved.filter((name) => itemGroup(name) >= 0), room: arrange(saved, state.room) };
  });
  const { items, room } = draft;
  const [tab, setTab] = useState<number>(incoming?.tab ?? (completed ? 1 : 0));
  const [selected, setSelected] = useState(reward ?? "");
  const [info, setInfo] = useState("");
  const dress = tab === 0;

  function description(name: string) {
    const game = games.find((g) => g.item === name);
    if (game) {
      return (
        game.code +
        " " +
        game.name +
        (owned.has(name) ? "에서 받은 서울템이에요." : "에서 별을 받으면 열려요.")
      );
    }
    if (itemGroup(name) === 0) {
      const count = decor[0].indexOf(name) * 5;
      if (count === 0) return "포포가 처음 받은 선물이에요.";
      return (
        "별 " + count + (owned.has(name) ? "개를 모아 받은 착용 아이템이에요." : "개를 모으면 열려요.")
      );
    }
    return itemGroup(name) === 2
      ? "기본 가구예요. 원하는 곳으로 끌어서 놓을 수 있어요."
      : "포포의 기지에서 자유롭게 사용할 수 있어요.";
  }

  function changeItems(next: string[]) {
    setDraft({ items: next, room: arrange(next, room) });
  }
  function choose(name: string) {
    if (!owned.has(name)) return setInfo(name);
    if (items.includes(name)) return editor.remove(name);
    setSelected(name);
    changeItems(equip(items, name));
  }

  const editor: RoomEditor = {
    selected,
    select(name) {
      setSelected(name);
      if (!dress && room.props[name]) setTab(itemGroup(name));
    },
    move(name, position) {
      setDraft((current) => ({
        ...current,
        room: { ...current.room, props: { ...current.room.props, [name]: position } },
      }));
    },
    turn(name) {
      const prop = room.props[name];
      if (prop) editor.move(name, { ...prop, direction: nextDirection(prop.direction) });
      else setDraft({ items, room: { ...room, popoDirection: nextDirection(room.popoDirection) } });
    },
    remove(name) {
      changeItems(items.filter((i) => i !== name));
      setSelected("");
    },
    info: setInfo,
  };

  return (
    <div className="rm-custom">
      <div className="rm-hero">
        <Scene items={items} draft={room} mode={dress ? "dress" : "furnish"} editor={editor} />
        <div className="rm-tools">
          <Link to={paths.base} replace>
            취소
          </Link>
          <h1>꾸미기</h1>
          <button
            onClick={() => {
              update({ equipped: items, room });
              nav(paths.base, { replace: true });
            }}
          >
            저장
          </button>
        </div>
      </div>
      <section className="rm-drawer">
        <div className="rm-chips">
          {categories.map((label, i) => (
            <button
              key={label}
              aria-pressed={tab === i}
              onClick={() => {
                setTab(i);
                setSelected("");
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="rm-options" key={tab}>
          {decor[tab].map((item, i) => (
            <button
              key={item}
              aria-pressed={items.includes(item)}
              aria-label={item}
              onClick={() => choose(item)}
            >
              {dress || sprites[item] ? (
                <span className="rm-art" data-locked={!owned.has(item)}>
                  {dress ? <RoomAccessory name={item} /> : <RoomSprite name={item} />}
                </span>
              ) : (
                <Art name={item} locked={!owned.has(item)} />
              )}
              {dress && !owned.has(item) ? "★ " + i * 5 : item}
            </button>
          ))}
        </div>
        <p>
          {dress
            ? "별을 5개 모을 때마다 하나씩 열려요"
            : tab === 1
              ? "서울템은 게임을 깨면 하나씩 받아요"
              : "원하는 " + categories[tab] + "를 골라 보세요"}
        </p>
      </section>
      {info && (
        <Dialog label={info} close={() => setInfo("")}>
          <h2>{info}</h2>
          <p>{description(info)}</p>
          <button className="v-btn" onClick={() => setInfo("")}>
            확인
          </button>
        </Dialog>
      )}
    </div>
  );
}
