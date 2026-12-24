import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";
import { placeArtSrc } from "../data/catalog";

// 종합 3638:86597 · 도트가 지정된 상세 화면만 연결한다. 장소 목록의 정렬이나 분류는 바뀔 수 있다.
const poses = {
  peek: { text: "여기야!", ids: ["tower", "cable", "hanok", "library", "market-shinheung", "stair", "books"] },
  run: { text: "같이 걷자!", ids: ["park"] },
  hop: { text: "맛있겠다!", ids: ["tonkatsu", "mokmyeok", "burger", "haebang", "sikdang", "noodles", "huam"] },
  walk: { text: "쉬어 가자!", ids: ["comfortable", "oit", "space", "piknic", "typewriter", "bakery", "mooni", "huam-art"] },
  jump: { text: "찾았다!", ids: ["ilmi", "jamdubong"] },
};
const poseByPlace = new Map(
  Object.entries(poses).flatMap(([pose, { text, ids }]) => ids.map(id => [id, { pose, text }] as const)),
);

export function hasPlaceScene(id: string) {
  return poseByPlace.has(id);
}

export function PlacePopo({ id }: { id: string }) {
  const { tr } = useDiscoveryCopy();
  const scene = poseByPlace.get(id);
  if (!scene) return null;
  const { pose, text } = scene;
  // 폴짝과 점프는 같은 도트 원화에 서로 다른 표시 구간을 쓴다.
  const sprite = pose === "jump" ? "hop" : pose;
  return (
    <div className="tv-popo" data-pose={pose} aria-hidden="true">
      <i className="tv-cloud" />
      <i className="tv-spark" />
      <i className="tv-spark" />
      <i className="tv-spark" />
      <div className="tv-popo-line">
        <img src={placeArtSrc(`/v8/confirmed/place-${sprite}.webp`)} alt="" />
        <span>{tr(text)}</span>
      </div>
    </div>
  );
}
