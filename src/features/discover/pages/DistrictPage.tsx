import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigate, useNavigationType, useParams } from "react-router";
import { href } from "../../../shared/navigation/paths";
import { areas, byId, District, title, useTravel } from "../../places";
import { courseCover, courses, courseStops, recommendations } from "../data/courses";
import { useDiscoveryCopy } from "../hooks/useDiscoveryCopy";

export function DistrictPage() {
  const { districtId } = useParams();
  const { state, key } = useLocation();
  const action = useNavigationType();
  const navigate = useNavigate();
  const { locked, isOpen } = useTravel();
  const { tr, fill } = useDiscoveryCopy();
  const pin = byId(state?.lockedPin);
  const openId = pin?.game && pin.area === districtId && locked(pin) ? pin.id : undefined;
  const opened = useRef<string | undefined>(undefined);

  // 지도에서 처음 들어올 때만 동네 위에 카드를 쌓는다. 뒤로/앞으로 이동은 기록 그대로 둔다.
  useLayoutEffect(() => {
    if (!openId || action !== "PUSH" || opened.current === key) return;
    opened.current = key;
    void navigate(href.place(openId), { state: { districtKey: key } });
  }, [openId, action, navigate, key]);

  // 발견 시트의 추천 코스와 같은 코스를 같은 순서로 보여 준다.
  const area = districtId && areas.includes(districtId) ? districtId : undefined;
  const list = area ? recommendations(area).map(({ id }) => {
    const stops = courseStops(id, area);
    const count = stops.length;
    const note = id === "rain" ? fill("실내 {}곳", count)
      : id !== "hidden" ? fill("{}곳을 걸어서 돌아봐요", count)
      : (stops.some(locked) ? tr("게임을 깨면 열려요") + " · " : "") + fill("{}곳", count);
    return { id, name: fill(courses[id].name, tr(title(area))), note, first: stops[0], cover: courseCover(id, area, isOpen) };
  }) : [];
  return <District area={districtId ?? ""} courses={list} />;
}
