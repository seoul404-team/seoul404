import { Link, useParams } from "react-router";
import { paths } from "../../../shared/navigation/paths";
import { Header } from "../../../shared/ui/Header";
import { Missing } from "../../../shared/ui/Missing";
import { guides } from "../data/guides";

export function Guide() {
  const { guideId } = useParams();
  const data = guides.find((g) => g.id === guideId);
  if (!data) return <Missing />;
  return (
    <article className="tv-guide">
      <Header title="" back={paths.guides} />
      <h1>{data.title}</h1>
      <p>
        {data.type} · {data.steps.length}스텝
      </p>
      {data.steps.map(([title, caption], i) => (
        <section className="tv-step" key={title}>
          {data.placeholder &&
            (i < 4 ? (
              <img src={"/v8/travel/" + data.id + (i + 1) + ".webp"} alt="" />
            ) : (
              <span>{data.placeholder}</span>
            ))}
          <div>
            <strong>
              {i + 1}. {title}
            </strong>
            <p>{caption}</p>
          </div>
        </section>
      ))}
      <aside>{data.tip}</aside>
      {data.id === "emergency" && (
        <Link style={{ marginTop: 20 }} className="v-btn" to={paths.emergency}>
          긴급 연락처
        </Link>
      )}
    </article>
  );
}
