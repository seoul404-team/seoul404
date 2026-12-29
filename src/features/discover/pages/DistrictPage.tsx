import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigate, useNavigationType, useParams } from "react-router";
import { href } from "../../../shared/navigation/paths";
import { byId, District, useTravel } from "../../places";
import { courseCover, courseStops, isWalkingCourse, walkingCourses } from "../data/courses";

export function DistrictPage() {
  const { districtId } = useParams();
  const { state, key } = useLocation();
  const action = useNavigationType();
  const navigate = useNavigate();
  const { locked, isOpen } = useTravel();
  const pin = byId(state?.lockedPin);
  const openId = pin?.game && pin.area === districtId && locked(pin) ? pin.id : undefined;
  const opened = useRef<string | undefined>(undefined);

  // 지도에서 처음 들어올 때만 동네 위에 카드를 쌓는다. 뒤로/앞으로 이동은 기록 그대로 둔다.
  useLayoutEffect(() => {
    if (!openId || action !== "PUSH" || opened.current === key) return;
    opened.current = key;
    void navigate(href.place(openId), { state: { districtKey: key } });
  }, [openId, action, navigate, key]);

  const course = isWalkingCourse(districtId) ? {
    id: districtId, name: walkingCourses[districtId].name, count: courseStops(districtId).length,
    cover: courseCover(districtId, undefined, isOpen),
  } : undefined;
  return <District area={districtId ?? ""} course={course} />;
}
