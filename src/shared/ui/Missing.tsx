import { Link } from "react-router";
import { paths } from "../navigation/paths";

export function Missing() {
  return (
    <div className="v-missing">
      <img alt="" src="/v8/wink.webp" />
      <h1>여긴 아직 길이 없어요</h1>
      <Link className="v-btn" to={paths.discover} replace>
        서울 지도로
      </Link>
    </div>
  );
}
