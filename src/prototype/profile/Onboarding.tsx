import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { paths } from "../../shared/navigation/paths";
import { useGameStore } from "../store";
import { Header } from "../ui";

const providers = [
  ["Kakao", "카카오", "카카오로 계속하기"],
  ["Google", "Google", "구글로 계속하기"],
  ["Apple", "Apple", "애플로 계속하기"],
];

function Social({ next }: { next?: () => void }) {
  const { update } = useGameStore();
  return (
    <section className="pr-social">
      {providers.map(([icon, name, label]) => (
        <button
          key={icon}
          className="v-btn light"
          onClick={() => {
            update({ linked: name });
            next?.();
          }}
        >
          <img width="20" height="20" alt="" src={"/v8/profile/" + icon + ".svg"} />
          {next ? label : name + "로 연결하기"}
        </button>
      ))}
      <small>체험용 버튼입니다. 실제 계정과 연결되지 않아요.</small>
    </section>
  );
}

export function Account() {
  const { state, update } = useGameStore();
  return (
    <div className="pr-settings pr-account">
      <Header title="계정 연결" back={paths.my} />
      <div className="pr-status">
        <strong>
          {state.linked ? state.linked + " 계정 연결 체험 중" : "지금은 게스트로 쓰고 있어요"}
        </strong>
        <p>이 기기에만 기록이 남아 있어요</p>
      </div>
      {state.linked ? (
        <button className="v-btn light" onClick={() => update({ linked: "" })}>
          연결 해제
        </button>
      ) : (
        <>
          <p>연결할 계정을 선택해 주세요</p>
          <Social />
        </>
      )}
    </div>
  );
}

export function Language({ next }: { next?: () => void }) {
  const { state, update } = useGameStore();
  const [choice, choose] = useState(state.language);
  const languages = next
    ? ["한국어", "English", "日本語", "中文"]
    : ["English", "한국어", "日本語", "中文"];
  return (
    <div className={"pr-settings pr-lang" + (next ? " pr-welcome" : "")}>
      {next ? (
        <>
          <button className="pr-skip" onClick={next}>
            SKIP
          </button>
          <header>
            <img src="/v8/profile/gaze.svg" alt="" />
            <h1>
              어느 별에서
              <br />
              왔냥?
            </h1>
            <p>설정에서 언제든 바꿀 수 있어요</p>
          </header>
        </>
      ) : (
        <Header title="언어" back={paths.my} />
      )}
      <div className="pr-choices">
        {languages.map((lang) => (
          <button
            key={lang}
            aria-pressed={choice === lang}
            onClick={() => {
              choose(lang);
              if (!next) update({ language: lang });
            }}
          >
            {lang}
          </button>
        ))}
      </div>
      {next && (
        <button
          className="v-btn"
          onClick={() => {
            update({ language: choice });
            next();
          }}
        >
          이 언어로 할래요
        </button>
      )}
    </div>
  );
}

// 흐름은 V8 3455:45702 → 46670 → 46544 → 46785 → 46564 → 46897.
export function Onboarding({ replay = false }: { replay?: boolean }) {
  const [step, go] = useState(replay ? 2 : 0);
  const { update } = useGameStore();
  const navigate = useNavigate();
  useEffect(() => {
    if (step !== 0 && step !== 2) return;
    const delay = window.setTimeout(() => go(step + 1), step === 0 ? 1500 : 3200);
    return () => window.clearTimeout(delay);
  }, [step]);
  if (step === 0)
    return (
      <button className="pr-splash" aria-label="서울404 시작" onClick={() => go(1)}>
        <img src="/v8/profile/wordmark.svg" alt="SEOUL404" />
      </button>
    );
  if (step === 1) return <Language next={() => go(2)} />;
  if (step === 2)
    return (
      <div className="pr-film">
        <img src="/v8/profile/intro.png" alt="서울에 도착한 포포" />
        <button className="pr-skip" onClick={() => go(3)}>
          SKIP
        </button>
      </div>
    );
  if (step === 3)
    return (
      <div className="pr-settings pr-welcome pr-guest">
        <header>
          <h1>
            가입 없이
            <br />
            바로 시작할까냥?
          </h1>
          <p>기록은 나중에 마이 › 계정 연결에서 옮길 수 있어요</p>
        </header>
        <img src="/v8/profile/stretch.svg" alt="" />
        <button className="v-btn" onClick={() => go(4)}>
          게스트로 시작하기
        </button>
        <div>또는</div>
        <Social next={() => go(4)} />
      </div>
    );
  return (
    <div className="pr-settings pr-welcome pr-gift">
      <h1>첫번째 아이템이 생겼어요</h1>
      <p>외계냥이 포포에게 첫 환영 선물을 받았어요</p>
      <section>
        <b>NEW</b>
        <img src="/v8/room/ticket.png" alt="" />
        서울행 승차권
      </section>
      <img src="/v8/profile/dance.svg" alt="" />
      <button
        className="v-btn"
        onClick={() => {
          update({ gift: true });
          navigate(paths.discover, { replace: true, state: { welcomeTour: true } });
        }}
      >
        선물 받기
      </button>
    </div>
  );
}
