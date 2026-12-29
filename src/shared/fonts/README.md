# 글꼴

페이퍼로지(400·500·600·700), 프리텐다드, 갈무리11, Noto Sans SC의 **모든 글자**를 묶음으로 나눠 제공한다. 외부 서버에서 받지 않는다.

- `fonts.css`가 묶음마다 담당 글자를 적어 두고, 브라우저는 화면에 나온 글자의 묶음만 받는다.
- 자주 쓰는 글자는 화면 영역별로 모았다. 나머지 글자는 `rest` 묶음에 있어 **문구나 번역을 바꿔도 다시 만들 필요가 없다.**
- `entry.ts`가 첫 화면에 필요한 묶음을 HTML에서 바로 요청한다. 목록은 `plan.ts`에 있다.
- `font-display: block`이라 받는 동안 시스템 글꼴을 보여주지 않는다. 파일 이름에 내용 해시가 있어 `public/_headers`에서 1년 동안 저장하게 한다.
- 게임은 별도 iframe이라 `features/games/engine/media/`의 글꼴을 따로 쓴다.

글꼴을 교체하거나 문구가 크게 늘어 묶음을 다시 정리할 때만 실행한다. Node 26과 앱 의존성, fontTools와 Brotli가 있는 Python이 필요하고 2분쯤 걸린다.

```sh
python3 src/shared/fonts/generate.py
```
