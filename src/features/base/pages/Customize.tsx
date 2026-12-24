import { baseCopy } from "../data/copy";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Dialog } from "../../../shared/ui/Dialog";
import { Art } from "../../collection";
import { games, starsPerItem } from "../../games";
import { useGameStore } from "../../progress";
import { availableDecor, categories, decor, itemGroup } from "../model/decor";
import { arrange, equip, nextDirection, sprites } from "../model/room";
import { RoomSprite, type RoomEditor } from "../ui/RoomItem";
import { Scene } from "../ui/Scene";

export function Customize() {
  const { state, update, cleared, stars, completed } = useGameStore();
  const copy = baseCopy(state.language);
  const { t, label } = copy;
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
    if (game) return t(owned.has(name) ? "reward" : "earn", game.number + " " + label(game.name));
    if (itemGroup(name) === 0) {
      const count = decor[0].indexOf(name) * starsPerItem;
      return count === 0 ? t("first") : t(owned.has(name) ? "worn" : "need", count);
    }
    return t(itemGroup(name) === 2 ? "furniture" : "free");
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
    <div lang={copy.lang} className="rm-custom">
      <div className="rm-hero">
        <Scene items={items} draft={room} mode={dress ? "dress" : "furnish"} editor={editor} />
        <div className="rm-tools">
          <Link to={paths.base} replace aria-label={t("cancel")}>
            <span>{t("cancel")}</span>
          </Link>
          <h1>{t("decorate")}</h1>
          <button
            aria-label={copy.save}
            onClick={() => {
              update({ equipped: items, room });
              nav(paths.base, { replace: true });
            }}
          >
            <span>{copy.save}</span>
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
              {copy.tabs[i]}
            </button>
          ))}
        </div>
        <div className="rm-options" key={tab}>
          {decor[tab].map((item, i) => (
            <button
              key={item}
              aria-pressed={items.includes(item)}
              aria-label={label(item)}
              onClick={() => choose(item)}
            >
              {!owned.has(item) ? (
                <span className="rm-art rm-option-lock" aria-hidden="true" />
              ) : sprites[item] ? (
                <span className="rm-art">
                  <RoomSprite name={item} />
                </span>
              ) : (
                <Art name={item} />
              )}
              {!owned.has(item) ? (dress ? "★ " + i * starsPerItem : "???") : label(item)}
            </button>
          ))}
        </div>
        <p>
          {copy.tips[tab]}
        </p>
      </section>
      {info && (
        <Dialog label={label(info)} close={() => setInfo("")}>
          <h2>{label(info)}</h2>
          <p>{description(info)}</p>
          <button className="v-btn" onClick={() => setInfo("")}>
            {t("ok")}
          </button>
        </Dialog>
      )}
    </div>
  );
}
