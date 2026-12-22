import { Link } from "react-router";
import { href, paths } from "../../../shared/navigation/paths";
import { Dialog } from "../../../shared/ui/Dialog";
import { findPlace, usePlaces } from "../../places";
import { useGameStore } from "../../progress";
import { region, title, type Card } from "../model/cards";
import { Art } from "./Art";

export function CardDialog({ card, close }: { card: Card; close: () => void }) {
  usePlaces();
  const { cleared, canPlay } = useGameStore();
  const { game, place } = card;
  const dest = findPlace(game);
  if (!cleared(game.code))
    return (
      <Dialog close={close} label="아직 못 얻은 카드">
        <div className="rm-locked">
          <Art name={title(card)} place={place ? game : undefined} locked />
          <h2>아직 못 얻은 카드야</h2>
          <p>
            {region(game)} · {game.place && "장소 카드 + "}물건 카드
            <br />
            {game.code} {game.name}에서 별 1개를 받으면 얻어요
          </p>
          <Link className="v-btn" to={paths.exploration} state={{ code: game.code }}>
            {canPlay(game.code) ? "게임하러 가기" : "잠금 해제 방법 보기"}
          </Link>
          <small>힌트 · {dest?.hint || game.tip}</small>
        </div>
      </Dialog>
    );
  return (
    <Dialog close={close} label={title(card)}>
      <h2>{title(card)}</h2>
      <p>
        {region(game)} · {game.code} {game.name}에서 받았어요
      </p>
      <div className="rm-story">
        <Art name={title(card)} place={place ? game : undefined} size="lg" />
        <div>
          {place
            ? dest?.hint
            : game.code === "2-1"
              ? "겨울 시장에서 줄 서서 먹는 꿀호떡을 닮은 쿠션이에요."
              : region(game) + "에서 받은 " + game.item + "을 포포의 기지에 놓아 보세요."}
          <br />
          <br />팁 · {game.code === "2-1" ? "시장 노점은 현금이 편해요" : (dest?.tip ?? game.tip)}
        </div>
      </div>
      <div className="rm-buttons">
        {dest && (
          <Link to={href.place(dest.id)} className="v-btn soft">
            {place ? "장소 보기" : "같이 받은 장소"}
          </Link>
        )}
        <Link to={paths.customize} state={{ tab: 1, item: game.item }} className="v-btn">
          방에 놓기
        </Link>
      </div>
    </Dialog>
  );
}
