# seoul404

서울에 불시착한 고양이 외계인 포포와 동네를 탐색하는 모바일 웹 게임입니다. 미니게임을 깨고 물건과 장소 카드를 모아 기지를 꾸미고, 여권에 동네별 도장을 찍습니다.

[메인 사이트 · Cloudflare](https://seoul404.arcademy.workers.dev/onboarding) · [예비 사이트 · GitHub Pages](https://seoul404-team.github.io/seoul404/onboarding) · [작업 목록](https://github.com/seoul404-team/seoul404/issues) · [개발 지침](./AGENTS.md)

**게임은 5개 챕터 16개이고 별은 최대 48개입니다.** 게임 구성과 진행 규칙은 아래 4장이, 화면 디자인은 메인시안 V8이 기준입니다.

## 1. 로컬에서 실행하기

Git, Node.js 26(`.nvmrc`), npm을 설치한 뒤 프로젝트를 담을 상위 폴더에서 실행합니다. 처음 복제할 때는 아래 명령을 순서대로 사용합니다.

```bash
git clone https://github.com/seoul404-team/seoul404.git
cd seoul404
npm ci
npm run dev
```

터미널에 표시된 로컬 주소를 엽니다. 이미 복제한 팀원은 프로젝트 루트에서 시작합니다. 의존성이 바뀌면 `npm ci`를 다시 실행합니다.

| 명령 | 용도 |
| --- | --- |
| `npm run dev` | 개발 서버 실행 |
| `npm run typecheck` | TypeScript 검사 |
| `npm test` | 자동화 테스트 실행. 실제 Supabase 연결 검사는 별도 실행 |
| `npm run build` | 타입 검사 후 `dist/`에 일반 빌드 생성 |
| `npm run preview` | 빌드 결과를 로컬에서 확인 |
| `npm run photos:manage` | 원본 보관 및 모바일 전송본 업로드·기존 파일 변환 |
| `npm run check:photos` | 게스트 권한으로 Supabase Storage의 WebP와 Cloudflare 운영 사이트의 정적 사진 검사 |
| `npm run prepare:static` | 변경 사진과 공개 데이터를 준비하고 연결을 검사 |
| `npm run pack:static` | 검증한 자료를 `.static/current.json.gz`로 묶기 |
| `npm run build:static` | `dist-static/`에 정적 배포본 생성 |
| `npm run build:cloudflare` | 고정된 사진과 장소 자료를 검증·복원하고 Workers용 `dist-static/` 생성 |
| `npm run build:pages` | 같은 정적 자료로 GitHub Pages용 `dist-pages/` 생성 및 용량 검사 |
| `npm run preview:static` | `dist-static/`의 정적 빌드 결과를 로컬에서 확인 |
| `npm run test:supabase` | 실제 Supabase의 GraphQL, 장소 데이터, 게스트 사진·픽셀 아이콘 조회 검사 |

### 환경변수

환경변수 없이 실행하면 저장소에 포함된 장소 데이터와 픽셀 에셋을 사용합니다. Supabase의 최신 장소와 실사 사진을 조회하려면 담당자에게 아래 두 값을 받아 프로젝트 루트의 `.env.local`에 넣습니다. Cloudflare와 GitHub Pages는 빌드할 때 해당 커밋에 지정된 비공개 GitHub Release에서 사진과 장소 자료를 가져옵니다.

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

브라우저에 전달할 수 있는 공개 키만 사용합니다. 실제 환경변수 파일, DB 비밀번호, 서버 전용 키는 커밋하지 않습니다.

## 2. 기술과 배포

| 영역 | 사용 기술과 범위 |
| --- | --- |
| 앱 | React 19 · TypeScript · React Router 8 · Vite 8 |
| 화면 | Sass(SCSS) · Paperlogy · Pretendard · Galmuri11 · Noto Sans SC |
| 게임 | Canvas 2D · JavaScript 스테이지 · React와 분리된 iframe |
| 진행 관리 | React `useSyncExternalStore` · `localStorage` |
| 서버 통신 | Supabase JS SDK · PostgreSQL · GraphQL · Storage |
| 검증 | Vitest · Testing Library |
| 운영 배포 | Cloudflare Workers 자동 배포 · GitHub Pages 수동 배포 |

**현재 저장 범위** — 진행 기록과 설정은 이 브라우저에 저장됩니다. 브라우저 저장이 차단되면 현재 탭의 메모리만 사용합니다. 다른 기기와 동기화되지 않습니다. 프로필 배경으로 고른 사진도 360px로 줄여 이 브라우저에만 저장하며 서버로 보내지 않습니다.

### 운영 배포

**평소에는 Cloudflare 주소를 공유합니다.** 발표 전에는 GitHub Pages에 검증한 버전을 게시해 두면 이후 `main`에 변경 사항이 머지돼도 같은 버전으로 시연할 수 있습니다.

| 사이트 | 용도 | 갱신 시점 |
| --- | --- | --- |
| [Cloudflare Workers](https://seoul404.arcademy.workers.dev/onboarding) | 개발 확인 및 일반 공유 | `main`에 머지하면 자동으로 빌드하고 성공 시 반영 |
| [GitHub Pages](https://seoul404-team.github.io/seoul404/onboarding) | 발표·시연용 예비 사이트 | [수동 배포](#github-pages-수동-배포)를 실행해 성공한 경우에만 반영 |
| [Netlify](https://seoul404.netlify.app/) | 이전 배포본 보관 | 자동 빌드 중지 |

이 문서의 메인·예비 사이트 링크는 모두 `/onboarding`으로 연결돼 재방문해도 첫 안내부터 볼 수 있습니다. 게임 진행 기록과 설정은 사이트별로 유지됩니다. 시연에 필요한 별과 카드가 있다면 예비 사이트에서도 미리 준비하세요. 홈 화면 바로가기도 사용할 주소에서 각각 추가합니다.

- **머지 전** — PR 미리보기 배포가 없으므로 `npm run dev`로 로컬에서 확인합니다.
- **머지 후** — Cloudflare 대시보드의 `Workers & Pages → seoul404 → Deployments`에서 해당 커밋을 확인합니다. 빌드가 실패하면 직전 배포본이 유지됩니다.

### 장소와 이미지

- 로컬 개발에서는 [장소 스냅샷](./src/features/places/data/places.snapshot.json)을 먼저 표시합니다. Supabase GraphQL에서 `places`를 읽고 검증에 성공하면 화면을 갱신합니다. 연결에 실패하면 스냅샷을 유지합니다. 포포의 팁은 DB가 아니라 스냅샷의 `tip`을 표시하므로, 고칠 때 `prose/`의 세 언어 번역도 함께 바꿉니다.
- 현재 5개 동네 147곳 중 유명한 곳 117곳은 처음부터 열려 있습니다. 숨은 명소 30곳은 `unlock_game_code`에 연결된 스테이지의 최고 별 개수로 판정합니다. 1-1 끝없는 남산에서는 별 1개로 잠두봉 포토아일랜드, 별 3개로 일미집이 열립니다. 나머지 스테이지는 별 1개부터 열립니다. 고요서사는 처음부터 열려 있고 클리프 서울은 5-1 해방촌 108계단에서 열립니다. 남산에서 여러 분류에 속한 장소는 해당 필터에 각각 표시되며 개방 수에는 한 번만 포함됩니다. 목록 열람이나 저장은 개방 수에 영향을 주지 않습니다.
- 공통 아이콘과 첫 선택 시 즉시 표시할 지도 핀·픽셀 썸네일은 인라인 묶음으로 받습니다. 장소 일러스트는 사용하는 화면에서 같은 해상도의 개별 파일로 받습니다.
- 실사는 Supabase에서 관리합니다. 원본은 서버 전용 `place-image-originals`에 그대로 보관하고, `place-images`는 기존 경로에 화면용 WebP를 제공합니다. 동네 화면의 표지는 남산 `tower`, 망원동 `market`, 강남 `starfield`, 성수 `forest`, 을지로 `euljiro-27`의 대표 사진을 사용합니다.
- 운영 사이트는 빌드에 포함된 장소 데이터와 사진을 제공합니다. Supabase에서 사진이나 장소 정보를 바꾼 경우에는 아래 [정적 자료 갱신](#정적-자료-갱신) 절차를 거쳐야 운영 사이트에 반영됩니다.
- 공개 대표 사진은 장소를 선택할 때 요청합니다. 직접 진입한 표지·상세는 HTML에서 앱 코드와 병렬로 요청하며 긴 변이 최대 960px입니다. 별도로 만든 시트용 사진은 긴 변이 최대 640px입니다. 숨은 명소는 시트에서도 대표 사진을 그대로 사용합니다. 화면 전환은 사진을 기다리지 않으며 같은 사진을 동시에 요청하면 진행 중인 다운로드를 공유합니다.
- 숨은 명소도 화면용 WebP를 정적 파일에 포함합니다. 게임 진행에 따라 노출하며, 파일 주소를 알면 직접 열람할 수 있습니다. 내용이 바뀐 사진만 주소가 바뀝니다. 공개 철회 시 브라우저 캐시와 과거 배포의 사본도 고려하세요.
- 발견 시트, 동네 화면, 장소 목록과 코스의 열린 장소는 화면에 가까워질 때 대표 사진을 여섯 장씩 요청합니다. 실사 영역은 사진을 기다리거나 불러오지 못해도 도트 썸네일로 바꾸지 않습니다.
- 실사 누락 제보는 장소와 화면을 함께 확인합니다. 장소 상세 위쪽은 그 장소를 가리키는 지도이고, 이름 아래 사진 줄과 발견 지도 카드의 가로 갤러리는 실사로 구성합니다. 작은 지도 핀과 잠긴 장소는 픽셀 이미지입니다.
- 여러 장을 등록하려면 팀 검토 후 [갤러리 마이그레이션](./supabase/migrations/20261224110000_place_image_gallery.sql)과 [원본 보관 마이그레이션](./supabase/migrations/20261224113000_place_image_originals.sql)을 순서대로 적용합니다. 대표 사진은 순서 0과 기존 경로를 유지하고 추가 사진은 장소마다 양수 순서와 고유 파일명을 씁니다. 지도 카드와 장소 상세가 선택한 곳의 사진만 조회합니다.
- 운영 담당자는 Git에서 제외되는 `.env.photos.local`에 서버 전용 `SEOUL404_PHOTO_ADMIN_KEY`를 설정합니다. 아래 사진 등록 명령은 JPEG·PNG·WebP·AVIF 원본을 보관한 뒤 긴 변을 기준으로 대표 사진은 최대 960px, 추가 사진은 최대 640px WebP로 저장합니다. 사진의 가로·세로 비율을 유지하며 작은 사진은 확대하지 않습니다. 같은 등록과 원본으로 재실행할 수 있습니다.
- 기존 숨은 명소만 미리 검사하려면 `npm run photos:manage -- backfill --hidden`을 실행합니다. 전체 사진을 바꾸려면 `--hidden`을 뺍니다. 운영 변경 승인 후 같은 명령에 `--apply`를 붙입니다. 기존 Storage 경로는 유지되며 변경분은 정적 자료 갱신 후 배포에 반영됩니다.
- 사진을 일괄 추가하거나 이관했다면 Cloudflare 배포 완료 후 `npm run check:photos -- --optimized`를 실행합니다. [사진 검사 스크립트](./scripts/check-place-photos.mjs)는 로컬 `.static/manifest.json`에 있는 파일을 운영 사이트에서 조회하므로 배포한 버전과 같은 자료를 사용합니다. Supabase Storage의 사진도 모두 내려받으므로 전체 검사가 필요할 때만 실행합니다. 숨은 명소의 대표 사진을 시트에 함께 쓰면 현재 검사에서 시트용 640px 제한을 초과했다고 표시될 수 있습니다.
- 글꼴 네 가지는 모든 글자를 묶음으로 나눠 앱과 함께 배포합니다. 브라우저가 화면에 나온 글자의 묶음만 받으므로 문구나 번역을 바꿔도 글꼴을 다시 만들지 않습니다. 구조와 글꼴 교체 방법은 [글꼴 문서](./src/shared/fonts/README.md)에 있습니다.
- 게임 속 글자는 스테이지에 한국어로 쓰고 [번역표](./src/features/games/engine/words.ts)에 세 언어를 더합니다. 한국어 문구를 고치면 번역표의 한국어 칸도 똑같이 고쳐야 하며, 빠지면 테스트가 실패합니다.
- 스키마와 접근 정책은 [마이그레이션](./supabase/migrations/), 초기 데이터와 이미지 명세는 [시드](./supabase/seed/)에 있습니다. 앱 빌드나 배포에서 운영 DB에 SQL을 실행하지 않습니다.
- 기준 설계는 [V8 v5.2 ERD](./supabase/schema/Seoul404_v5_2.dbml)입니다. [이관 기록과 후속 변경](./supabase/schema/README.md)을 확인하세요. 발견 지도는 `seoul404_v52`의 장소 좌표를 조회하고 목록·가격·이미지 등은 기존 `public` 카탈로그를 사용합니다. [남산 필터와 개방 조건](./supabase/migrations/20261223122500_namsan_discovery.sql)은 기존 v5.2 장소 이관을 마친 운영 DB에 적용한 기록입니다.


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

### 정적 자료 갱신

사진이나 장소 데이터를 변경한 담당자만 다음 작업을 진행합니다. 코드만 변경한 경우에는 기존 자료를 그대로 사용합니다.

1. `npm run prepare:static`으로 장소와 사진 목록을 검증하고 자료를 준비합니다. 장소 이름·영업시간 등은 앱의 장소 스냅샷과 일치해야 합니다. 분류·필요 별·지도 좌표·대사관 번호도 함께 갱신합니다. 로컬에 검증된 사진이 있으면 재사용합니다.
2. `npm run pack:static`으로 `.static/current.json.gz`를 만듭니다. `npm run build:static`과 `npm run preview:static`을 차례로 실행해 변경 내용을 확인합니다.
3. 검증한 묶음을 정적 자료용 비공개 저장소의 새 GitHub Release에 첨부합니다. 과거 커밋을 다시 빌드할 수 있도록 이전 파일은 유지합니다. 사진과 묶음 파일은 Git에 커밋하지 않습니다.
4. [복원 스크립트](./scripts/cloudflare-release.mjs)의 `assetId`와 `digest`를 새 첨부 파일의 ID와 SHA-256 값으로 함께 갱신합니다. `npm run build:cloudflare`로 검증한 뒤 스크립트와 관련 변경 사항을 같은 PR에 포함합니다.

### Cloudflare Workers 빌드 설정

- Workers Builds의 운영 브랜치는 `main`, 빌드 명령은 `npm run build:cloudflare`, 배포 명령은 `npx wrangler deploy`입니다. Node.js 버전은 [`.nvmrc`](./.nvmrc)를 따릅니다.
- 빌드 전용 Secret `STATIC_RELEASE_TOKEN`에는 정적 자료용 비공개 저장소 한 곳에만 Contents 읽기 권한을 부여한 GitHub 토큰을 사용합니다. 로컬에서 토큰 없이 빌드할 때는 같은 버전의 `.static/current.json.gz`가 필요합니다. 파일 누락, SHA-256 불일치, 장소 목록 불일치 시 빌드가 중단됩니다.
- [Wrangler 설정](./wrangler.jsonc)에 따라 `dist-static/`의 정적 파일을 배포합니다. [Worker](./cloudflare/worker.ts)가 앱 경로를 루트 문서로 연결하므로 Cloudflare 빌드에서는 Netlify용 `_redirects`를 제외합니다.

### GitHub Pages 수동 배포

1. Cloudflare에서 검증한 커밋과 현재 `main`의 최신 커밋이 일치하는지 확인합니다. 추가 머지가 있었다면 새 버전을 먼저 검증합니다.
2. [Actions → Deploy GitHub Pages](https://github.com/seoul404-team/seoul404/actions/workflows/pages.yml)에서 **Run workflow**를 누르고 `main`을 선택해 실행합니다.
3. 실행 내역에서 커밋과 `build`·`deploy` 두 단계의 성공 여부를 확인합니다. [예비 사이트](https://seoul404-team.github.io/seoul404/onboarding)에서 첫 화면, 장소 사진, 상세 주소 새로고침, 게임 실행과 나가기를 확인합니다.

**첫 배포 기록** — 2026년 12월 31일 [GitHub Pages 첫 수동 배포](https://github.com/seoul404-team/seoul404/actions/runs/52880769202)와 Cloudflare 자동 배포가 같은 커밋(`a2d788f`)으로 성공했습니다. Pages 빌드는 89.26 MB였으며 정적 사진 811개를 검증했습니다. 두 사이트에서 위 항목과 발견·기지 화면을 Chrome 모바일 모의 환경(375·390·430px)으로 확인했습니다. 게임은 1-1 끝없는 남산으로 점검했습니다.

- [워크플로](./.github/workflows/pages.yml)는 수동 실행만 허용합니다. PR과 머지로는 실행되지 않습니다. 새 요청은 이전 빌드를 취소하고 이미 시작된 배포는 끝까지 진행합니다.
- Pages의 Source는 GitHub Actions, 배포 환경은 `github-pages`의 `main` 브랜치입니다. Actions Secret `STATIC_RELEASE_TOKEN`은 Cloudflare와 별도로 관리하며 정적 자료 저장소의 Contents 읽기 권한만 필요합니다. 만료 전에 갱신합니다.
- 빌드 요약에서 파일의 총용량을 확인합니다. 700 MB 이상이면 경고하고 900 MB 이상이면 업로드 전에 중단합니다. [GitHub Pages 제한](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) 중 월 100 GB 대역폭은 방문자 전송량 기준입니다. 이 검사는 트래픽을 차단하지 않습니다.
- Pages는 `/seoul404/`에 배포합니다. 세부 주소를 직접 열면 HTTP 404 응답의 `404.html`에서 앱이 원래 경로를 처리합니다. Cloudflare의 강력 새로고침 구분용 응답 헤더는 제공되지 않습니다.

## 3. 개발 구조

[src/main.tsx](./src/main.tsx)가 라우터를 생성합니다. 장소 정보를 사용하는 화면은 스냅샷을 먼저 표시하고 원격 갱신 요청을 공유합니다. [앱 라우터](./src/app/router/index.tsx)는 각 기능의 `routes.tsx`를 [Shell](./src/app/layouts/Shell.tsx) 아래에 조립합니다.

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
| 카드 보상, 챕터 완료, 컷씬 | `features/rewards/` |
| 기지, 도감, 엔딩 | `features/base/`, `features/collection/`, `features/ending/` |

기능 안에서는 필요한 폴더만 사용합니다.

| 위치 | 책임 |
| --- | --- |
| `pages/`, `routes.ts` 또는 `routes.tsx` | 라우트에 연결되는 페이지와 경로 등록 |
| `ui/` | 기능 전용 컴포넌트와 SCSS |
| `model/`, `hooks/` | 타입, 규칙, 계산, 검증과 React 훅 |
| `data/`, `api/` | 데이터 정의 및 서버 요청 |
| `index.ts` | 다른 기능에 공개하는 진입점 |

공통 경로는 `src/shared/navigation/`, Supabase와 GraphQL은 `src/shared/api/`에서 관리합니다. V8 화면 에셋은 `public/v8/`, 게임 전용 리소스는 엔진의 `media/`에 있습니다. 기능별 작업 절차와 공통 파일 수정 범위는 [개발 지침](./AGENTS.md)을 따릅니다.

## 4. 게임 목록과 진행 기준

스테이지 코드는 화면에 보이는 번호와 같고 저장 기록, 실행 파일, 숨은 명소를 잇는 ID로도 씁니다. 다섯 번째 챕터는 시안에서 ‘을지로·종로·명동’, 앱에서 ‘을지로’로 표시됩니다.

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

- 처음에는 남산만 열려 있고, 동네의 게임을 모두 깨면 다음 동네의 안개가 걷힙니다. PC 화면 오른쪽 위의 "전부 열기"를 켜면 16개 게임과 명소·카드가 모두 열립니다. 켠 동안 한 게임은 기록에 저장하지 않으며, 끄거나 새로고침하면 내 기록으로 돌아옵니다. 별을 1개 이상 받으면 해당 게임에 성공합니다. 처음 성공하면 장소·물건 카드 각 1장을 받습니다. 연결된 장소가 없는 `3-3` 막차 잡기는 물건 카드 1장만 줍니다. 도감에서 모을 수 있는 카드는 총 31장입니다.
- 한 챕터의 게임을 모두 성공하면 도장 1개를 받습니다. 도장은 총 5개입니다.
- **엔딩까지 진행하려면 16개 게임에서 각각 별을 1개 이상 받아야 합니다.**
- 게임별 최고 별만 합산하며 최대 48개입니다. 재도전 시 최고 별의 증가분만 반영하고 최초 성공 보상은 다시 지급하지 않습니다.
- 누적 별이 4개, 8개, 12개에 도달할 때마다 기지의 추가 착용 아이템이 하나씩 열립니다.
- 번호를 바꾸기 전의 저장 칸(`seoul404:local-v8:1`)에서는 이름, 저장 장소, 설정만 옮기고 게임 기록은 불러오지 않습니다.
- [번호 변경 마이그레이션](./supabase/migrations/20261224170000_game_codes.sql) 전 번호가 남아 있으면 클리프 서울과 을지로 6곳의 ID·권역·해금 번호가 모두 이전 기준과 일치할 때만 앱에서 번호를 변환합니다. 적용 후에는 DB 값을 그대로 사용합니다. 두 기준이 섞이거나 필수 장소가 누락되면 스냅샷을 유지합니다.

## 5. 화면과 URL

하단 탭은 **발견 · 가이드 · 기지 · MY**입니다. 발견에서 핀을 눌러 저장 그룹을 고르거나 새로 만들 수 있습니다. 그룹과 모양은 브라우저에 저장하며, 기존 저장 장소는 ‘가고 싶은 곳’에 표시합니다. 도감은 기지의 게임 맵 오른쪽 아래에서 엽니다.

첫 방문에는 온보딩을 거쳐 처음 연 주소로 돌아갑니다. 완료 후 `/`로 다시 들어오면 발견 탭을 엽니다. 등록되지 않은 주소는 입력한 주소를 유지하고 ‘404 · 잘못된 경로예요’를 표시합니다. ‘서울 지도로’를 누르면 첫 방문자는 온보딩을 거치고 기존 이용자는 발견 탭으로 이동합니다.

- 게스트 또는 SNS 버튼을 누르기 전에는 새로고침하면 로딩부터 다시 시작합니다. 버튼을 누른 뒤에는 선물과 안내 단계를 이어갑니다.
- `/onboarding`을 직접 열거나 강력 새로고침하면 완료 여부와 관계없이 로딩부터 시작합니다. 이미 받은 승차권은 다시 지급하지 않습니다.
- 새로고침하거나 온보딩을 다시 시작해도 고른 언어와 국적은 유지합니다.
- 강력 새로고침은 문서 새로고침 중 브라우저가 보낸 `Cache-Control: no-cache`를 Vite, Netlify, Cloudflare가 `Server-Timing`으로 전달할 때 구분합니다. 신호가 없으면 일반 새로고침으로 처리합니다.

식별자는 경로에 넣고 필터, 모달, 탭 선택은 화면 상태로 관리합니다. 앱 화면 주소에 쿼리 스트링을 사용하지 않습니다.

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
| 설정 | `/my/nationality`, `/my/language` | 국적, 언어 |
| 기타 | `/my/emergency`, `/my/intro` | 긴급 정보, 소개 다시 보기 |
| 엔딩 | `/ending`, `/ending/recap`, `/ending/share` | 엔딩, 리캡 6장, 리캡의 마지막 장으로 연결 |
| 예외 | `*` | 존재하지 않는 경로 안내 |

게임 경로의 `:gameId`에는 4장의 **스테이지 코드**를 사용합니다. 예를 들어 남산 돈까스의 플레이 주소는 `/games/1-2/play`이고 엔진 내부 ID는 `mg.katsu`입니다. `:runId`는 한 번의 플레이를 식별합니다. 해당 브라우저에 최근 50회만 저장되므로 기록이 만료되거나 다른 브라우저에서 열면 결과를 복원할 수 없습니다.

### 발견 지도와 내 위치

- 발견 지도와 도보 코스 지도에서 다섯 탐색 권역을 색으로 표시합니다. 경계는 국토교통부 국가공간정보포털(V-World)의 2023년 법정동 경계를 서비스 장소 분포에 맞게 가공한 것입니다. [공공데이터포털 법정구역정보](https://www.data.go.kr/data/15123903/openapi.do) · [사용한 GeoJSON 판본](https://github.com/KnellBalm/kr-admin-geojson/tree/3a859f2a45be8acf8237d9eefd9565f99cc603da)
- 발견 지도에서 확대할 때는 [OpenFreeMap](https://openfreemap.org/)의 [OpenMapTiles](https://www.openmaptiles.org/) 건물 레이어를 사용합니다. © [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright). 2026-12-20 판본에서 다섯 권역 주변의 건물 외곽과 높이를 추려 `public/v8/discovery/buildings`에 저장했습니다. 높이가 없는 건물은 면적에 따라 추정합니다. 같은 판본에서 서울 주변의 도로·수계·녹지 도형을 추려 `public/v8/discovery/ground`에 저장했습니다. 배율 9·11·12의 원본을 화면에 맞춰 나눠 쓰며 이름과 번호는 포함하지 않습니다.
- 지도는 발견 지도 하나만 사용합니다. 장소와 동네 목록의 **지도에서 보기**는 발견 지도에서 해당 장소나 동네를 엽니다. 지도에 쓸 수 있는 위경도가 없으면 동네를 보여 주고 위치 정보가 없다고 알립니다.
- [지도 조회 모듈](./src/features/discover/data/mapPoints.ts)이 Supabase의 `seoul404_map_points()`에서 공개 가능한 장소 ID와 WGS84 위경도를 받습니다. 2026-12-23 기준 149곳 중 145곳에 좌표가 있고, 게스트에게는 유명한 곳 117곳 중 115곳의 핀이 제공됩니다. 전체 좌표 검증표와 값이 포함된 이관 원본은 잠긴 명소의 위치를 포함하므로 공개 저장소와 앱 번들에서 제외합니다.
- 지도는 다섯 권역이 한 화면에 들어오는 크기까지 축소되고 서울과 맞닿은 경기도 안에서 움직입니다. 권역은 바탕색과 픽셀 외곽선으로 구분하며 색은 `districtColors.ts`에서 관리합니다.
- 가까운 핀을 누르면 지도를 확대하고, 확대 후에도 겹치는 곳은 목록에서 선택할 수 있습니다. 서버에서 숨은 명소의 좌표를 조회하려면 본인 계정의 성공 기록이 필요합니다. 앱은 [미리보기용 대표 지점](./src/features/discover/data/hiddenPoints.ts)과 로컬 게임 기록으로 잠금 표시와 개방 연출을 처리합니다. 기기에만 저장된 게스트 기록은 서버에 동기화되지 않습니다.
- 서울 주변의 저장된 도형 범위를 벗어나거나 상세 배율로 확대하면 [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 [벡터 타일 정책](https://operations.osmfoundation.org/policies/vector/)에 따라 현재 화면에 필요한 타일만 브라우저에서 직접 요청합니다. 발견 지도와 코스·위치 미리보기는 도로·수계·녹지 도형만 그리며 장소 표시는 앱 데이터를 사용합니다. [서울숲](https://www.geonames.org/6800482/)과 [양재천근린공원](https://www.geonames.org/6572436/)의 대표 좌표는 GeoNames에서 제공합니다. 공용 서버는 가용성을 보장하지 않으므로 대량 다운로드나 오프라인 저장에 사용하지 않습니다.
- 발견의 **내 위치**에서 따로 동의하면 이 화면에서만 위치를 따라갑니다. 지도를 움직이거나 화면을 떠나면 추적을 종료합니다. **한 번 허용**을 고르면 한 번만 확인합니다. HTTPS 또는 같은 기기의 localhost·127.0.0.1에서 사용할 수 있습니다. 위치 확인을 거절해도 탐색은 가능합니다. 서울시 밖에서 누르면 위치를 표시하지 않고 안내와 함께 남산 지도를 보여 줍니다. 서울 안인지는 [OpenStreetMap의 시 경계](https://www.openstreetmap.org/relation/2297418)를 단순화해 판정합니다. MY에서 **내 위치 안내 생략**을 켜면 **내 위치**를 누를 때 바로 한 번만 확인하며, 기기의 권한을 바꾸지 않습니다.
- 발견 지도는 휠과 터치패드 세로 스크롤로 확대·축소합니다. 드래그와 방향키로 지도를 이동하고, 장소 상세를 닫으면 직전에 보던 중심과 배율을 복원합니다. 작은 배율에서는 핀과 이름 표시를 줄입니다.
- 기기의 현재 위치와 정확도는 화면을 떠나면 폐기합니다. URL, 브라우저 이동 기록, 로컬 저장소와 DB에 기록하지 않습니다. 지도 타일 요청으로 현재 보고 있는 지역과 IP 주소가 OpenStreetMap 서버에 전달될 수 있습니다.

### 홈 화면에 추가

- iPhone은 Safari의 **공유 → 홈 화면에 추가**, Android는 Chrome 메뉴의 **홈 화면에 추가**로 설치합니다. 주소창 없이 앱처럼 열립니다.
- 이름과 아이콘은 [manifest.webmanifest](./public/manifest.webmanifest)와 `public/icons/`, iPhone용은 `index.html`에서 관리합니다. 아이콘은 포포 색을 바꿔도 그대로입니다.
- iPhone은 Safari와 홈 화면 앱의 저장 공간이 달라 진행 기록을 공유하지 않습니다. 오프라인 실행은 지원하지 않습니다.
- iPhone 앱은 화면을 상태 표시줄 뒤까지 채웁니다. 이 설정은 아이콘을 추가할 때 정해지므로 바꾼 뒤에는 아이콘을 지우고 다시 추가해야 합니다.

## 6. 팀 작업

### 구버전 정리 원칙

**작성자가 명시적으로 보존을 지시한 경우에만 구버전을 남깁니다.** 코드 주석 처리, 이전 에셋 보관, 별도 롤백 기준점(피벗) 생성은 지시한 대상과 범위에 한정합니다.

- 화면이나 기능을 교체할 때는 대체된 코드와 분기, 중복 스타일, 더 이상 쓰지 않는 에셋을 같은 변경에서 삭제합니다. 숨김 처리하거나 새 스타일로 덮어 둔 채 완료하지 않습니다.
- 삭제 전에 다른 화면의 참조와 실제 사용 여부를 확인합니다. 교체 후에는 빌드 결과와 실제 화면에서 구버전이 남아 있지 않은지 검증합니다.
- 이전 구현을 확인하거나 복원할 때는 Git 이력을 사용합니다.

### 협업과 검토

팀원은 조직 초대를 수락한 뒤 저장소에 작업 브랜치를 푸시할 권한이 있는지 확인합니다. **Issue 하나에 작업 브랜치 하나와 PR 하나**를 연결합니다. 팀 규칙에 따라 PR 작성자를 제외한 메인 개발자 중 한 명 이상이 승인한 뒤 사람이 GitHub에서 Squash Merge합니다.

| 주 리뷰 담당 | 영역 |
| --- | --- |
| A | 온보딩, 발견, 장소, MY, 엔딩·예외 |
| B | 탐사, 게임, 보상, 기지, 도감 |
| A·B | 라우터 조립, 진행 저장, API, 공통 UI, 설정, 문서 |

화면 변경은 iPhone Safari를 우선 확인하고 Android Chrome도 검증합니다. 375·390·430px에서 터치와 스크롤을 확인합니다. 앱 프레임은 430 × 932px이며 모서리 반경은 28px입니다. 화면이 작으면 비율을 유지하며 축소합니다.

작업 전에 [AGENTS.md](./AGENTS.md)에서 파일 중복 확인, 브랜치 생성, 검증, PR 제출 규칙을 읽어 주세요.
