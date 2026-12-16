import { useState } from "react";
import { Link, useLoaderData, useLocation, useParams } from "react-router";
import { paths, href } from "../../../shared/navigation/paths";
import { mapState, readFocus } from "../../../shared/navigation/state";
import { Page } from "../../../shared/ui/Page";
import { PlaceLinks } from "../ui/PlaceLinks";
import type { Catalog, Area, Guide } from "../api/catalog";

export function DiscoverPage() {
  const { places, courses, districts } = useLoaderData<Catalog>();
  const focus = readFocus(useLocation().state);
  const selected = (focus?.kind === "course" ? courses : places).find(
    (x) => x.id === focus?.id,
  );
  return (
    <Page title="서울 발견">
      <p>
        {selected
          ? "지도에서 선택한 대상 · " + selected.title
          : "서울 지도 · 동네와 코스를 골라보세요."}
      </p>
      {districts.map((d) => (
        <Link to={href.district(d.id)} key={d.id}>
          {d.title}
        </Link>
      ))}
      <Link to={paths.placeList}>장소 목록</Link>
      <Link to={paths.guides}>여행 가이드</Link>
      <h2>추천 코스</h2>
      {courses.map((c) => (
        <Link to={href.course(c.id)} key={c.id}>
          {c.title}
        </Link>
      ))}
    </Page>
  );
}
export function AreaPage() {
  const area = useLoaderData<Area>();
  const { courseId } = useParams();
  return (
    <Page title={area.title} back={paths.discover}>
      <PlaceLinks places={area.places} />
      {courseId && (
        <Link to={paths.discover} state={mapState("course", courseId)}>
          지도에서 보기
        </Link>
      )}
    </Page>
  );
}
export function PlaceListPage() {
  const { places } = useLoaderData<Catalog>();
  const [filter, setFilter] = useState("전체");
  return (
    <Page title="장소 목록" back={paths.discover}>
      <div className="choices">
        {["전체", ...new Set(places.map((p) => p.category))].map((x) => (
          <button
            aria-pressed={filter === x}
            key={x}
            onClick={() => setFilter(x)}
          >
            {x}
          </button>
        ))}
      </div>
      <PlaceLinks
        places={places.filter(
          (p) => filter === "전체" || p.category === filter,
        )}
      />
    </Page>
  );
}
export function GuideListPage() {
  const { guides } = useLoaderData<Catalog>();
  return (
    <Page title="여행 가이드" back={paths.discover}>
      {guides.map((g) => (
        <Link to={href.guide(g.id)} key={g.id}>
          {g.title}
        </Link>
      ))}
    </Page>
  );
}
export function GuidePage() {
  const guide = useLoaderData<Guide>();
  return (
    <Page title={guide.title} back={paths.guides}>
      <p>{guide.body}</p>
    </Page>
  );
}
