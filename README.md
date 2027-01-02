# seoul404

서울에 불시착한 고양이 외계인 포포와 함께 서울 다섯 동네를 탐험하는 모바일 웹 게임입니다. 지도에서 장소를 찾고, 미니게임을 깨며 모은 카드로 기지를 꾸며 보세요.

[메인 사이트 · Cloudflare](https://seoul404.arcademy.workers.dev/onboarding) · [예비 사이트 · GitHub Pages](https://seoul404-team.github.io/seoul404/onboarding) · [작업 목록](https://github.com/seoul404-team/seoul404/issues) · [개발 지침](./AGENTS.md)

**5개 챕터 · 미니게임 16개 · 장소 147곳 · 수집 카드 46장**

메인과 예비 사이트는 위 링크로 열면 온보딩부터 시작합니다. 게임 기록은 사이트와 브라우저마다 따로 저장되므로 시연할 기기에서 사용할 주소로 미리 플레이해 두세요.

[실행](#1-로컬에서-실행하기) · [기술과 배포](#2-기술과-배포) · [개발 구조](#3-개발-구조) · [게임과 보상](#4-게임-목록과-진행-기준) · [화면과 URL](#5-화면과-url) · [팀 작업](#6-팀-작업)

## 1. 로컬에서 실행하기

Git, Node.js 26([`.nvmrc`](./.nvmrc)), npm이 필요합니다. 처음에는 프로젝트를 둘 상위 폴더에서 다음 명령을 실행합니다.

```bash
git clone https://github.com/seoul404-team/seoul404.git
cd seoul404
npm ci
npm run dev
```

터미널에 표시된 주소를 엽니다. **다음부터는 프로젝트 폴더에서 `npm run dev`만 실행하세요.** 의존성이 바뀌면 먼저 `npm ci`를 실행합니다.

환경변수 없이도 저장소에 포함된 장소 정보와 픽셀 이미지로 개발할 수 있습니다. 전체 명령은 [package.json](./package.json)에 있습니다.

<details>
<summary>Supabase의 최신 장소와 실사 사진을 사용하려면</summary>

담당자에게 공개 연결 정보를 받아 프로젝트 루트의 `.env.local`에 넣고 개발 서버를 다시 시작합니다.

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

브라우저에 전달할 수 있는 공개 키만 사용합니다. 실제 환경변수 파일, DB 비밀번호, 서버 전용 키는 커밋하지 않습니다.

</details>

## 2. 기술과 배포

| 영역 | 사용 기술 | 사용 범위 |
| --- | --- | --- |
| 프론트엔드 | React 19 · TypeScript · React Router 8 · Sass(SCSS) · Canvas 2D · Web Storage | 화면과 경로 구성, 게임·지도 렌더링, 브라우저에 진행 기록 저장 |
| 백엔드 | Supabase · PostgreSQL · Supabase Storage | 장소 정보, 지도 좌표, 이미지 원본 관리 |
| 통신 | GraphQL · Supabase JS SDK · `postMessage` | 장소 데이터 조회, 앱과 게임 iframe 사이의 메시지 전달 |
| 빌드 및 배포 | Vite 8 · GitHub Actions · Cloudflare Workers · GitHub Pages | 정적 파일 빌드, 메인 자동 배포와 예비 사이트 수동 배포 |
| 테스트 | Vitest · Testing Library | 게임 규칙, 화면 동작, 데이터 연동 검증 |

**운영 사이트**는 빌드에 포함된 장소 데이터와 WebP 사진을 제공합니다. Supabase에서 자료를 수정했다면 [정적 자료 갱신](#정적-자료-갱신)을 거쳐야 사이트에 반영됩니다.

**사용자 기록**은 브라우저에 저장합니다. SNS 연결은 시연용이며 실제 로그인이나 기기 간 동기화는 지원하지 않습니다. 프로필 배경 사진도 360px로 줄여 기기에만 보관합니다. 저장이 차단된 환경에서는 현재 탭에서만 기록을 유지합니다.

### 운영 배포

평소에는 **Cloudflare** 주소를 공유합니다. 발표 전에는 검증한 버전을 **GitHub Pages**에 올려 두세요. 이후 `main`에 새 코드가 머지돼도 예비 사이트는 그대로 유지됩니다.

| 사이트 | 용도 | 갱신 시점 |
| --- | --- | --- |
| [Cloudflare Workers](https://seoul404.arcademy.workers.dev/onboarding) | 개발 확인 및 일반 공유 | `main`에 머지하면 자동으로 빌드하고 성공 시 반영 |
| [GitHub Pages](https://seoul404-team.github.io/seoul404/onboarding) | 발표·시연용 예비 사이트 | [수동 배포](#github-pages-수동-배포)를 실행해 성공한 경우에만 반영 |
| [Netlify](https://seoul404.netlify.app/) | 이전 배포본 보관 | 자동 빌드 중지 |

PR 미리보기 배포는 없습니다. 머지 후 Cloudflare의 **Workers & Pages → seoul404 → Deployments**에서 커밋을 확인합니다. 빌드가 실패하면 직전 배포본이 유지됩니다.

### Cloudflare Workers 빌드 설정

<details>
<summary>빌드 명령과 정적 자료 접근 권한</summary>

- Workers Builds의 운영 브랜치는 `main`, 빌드 명령은 `npm run build:cloudflare`, 배포 명령은 `npx wrangler deploy`입니다. Node.js 버전은 [`.nvmrc`](./.nvmrc)를 따릅니다.
- 빌드 전용 Secret `STATIC_RELEASE_TOKEN`에는 정적 자료용 비공개 저장소 한 곳에만 Contents 읽기 권한을 부여한 GitHub 토큰을 사용합니다. 로컬에서 토큰 없이 빌드할 때는 같은 버전의 `.static/current.json.gz`가 필요합니다. 파일 누락, SHA-256 불일치, 장소 목록 불일치 시 빌드가 중단됩니다.
- [Wrangler 설정](./wrangler.jsonc)에 따라 `dist-static/`의 정적 파일을 배포합니다. [Worker](./cloudflare/worker.ts)가 앱 경로를 루트 문서로 연결하므로 Cloudflare 빌드에서는 Netlify용 `_redirects`를 제외합니다.

</details>

### GitHub Pages 수동 배포

1. Cloudflare에서 검증한 커밋과 현재 `main`의 최신 커밋이 일치하는지 확인합니다. 추가 머지가 있었다면 새 버전을 먼저 검증합니다.
2. [Actions → Deploy GitHub Pages](https://github.com/seoul404-team/seoul404/actions/workflows/pages.yml)에서 **Run workflow**를 누르고 `main`을 선택해 실행합니다.
3. 실행 내역에서 커밋과 `build`·`deploy` 두 단계의 성공 여부를 확인합니다. [예비 사이트](https://seoul404-team.github.io/seoul404/onboarding)에서 첫 화면, 장소 사진, 상세 주소 새로고침, 게임 실행과 나가기를 확인합니다.

<details>
<summary>Pages 설정과 용량 제한, 첫 배포 기록</summary>

- [워크플로](./.github/workflows/pages.yml)는 수동 실행만 허용합니다. PR과 머지로는 실행되지 않습니다. 새 요청은 이전 빌드를 취소하고 이미 시작된 배포는 끝까지 진행합니다.
- Pages의 Source는 GitHub Actions, 배포 환경은 `github-pages`의 `main` 브랜치입니다. Actions Secret `STATIC_RELEASE_TOKEN`은 Cloudflare와 별도로 관리하며 정적 자료 저장소의 Contents 읽기 권한만 필요합니다. 만료 전에 갱신합니다.
- 빌드 요약에서 파일의 총용량을 확인합니다. 700 MB 이상이면 경고하고 900 MB 이상이면 업로드 전에 중단합니다. [GitHub Pages 제한](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) 중 월 100 GB 대역폭은 방문자 전송량 기준입니다. 이 검사는 트래픽을 차단하지 않습니다.
- Pages는 `/seoul404/`에 배포합니다. 세부 주소를 직접 열면 HTTP 404 응답의 `404.html`에서 앱이 원래 경로를 처리합니다. Cloudflare의 강력 새로고침 구분용 응답 헤더는 제공되지 않습니다.

**첫 배포 기록** — 2026년 12월 31일 [GitHub Pages 첫 수동 배포](https://github.com/seoul404-team/seoul404/actions/runs/52880769202)와 Cloudflare 자동 배포가 같은 커밋(`a2d788f`)으로 성공했습니다. Pages 빌드는 89.26 MB였으며 정적 사진 811개를 검증했습니다. 두 사이트에서 첫 화면, 장소 상세와 사진, 새로고침, 발견·기지 화면, 1-1 게임 실행과 나가기를 Chrome 모바일 모의 환경(375·390·430px)으로 확인했습니다.

</details>

### 장소와 이미지

로컬에서는 [장소 스냅샷](./src/features/places/data/places.snapshot.json)을 먼저 표시합니다. Supabase 연결 시 GraphQL 응답을 검증해 갱신하고, 실패하면 스냅샷을 유지합니다. 포포의 팁은 스냅샷의 `tip`과 [세 언어 번역](./src/features/places/data/prose/)을 함께 수정합니다.

숨은 명소의 사진도 공개 배포본에 포함됩니다. 화면에서 잠겨 있어도 파일 주소로 접근할 수 있으므로 공개 가능한 이미지만 사용합니다. 공개를 철회할 때는 캐시와 이전 배포본도 확인합니다.

<details>
<summary>사진 표시 기준과 로딩 방식</summary>

- 공통 아이콘과 첫 선택 시 즉시 표시할 지도 핀·픽셀 썸네일은 인라인 묶음으로 받습니다. 장소 일러스트는 사용하는 화면에서 같은 해상도의 개별 파일로 받습니다.
- 실사는 Supabase에서 관리합니다. 원본은 서버 전용 `place-image-originals`에 그대로 보관하고, `place-images`는 기존 경로에 화면용 WebP를 제공합니다. 동네 화면의 표지는 남산 `tower`, 망원동 `market`, 강남 `starfield`, 성수 `forest`, 을지로 `euljiro-27`의 대표 사진을 사용합니다.
- 정적 배포본에서는 장소별 추가 사진 중 등록 순서가 가장 빠른 한 장을 대표로 사용하고 나머지를 갤러리에 표시합니다. 봉은사(`gangnam-03`), 을지로 철공소 골목(`euljiro-30`)과 추가 사진이 없는 곳은 순서 0의 기존 대표 사진과 전체 갤러리를 유지합니다. Supabase에 직접 연결하는 개발 서버는 등록된 순서 0을 표시하므로 교체 결과는 `npm run preview:static`에서 확인합니다.
- 공개 대표 사진은 장소를 선택할 때 요청합니다. 직접 진입한 표지·상세는 HTML에서 앱 코드와 병렬로 요청하며 긴 변이 최대 960px입니다. 별도로 만든 시트용 사진은 긴 변이 최대 640px입니다. 숨은 명소는 시트에서도 대표 사진을 그대로 사용합니다. 화면 전환은 사진을 기다리지 않으며 같은 사진을 동시에 요청하면 진행 중인 다운로드를 공유합니다.
- 발견 시트, 동네 화면, 장소 목록과 코스의 열린 장소는 화면에 가까워질 때 대표 사진을 여섯 장씩 요청합니다. 실사 영역은 사진을 기다리거나 불러오지 못해도 도트 썸네일로 바꾸지 않습니다.
- 장소 상세에서는 지도 위에 이름, 사진, 장소 정보, 포포의 팁을 담은 시트가 열립니다. 실사 사진은 시트와 발견 지도 카드에서 확인합니다. 작은 지도 핀과 잠긴 장소에는 픽셀 이미지를 사용합니다.

</details>

<details>
<summary>사진 등록·변환·검사 방법</summary>

- 여러 장을 등록하려면 팀 검토 후 [갤러리 마이그레이션](./supabase/migrations/20261224110000_place_image_gallery.sql)과 [원본 보관 마이그레이션](./supabase/migrations/20261224113000_place_image_originals.sql)을 순서대로 적용합니다. 대표 사진은 순서 0과 기존 경로를 유지하고 추가 사진은 장소마다 양수 순서와 고유 파일명을 씁니다. 지도 카드와 장소 상세가 선택한 곳의 사진만 조회합니다.
- 운영 담당자는 Git에서 제외되는 `.env.photos.local`에 서버 전용 `SEOUL404_PHOTO_ADMIN_KEY`를 설정합니다. 아래 사진 등록 명령은 JPEG·PNG·WebP·AVIF 원본을 보관한 뒤 긴 변을 기준으로 대표 사진은 최대 960px, 추가 사진은 최대 640px WebP로 저장합니다. 사진의 가로·세로 비율을 유지하며 작은 사진은 확대하지 않습니다. 같은 등록과 원본으로 재실행할 수 있습니다.

사진 목록은 업로드할 파일을 기준으로 작성합니다. 상대 경로는 명세 파일의 폴더를 기준으로 읽습니다.

```json
[
  {
    "file": "./tower-evening.jpg",
    "placeId": "tower",
    "order": 1,
    "slug": "evening",
    "sourceUrl": "https://example.com/tower-evening"
  }
]
```

`npm run photos:manage -- upload ./photos.json`으로 검사하고, 샘플과 연결 정보를 확인한 뒤 같은 명령에 `--apply`를 붙여 저장합니다.

- 기존 숨은 명소만 미리 검사하려면 `npm run photos:manage -- backfill --hidden`을 실행합니다. 전체 사진을 바꾸려면 `--hidden`을 뺍니다. 운영 변경 승인 후 같은 명령에 `--apply`를 붙입니다. 기존 Storage 경로는 유지되며 변경분은 정적 자료 갱신 후 배포에 반영됩니다.
- 사진을 일괄 추가하거나 이관했다면 Cloudflare 배포 완료 후 `npm run check:photos -- --optimized`를 실행합니다. [사진 검사 스크립트](./scripts/check-place-photos.mjs)는 로컬 `.static/manifest.json`에 있는 파일을 운영 사이트에서 조회하므로 배포한 버전과 같은 자료를 사용합니다. Supabase Storage의 사진도 모두 내려받으므로 전체 검사가 필요할 때만 실행합니다. 숨은 명소의 시트가 대표 사진을 재사용하면 [검사 스크립트](./scripts/place-photo-limits.mjs)는 대표 사진 기준인 960px를 적용합니다.

</details>

### 정적 자료 갱신

사진이나 장소 데이터를 수정한 담당자만 진행합니다. 코드만 변경하면 기존 자료를 재사용합니다.

<details>
<summary>정적 자료 준비부터 배포본 검증까지</summary>

1. `npm run prepare:static`으로 장소와 사진 목록을 검증하고 자료를 준비합니다. 장소 이름·영업시간 등은 앱의 장소 스냅샷과 일치해야 합니다. 분류·필요 별·지도 좌표·대사관 번호도 함께 갱신합니다. 로컬에 검증된 사진이 있으면 재사용합니다. 새 대표 사진을 만들 때는 `.env.photos.local`의 서버 전용 키로 원본을 읽고 해시를 검증한 뒤 최대 960px로 변환합니다.
2. `npm run pack:static`으로 `.static/current.json.gz`를 만듭니다. `npm run build:static`과 `npm run preview:static`을 차례로 실행해 변경 내용을 확인합니다.
3. 검증한 묶음을 정적 자료용 비공개 저장소의 새 GitHub Release에 첨부합니다. 과거 커밋을 다시 빌드할 수 있도록 이전 파일은 유지합니다. 사진과 묶음 파일은 Git에 커밋하지 않습니다.
4. [복원 스크립트](./scripts/cloudflare-release.mjs)의 `assetId`와 `digest`를 새 첨부 파일의 ID와 SHA-256 값으로 함께 갱신합니다. `npm run build:cloudflare`와 `npm run build:pages`로 두 배포본을 검증한 뒤 스크립트와 관련 변경 사항을 같은 PR에 포함합니다.

`dist-static/`은 Cloudflare용, `dist-pages/`는 GitHub Pages용입니다. 로컬 빌드만으로 운영 사이트가 바뀌지 않습니다.

</details>

<details>
<summary>데이터베이스 설계와 이관 기록</summary>

- 스키마와 접근 정책은 [마이그레이션](./supabase/migrations/), 초기 데이터와 이미지 명세는 [시드](./supabase/seed/)에 있습니다. 앱 빌드나 배포에서 운영 DB에 SQL을 실행하지 않습니다.
- 기준 설계는 [V8 v5.2 ERD](./supabase/schema/Seoul404_v5_2.dbml)입니다. [이관 기록과 후속 변경](./supabase/schema/README.md)을 확인하세요. 발견 지도는 `seoul404_v52`의 장소 좌표를 조회하고 목록·가격·이미지 등은 기존 `public` 카탈로그를 사용합니다. [남산 필터와 개방 조건](./supabase/migrations/20261223122500_namsan_discovery.sql)은 기존 v5.2 장소 이관을 마친 운영 DB에 적용한 기록입니다.
- [번호 변경 마이그레이션](./supabase/migrations/20261224170000_game_codes.sql) 이전의 번호가 남아 있으면 클리프 서울과 을지로 6곳의 ID·권역·해금 번호가 모두 이전 기준과 일치할 때만 앱에서 번호를 변환합니다. 적용 후에는 DB 값을 그대로 사용합니다. 두 기준이 섞이거나 필수 장소가 누락되면 스냅샷을 유지합니다.

</details>

## 3. 개발 구조

[진입점](./src/main.tsx)에서 만든 [앱 라우터](./src/app/router/index.tsx)가 각 기능의 경로를 [Shell](./src/app/layouts/Shell.tsx) 아래에 연결합니다.

| 담당 영역 | 위치 (`src/` 기준) |
| --- | --- |
| 라우터, 레이아웃, 공통 스타일 | `app/router/`, `app/layouts/`, `app/styles/` |
| 경로 생성, 공용 UI, Supabase 연결 | `shared/navigation/`, `shared/ui/`, `shared/api/` |
| 온보딩과 MY | `features/onboarding/`, `features/my/` |
| 발견 지도, 코스, 가이드 | `features/discover/` |
| 장소 목록, 상세, 카탈로그, 이미지 | `features/places/` |
| 탐사 맵, 게임 목록 | `features/explore/` |
| 스테이지 정의, 게임 실행, 결과 | `features/games/`, `features/games/engine/` |
| 진행 판정, 저장과 복원 | `features/progress/` |
| 카드 보상, 챕터 완료, 컷씬과 대사 | `features/rewards/`, `features/story/` |
| 기지, 도감, 엔딩 | `features/base/`, `features/collection/`, `features/ending/` |

<details>
<summary>기능 폴더, 에셋, 글꼴과 번역</summary>

기능 안에서는 필요한 폴더만 사용합니다.

| 위치 | 책임 |
| --- | --- |
| `pages/`, `routes.ts` 또는 `routes.tsx` | 라우트에 연결되는 페이지와 경로 등록 |
| `ui/` | 기능 전용 컴포넌트와 SCSS |
| `model/`, `hooks/` | 타입, 규칙, 계산, 검증과 React 훅 |
| `data/`, `api/` | 데이터 정의 및 서버 요청 |
| `index.ts` | 다른 기능에 공개하는 진입점 |

화면 에셋은 `public/v8/`, 게임 전용 리소스는 `src/features/games/engine/media/`에 있습니다.

- 글꼴 네 가지는 모든 글자를 묶음으로 나눠 앱과 함께 배포합니다. 브라우저가 화면에 나온 글자의 묶음만 받으므로 문구나 번역을 바꿔도 글꼴을 다시 만들지 않습니다. 구조와 글꼴 교체 방법은 [글꼴 문서](./src/shared/fonts/README.md)에 있습니다.
- 게임 속 글자는 스테이지에 한국어로 쓰고 [번역표](./src/features/games/engine/words.ts)에 세 언어를 더합니다. 한국어 문구를 고치면 번역표의 한국어 칸도 똑같이 고쳐야 하며, 빠지면 테스트가 실패합니다.

</details>

## 4. 게임 목록과 진행 기준

화면 디자인은 팀 Figma 메인시안 V8을 따릅니다. [게임 목록](./src/features/games/data/games.ts)의 `game.code`는 화면 번호, [실행 파일](./src/features/games/engine/stages/), 플레이 기록과 숨은 명소를 연결합니다. 다섯 번째 챕터는 앱에서 ‘을지로’로 표시합니다.

| 챕터 | 스테이지 코드 (`game.code`) | 게임 | 엔진 ID (`id`) |
| --- | --- | --- | --- |
| 1 남산 | `1-1` | 끝없는 남산 | `namsan` |
| 1 남산 | `1-2` | 남산 돈까스 | `mg.katsu` |
| 1 남산 | `1-3` | 케이블카 내려가기 | `mg.cable` |
| 2 망원동 | `2-1` | 시장 카드 뒤집기 | `mg.market` |
| 2 망원동 | `2-2` | 한강 라면 | `mg.ramen` |
| 2 망원동 | `2-3` | 한강 드론쇼 | `mg.flappy` |
| 3 강남 | `3-1` | 코엑스 길 건너기 | `mg.cross` |
| 3 강남 | `3-2` | 별마당 책 쌓기 | `mg.book` |
| 3 강남 | `3-3` | 막차 잡기 | `mg.run` |
| 4 성수 | `4-1` | 서울숲 따릉이 | `mg.bike` |
| 4 성수 | `4-2` | 지구 예절 시험 | `mg.quiz` |
| 4 성수 | `4-3` | 팝업 줄 서기 | `mg.queue` |
| 5 을지로·종로·명동 | `5-1` | 해방촌 108계단 | `mg.stair` |
| 5 을지로·종로·명동 | `5-2` | 달고나 뽑기 | `mg.dalgona` |
| 5 을지로·종로·명동 | `5-3` | 을지로 야장 먹방 | `mg.catch` |
| 5 을지로·종로·명동 | `5-4` | 청계천 소원 동전 | `mg.coin` |

### 진행과 보상

| 환경 | 처음 열리는 범위 | 기록 |
| --- | --- | --- |
| PC 탐사 모드 | 오른쪽 위 자유 모드 스위치를 끄면 탐사 기록으로 돌아갑니다. 남산부터 한 챕터씩 완료할 때마다 다음 동네가 열립니다. | 실제 성과를 저장합니다. |
| PC 자유 모드 | 새 세션에서는 처음부터 게임, 장소, 도감, 업적, 도장, 꾸미기, 만화, 엔딩과 리캡을 모두 볼 수 있습니다. | 같은 탭에서 새로고침하면 선택한 모드를 유지합니다. |
| 모바일 브라우저·설치 앱 | 처음부터 자유 모드로 열립니다. | PC 자유 모드와 같은 방식으로 해당 브라우저에 기록합니다. |

- **자유 모드** — 공개용 별 48개와 도장 5개는 저장하지 않습니다. 실제 시도, 최고점, 최고 별, 게임별 집계와 최근 50판은 별도 키 `seoul404:local-v9:1:free`에 저장합니다. 플레이 전 리캡은 빈 영수증과 여행자 유형 예시를 보여 줍니다. 성공할 때마다 카드와 스탬프 연출을 볼 수 있습니다.
- **성공과 엔딩** — 별 1개 이상이면 성공합니다. 탐사 모드에서는 챕터를 완료할 때마다 도장을 받고, 16개 게임을 모두 성공하면 엔딩이 열립니다.
- **별과 꾸미기** — 게임별 최고 별만 합산합니다. 최대 48개이며 탐사 모드에서는 별 4개마다 착용 아이템이 하나씩 열립니다.
- **카드** — 첫 성공에 물건 카드와 장소 카드를 한 장씩 받습니다. 장소가 없는 `3-3` 막차 잡기와 `5-3` 을지로 야장 먹방은 물건 카드만 지급해 보상 카드는 총 30장입니다. 재도전으로 중복 지급하지 않습니다. 보상에 없는 숨은 명소 16곳도 도감에 장소 카드로 있으며, 지도에서 그 장소가 열리는 별 수를 채우면 함께 열려 도감은 총 46장입니다.
- **장소** — 탐사 모드에서는 117곳이 처음부터 열리고 숨은 명소 30곳은 연결된 게임의 최고 별로 열립니다. 예를 들어 `1-1`은 별 1개로 잠두봉 포토아일랜드, 3개로 일미집이 열립니다. 장소를 조회하거나 저장해도 해금 기록은 바뀌지 않습니다.

진행 규칙은 [진행 모델](./src/features/progress/model/progress.ts), 저장 키는 [저장소 설정](./src/features/progress/storage/key.ts)에서 관리합니다. 번호를 바꾸기 전의 저장 칸(`seoul404:local-v8:1`)에서는 이름, 저장 장소, 설정만 옮기고 게임 기록은 불러오지 않습니다.

## 5. 화면과 URL

하단 탭은 **발견 · 가이드 · 기지 · MY**입니다. 발견에서 장소를 그룹별로 저장하고 기지에서 탐사 맵과 도감을 열 수 있습니다.

- 처음 방문하면 온보딩을 거쳐 요청한 화면으로 이동합니다. 이후 `/`로 접속하면 발견 탭이 열립니다.
- `/onboarding`은 재방문해도 첫 안내부터 시작합니다. 선택한 언어와 국적은 유지하며 승차권을 다시 지급하지 않습니다.
- [화면 경로](./src/shared/navigation/paths.ts)에 식별자를 넣습니다. 필터나 모달 상태는 쿼리 스트링에 넣지 않습니다. GitHub Pages에서는 아래 경로 앞에 `/seoul404`가 붙습니다.

<details>
<summary>전체 화면 경로와 새로고침 동작</summary>

| 영역 | 경로 | 화면 |
| --- | --- | --- |
| 시작 | `/`, `/onboarding` | 첫 안내 또는 발견 탭 |
| 발견 | `/discover`, `/discover/districts/:districtId` | 지도, 동네 상세 |
| 예전 지도 주소 | `/discover/map`, `/discover/map/:placeId`, `/discover/districts/:districtId/map`, `/discover/places/:placeId/map` | 발견 지도의 같은 동네나 장소로 이동 |
| 동네별 목록 | `/discover/districts/:districtId/places` | 해당 동네의 장소 목록 |
| 장소 | `/discover/places`, `/places/:placeId`, `/places/:placeId/detail` | 목록, 발견 지도의 장소 카드(잠긴 곳은 잠금 안내), 상세 |
| 코스 | `/discover/courses/:courseId` | 추천 코스 |
| 가이드 | `/discover/guides`, `/discover/guides/:guideId` | 목록, 상세 |
| 기지 | `/base`, `/base/customize`, `/base/recovery` | 기지, 꾸미기, 복구 현황 |
| 탐사 | `/explore`, `/explore/games` | 탐사 맵, 게임 목록 |
| 게임 | `/games/:gameId/tutorial`, `/games/:gameId/play` | 안내 포함 플레이, 바로 플레이 |
| 기록 | `/runs/:runId/result`, `/runs/:runId/cards` | 플레이 결과, 최초 성공 보상 |
| 챕터 | `/chapters/:chapterId/clear`, `/chapters/:chapterId/comic` | 도장, 컷씬 |
| 도감 | `/collection` | 도감 |
| MY | `/my`, `/my/passport`, `/my/profile`, `/my/saved` | MY와 도장, 기존 여권 링크(`/my`로 교체), 프로필, 저장한 장소 |
| 설정 | `/my/account`, `/my/nationality`, `/my/language` | 계정 연결 시연, 국적, 언어 |
| 기타 | `/my/emergency`, `/my/intro` | 긴급 정보, 소개 다시 보기 |
| 엔딩 | `/ending`, `/ending/recap`, `/ending/share` | 엔딩, 리캡 6장, 리캡의 마지막 장으로 연결 |
| 예외 | `*` | 존재하지 않는 경로 안내 |

게임 경로의 `:gameId`에는 4장의 **스테이지 코드**를 사용합니다. 예를 들어 남산 돈까스의 플레이 주소는 `/games/1-2/play`이고 엔진 내부 ID는 `mg.katsu`입니다. `:runId`는 한 번의 플레이를 식별합니다. 해당 브라우저에 최근 50회만 저장되므로 기록이 만료되거나 다른 브라우저에서 열면 결과를 복원할 수 없습니다.

- 게스트 또는 SNS 버튼을 누르기 전에는 새로고침하면 로딩부터 다시 시작합니다. 버튼을 누른 뒤에는 선물과 안내 단계를 이어갑니다.
- 강력 새로고침은 문서 새로고침 중 브라우저가 보낸 `Cache-Control: no-cache`를 Vite, Netlify, Cloudflare가 `Server-Timing`으로 전달할 때 구분합니다. 신호가 없으면 일반 새로고침으로 처리합니다.

</details>

### 발견 지도와 내 위치

가까운 핀은 확대해 구분하고, 그래도 겹치면 목록에서 선택합니다. 장소를 닫으면 직전 지도 위치와 배율로 돌아갑니다. 좌표가 없는 장소는 해당 동네를 보여 줍니다.

**내 위치**는 동의한 경우에만 사용합니다. 지도를 움직이거나 화면을 떠나면 추적을 종료합니다. 현재 위치와 정확도는 URL, 이동 기록, 브라우저 저장소, DB에 남기지 않습니다. 외부 지도 타일 요청으로 보고 있는 지역과 IP 주소가 OpenStreetMap에 전달될 수 있습니다.

<details>
<summary>지도 조작과 위치 권한</summary>

- 지도는 다섯 권역이 한 화면에 들어오는 크기까지 축소되고 서울과 맞닿은 경기도 안에서 움직입니다. 권역은 바탕색과 픽셀 외곽선으로 구분하며 색은 `districtColors.ts`에서 관리합니다.
- 휠과 터치패드 세로 스크롤로 확대·축소하고 드래그와 방향키로 이동합니다.
- **한 번 허용**을 고르면 위치를 한 번만 조회합니다. HTTPS 또는 같은 기기의 localhost·127.0.0.1에서 사용할 수 있습니다. **내 위치**를 누르면 시트 위의 포포가 내 위치로 달려가고 흰 테두리를 두른 점으로 위치를 표시하고 원이 세 번 퍼집니다. 휴대폰과 태블릿에서는 한 번 더 누르면 기기가 향한 쪽을 눈과 빛으로 보여 줍니다. 다시 누르면 지도는 그대로 두고 포포만 시트로 돌아옵니다. 방향을 쓸 수 없는 기기에서는 두 번째에 바로 돌아옵니다. 켜 둔 채 지도를 옮겨 포포가 보이지 않을 때 누르면 먼저 내 위치로 돌아갑니다. 방향은 저장하지 않습니다. 한 번 허용하면 새로고침하기 전까지 다시 묻지 않습니다. 위치 확인을 거절해도 탐색은 가능합니다. 서울시 밖에서 누르면 위치를 표시하지 않고 안내와 함께 남산 지도를 보여 줍니다. 서울 안인지는 [OpenStreetMap의 시 경계](https://www.openstreetmap.org/relation/2297418)를 단순화해 판정합니다. MY에서 **내 위치 안내 생략**을 켜면 **내 위치**를 누를 때 바로 한 번만 확인하며, 기기의 권한을 바꾸지 않습니다.

</details>

<details>
<summary>지도 데이터와 출처</summary>

- 운영 빌드는 공개 좌표를 포함합니다. 로컬에서 [지도 조회 모듈](./src/features/discover/data/mapPoints.ts)은 `seoul404_map_points()`로 공개 가능한 좌표를 조회합니다. 숨은 명소는 [대표 지점](./src/features/discover/data/hiddenPoints.ts)과 앱의 해금 상태를 사용합니다. 비공개 좌표가 포함된 이관 원본은 공개 저장소와 앱 번들에서 제외합니다.
- 발견 지도와 도보 코스 지도에서 다섯 탐색 권역을 색으로 표시합니다. 경계는 국토교통부 국가공간정보포털(V-World)의 2023년 법정동 경계를 서비스 장소 분포에 맞게 가공한 것입니다. [공공데이터포털 법정구역정보](https://www.data.go.kr/data/15123903/openapi.do) · [사용한 GeoJSON 판본](https://github.com/KnellBalm/kr-admin-geojson/tree/3a859f2a45be8acf8237d9eefd9565f99cc603da)
- 발견 지도에서 확대할 때는 [OpenFreeMap](https://openfreemap.org/)의 [OpenMapTiles](https://www.openmaptiles.org/) 건물 레이어를 사용합니다. © [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright). 2026-12-20 판본에서 다섯 권역 주변의 건물 외곽과 높이를 추려 `public/v8/discovery/buildings`에 저장했습니다. 높이가 없는 건물은 면적에 따라 추정합니다. 같은 판본에서 서울 주변의 도로·수계·녹지 도형을 추려 `public/v8/discovery/ground`에 저장했습니다. 배율 9·11·12의 원본을 화면에 맞춰 나눠 쓰며 이름과 번호는 포함하지 않습니다.
- 서울 주변의 저장된 도형 범위를 벗어나거나 상세 배율로 확대하면 [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 [벡터 타일 정책](https://operations.osmfoundation.org/policies/vector/)에 따라 현재 화면에 필요한 타일만 브라우저에서 직접 요청합니다. 발견 지도와 코스·위치 미리보기는 도로·수계·녹지 도형만 그리며 장소 표시는 앱 데이터를 사용합니다. [서울숲](https://www.geonames.org/6800482/)과 [양재천근린공원](https://www.geonames.org/6572436/)의 대표 좌표는 GeoNames에서 제공합니다. 공용 서버는 가용성을 보장하지 않으므로 대량 다운로드나 오프라인 저장에 사용하지 않습니다.

</details>

### 홈 화면에 추가

- **iPhone** — Safari에서 **공유 → 홈 화면에 추가**를 선택합니다.
- **Android** — Chrome 메뉴에서 **홈 화면에 추가**를 선택하고 설치 옵션이 표시되면 **설치**를 선택합니다.

홈 화면 앱과 브라우저의 저장 공간이 다를 수 있습니다. 시연 전 설치한 앱에서 진행 상태를 확인하세요. 오프라인 실행은 지원하지 않습니다. 시작 주소와 아이콘은 [웹 앱 매니페스트](./public/manifest.webmanifest)에서, iPhone용 아이콘은 [index.html](./index.html)에서 지정합니다.

## 6. 팀 작업

작업 전 [개발 지침](./AGENTS.md)과 진행 중인 이슈·PR을 확인합니다. 조직 초대를 수락하고 푸시 권한을 확인한 뒤 이슈 하나에 작업 브랜치 하나와 PR 하나를 연결합니다.

1. 코드 변경 후 `npm run typecheck`, `npm test`, `npm run build`를 실행합니다. 필요하면 `npm run preview`로 일반 빌드 결과를 확인합니다. 문서만 수정했다면 경로와 명령, 링크, 표를 코드와 대조합니다.
2. 통신을 변경했다면 Supabase 연결 정보를 설정하고 `npm run test:supabase`로 실환경을 별도 검사합니다.
3. 화면은 iPhone Safari와 Android Chrome에서 확인합니다. 375·390·430px에서 터치와 스크롤을 점검하고 실기기와 모의 환경을 구분해 기록합니다.
4. Draft PR을 열고 검증 후 리뷰를 요청합니다. 작성자를 제외한 메인 개발자 한 명 이상이 승인하면 사람이 Squash Merge합니다.

| 주 리뷰 담당 | 영역 |
| --- | --- |
| A | 온보딩, 발견, 장소, MY, 엔딩·예외 |
| B | 탐사, 게임, 보상, 기지, 도감 |
| A·B | 라우터 조립, 진행 저장, API, 공통 UI, 설정, 문서 |

<details>
<summary>구버전 정리 원칙</summary>

**작성자가 명시적으로 보존을 지시한 경우에만 구버전을 남깁니다.** 코드 주석 처리, 이전 에셋 보관, 별도 롤백 기준점(피벗) 생성은 지시한 대상과 범위에 한정합니다.

- 화면이나 기능을 교체할 때는 대체된 코드와 분기, 중복 스타일, 더 이상 쓰지 않는 에셋을 같은 변경에서 삭제합니다. 숨김 처리하거나 새 스타일로 덮어 둔 채 완료하지 않습니다.
- 삭제 전에 다른 화면의 참조와 실제 사용 여부를 확인합니다. 교체 후에는 빌드 결과와 실제 화면에서 구버전이 남아 있지 않은지 검증합니다.
- 이전 구현을 확인하거나 복원할 때는 Git 이력을 사용합니다.

</details>
