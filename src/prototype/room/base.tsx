import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { paths } from "../../shared/navigation/paths";
import { games, useGameStore } from "../store";
import { Header } from "../ui";
import { Art, asset, categories, decor, Dialog, itemGroup, tints } from "./art";

function useRecovery() {
  const { next, completed, cleared } = useGameStore();
  const game = games.find((g) => g.code === next)!;
  const left = games.filter((g) => g.chapter === game.chapter && !cleared(g.code)).length;
  const percent = Math.round((completed / games.length) * 100);
  const finished = completed === games.length;
  return {
    game,
    percent,
    finished,
    name: game.code + " " + game.name,
    hint: finished
      ? "서울 데이터 복구 완료!"
      : (game.chapter ? "다음 큰 별까지 게임 " : "남은 보너스 게임 ") + left + "개",
  };
}

function Scene({
  items,
  mode = "base",
  selection,
  select,
}: {
  items: string[];
  mode?: "base" | "dress" | "furnish";
  selection?: string;
  select?: (name: string) => void;
}) {
  const {
    state: { color },
  } = useGameStore();
  const group = (index: number) => items.filter((item) => itemGroup(item) === index);
  const props = group(1).concat(group(2));
  return (
    <div className={"rm-scene rm-" + mode}>
      <div className="rm-bg">
        <div style={{ backgroundColor: tints[group(3)[0]] }} />
        <div style={{ backgroundColor: tints[group(4)[0]] }} />
      </div>
      <div className="rm-cat">
        <img alt="포포" src={asset(mode === "dress" ? "standing.svg" : "cat.svg")} />
        {color > 0 && (
          <span
            className="rm-coat"
            style={{ backgroundColor: ["", "#ff7300", "#ff3baa", "#d4fc4f", "#8b3fff"][color] }}
          />
        )}
        {group(0).map((name) => (
          <img
            key={name}
            alt={name}
            className={"rm-outfit-" + decor[0].indexOf(name)}
            src={asset(
              ["hat.svg", "nori.svg", "glasses.svg", "hanbok-earned.svg"][decor[0].indexOf(name)],
            )}
          />
        ))}
      </div>
      <div className="rm-shelf" data-dense={props.length > 6}>
        {props.map((item) => (
          <button
            key={item}
            disabled={!select}
            type="button"
            aria-label={item}
            aria-pressed={item === selection}
            onClick={() => select?.(item)}
            style={{ transform: items.includes("flip:" + item) ? "scaleX(-1)" : undefined }}
          >
            <Art name={item} />
          </button>
        ))}
      </div>
      <span className="rm-count">꾸민 물건 {items.filter((i) => itemGroup(i) >= 0).length}개</span>
    </div>
  );
}

export function Base() {
  const { state, completed, stars, cleared, next } = useGameStore();
  const { name, percent, hint, finished } = useRecovery();
  return (
    <div className="rm-page">
      <div className="rm-hero">
        <Scene items={state.equipped} />
        <div className="rm-title">
          <h1>포포의 기지</h1>
          <Link to={paths.customize} state={{ tab: 0 }}>
            ★ {stars} ·{" "}
            {stars >= 15 ? "착용 아이템 모두 획득" : "다음 아이템까지 " + (5 - (stars % 5)) + "개"}
          </Link>
        </div>
        <Link className="rm-edit" to={paths.customize}>
          꾸미기
        </Link>
      </div>
      <section className="rm-panel">
        <Link className="rm-progress" to={paths.recovery}>
          <b>
            서울 데이터 복구율 <strong>{percent}%</strong>
          </b>
          <span>
            {games.map((g) => (
              <i key={g.code} data-lit={cleared(g.code)} />
            ))}
          </span>
          {hint}
        </Link>
        <Link className="rm-play" to={finished ? paths.ending : paths.exploration} state={{ code: next }}>
          <span>
            {finished ? "엔딩 보기" : "게임하기"}
            <small>
              {finished ? "내 서울 탐사 기록" : (completed ? "이어서 하기 · " : "시작하기 · ") + name}
            </small>
          </span>
          <b>›</b>
        </Link>
        <Link className="rm-goods" to={paths.collection}>
          <b>모은 물건</b>
          {games
            .filter((g) => cleared(g.code))
            .slice(-4)
            .map((g) => (
              <Art key={g.code} name={g.item} />
            ))}
          <span>
            {completed} / {games.length} 〉
          </span>
        </Link>
        <Link className="rm-trip" to={paths.tripDates}>
          여행 날짜 <span>{state.trip ? state.trip.start + " ~ " + state.trip.end : "설정하기"} 〉</span>
        </Link>
      </section>
    </div>
  );
}

export function Customize() {
  const { state, update, cleared, stars, completed } = useGameStore();
  const nav = useNavigate();
  const { state: incoming } = useLocation();
  const outfit = decor[0].find((name, i) => incoming?.item === name && stars >= i * 5);
  const reward = outfit ?? games.find((g) => g.item === incoming?.item && cleared(g.code))?.item;
  const [items, setItems] = useState(() => {
    if (!reward || state.equipped.includes(reward)) return state.equipped;
    const rest = outfit ? state.equipped.filter((name) => itemGroup(name) !== 0) : state.equipped;
    return [...rest, reward];
  });
  const [tab, setTab] = useState<number>(incoming?.tab ?? (completed ? 1 : 0));
  const [selected, setSelected] = useState<string>(reward ?? "");
  const [info, setInfo] = useState("");
  function requirement(name: string) {
    const group = itemGroup(name);
    if (group === 0) return "별 " + decor[0].indexOf(name) * 5 + "개를 모으면 열려요.";
    const game = games.find((g) => g.item === name);
    if (game) return game.code + " " + game.name + "에서 별을 받으면 열려요.";
    return "포포의 기지에서 자유롭게 사용할 수 있어요.";
  }
  function locked(name: string) {
    if (tab === 0) return stars < decor[0].indexOf(name) * 5;
    if (tab === 1) return !cleared(games.find((g) => g.item === name)!.code);
    return false;
  }
  function choose(name: string) {
    if (locked(name)) {
      setInfo(name);
      return;
    }
    setSelected(name);
    if (items.includes(name)) return;
    const others = items.filter((i) => itemGroup(i) !== tab || tab === 1 || tab === 2);
    setItems([...others, name]);
  }
  const remove = () => {
    setItems(items.filter((i) => i !== selected && i !== "flip:" + selected));
    setSelected("");
  };
  const flip = () => {
    const key = "flip:" + selected;
    setItems(items.includes(key) ? items.filter((i) => i !== key) : [...items, key]);
  };
  const dress = tab === 0;
  return (
    <div className="rm-custom">
      <div className="rm-hero">
        <Scene
          items={items}
          mode={dress ? "dress" : "furnish"}
          selection={selected}
          select={
            dress
              ? undefined
              : (name) => {
                  setSelected(name);
                  setTab(itemGroup(name));
                }
          }
        />
        <div className="rm-tools">
          <Link to={paths.base} replace>
            취소
          </Link>
          <h1>꾸미기</h1>
          <button
            onClick={() => {
              update({ equipped: items });
              nav(paths.base, { replace: true });
            }}
          >
            저장
          </button>
        </div>
        {selected && (
          <div className="rm-actions">
            {items.includes(selected) && (
              <>
                {(tab === 1 || tab === 2) && <button onClick={flip}>돌리기</button>}
                <button onClick={remove}>{dress ? "벗기기" : "빼기"}</button>
              </>
            )}
            <button onClick={() => setInfo(selected)}>정보</button>
          </div>
        )}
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
        <div className="rm-options">
          {decor[tab].map((item, i) => (
            <button
              key={item}
              aria-pressed={items.includes(item)}
              aria-label={item}
              onClick={() => choose(item)}
            >
              <Art name={item} locked={locked(item)} />
              {dress && locked(item) ? "★ " + i * 5 : item}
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
          <p>{requirement(info)}</p>
          <button className="v-btn" onClick={() => setInfo("")}>
            확인
          </button>
        </Dialog>
      )}
    </div>
  );
}

// V8 복구 회로의 382 × 460 좌표계에서 각 신호등과 배선을 게임 순서대로 연결합니다.
const nodes = [
  [79, 114],
  [69, 128],
  [59, 142],
  [49, 156],
  [308, 114],
  [318, 128],
  [328, 142],
  [288, 262],
  [272, 252],
  [181, 352],
  [191, 336],
  [201, 320],
  [94, 262],
  [110, 252],
  [126, 242],
  [171, 118],
  [211, 118],
];
const traces = [
  "M79 92V168L99 188H131",
  "M69 92V178L89 198H131",
  "M59 92V188L79 208H131",
  "M49 92V198L69 218H131",
  "M308 92V168L288 188H251",
  "M318 92V178L298 198H251",
  "M328 92V188L308 208H251",
  "M325 318V282L305 262H251",
  "M335 318V272L315 252H251",
  "M181 390V285",
  "M191 390V285",
  "M201 390V285",
  "M62 318V282L82 262H131",
  "M52 318V272L72 252H131",
  "M42 318V262L62 242H131",
  "M171 118V165",
  "M211 118V165",
];
export function Recovery() {
  const { completed, cleared, stamps, next } = useGameStore();
  const { name, percent, finished } = useRecovery();
  const color = (lit: boolean, active: boolean) => (lit ? "#d4fc4f" : active ? "#fff" : "#48484a");
  return (
    <div className="rm-recovery">
      <Header title="서울 데이터 복구" back={paths.base} />
      <strong>{percent}%</strong>
      <p>
        게임 {games.length}개 중 {completed}개를 깼어요
      </p>
      <svg viewBox="0 0 382 460" aria-label="서울 데이터 복구 회로" role="img">
        <image href={asset("board.png")} width="382" height="460" />
        {games.map(({ code }, i) => {
          const [x, y] = nodes[i];
          const fill = color(cleared(code), next === code);
          return (
            <g key={code}>
              <path d={traces[i]} stroke={fill} strokeWidth="3.5" fill="none" />
              <path
                d="M-6-4h2v-2h8v2h2v8h-2v2h-8v-2h-2Z M-2-2v4h4v-4Z"
                transform={"translate(" + x + "," + y + ")"}
                fill={fill}
                fillRule="evenodd"
              />
            </g>
          );
        })}
        {[
          [32, 44],
          [286, 44],
          [298, 318],
          [159, 390],
          [20, 318],
        ].map(([x, y], i) => (
          <g
            key={i}
            transform={"translate(" + x + "," + y + ")"}
            fill={color(stamps.includes(i + 1), !finished && next.startsWith(String(i + 1)))}
          >
            {[10, 20, 30, 40, 50].map((n) => (
              <rect key={n} width="4" height="48" x={n} />
            ))}
            <rect y="6" width="64" height="36" />
            <rect x="4" y="10" width="56" height="28" fill="#1c1c1e" />
          </g>
        ))}
      </svg>
      <section>
        <b>{finished ? "서울 데이터 복구 완료!" : name}</b>
        <p>
          {finished ? "여행의 마지막 이야기를 만나 보세요" : "이 게임을 깨면 별이 켜지고 회로가 이어져요"}
        </p>
      </section>
      <Link className="v-btn" to={finished ? paths.ending : paths.exploration} state={{ code: next }}>
        {finished ? "엔딩 보기" : "게임하러 가기"}
      </Link>
    </div>
  );
}
export function TripDates() {
  const { state, update } = useGameStore();
  const nav = useNavigate();
  const [start, setStart] = useState(state.trip?.start ?? "");
  const [end, setEnd] = useState(state.trip?.end ?? "");
  return (
    <div className="rm-page">
      <Header title="여행 날짜" back={paths.base} />
      <form
        className="rm-dates"
        onSubmit={(e) => {
          e.preventDefault();
          update({ trip: { start, end } });
          nav(paths.base, { replace: true });
        }}
      >
        <label>
          시작일
          <input required type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label>
          종료일
          <input required type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
        </label>
        <div className="rm-buttons">
          <Link className="v-btn soft" to={paths.base} replace>
            취소
          </Link>
          <button type="submit" className="v-btn">
            저장
          </button>
        </div>
      </form>
    </div>
  );
}
