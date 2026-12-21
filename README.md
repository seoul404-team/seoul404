# seoul404

서울에 불시착한 고양이 외계인 포포와 동네를 탐색하는 모바일 웹 게임입니다. 미니게임을 깨고 물건과 장소 카드를 모아 기지를 꾸미고, 여권에 동네별 도장을 찍습니다.

[서비스 열기](https://seoul404.netlify.app/) · [작업 목록](https://github.com/seoul404-team/seoul404/issues) · [개발 지침](./AGENTS.md)

**현재 실행되는 V8은 5개 동네의 게임 17개를 제공합니다.** 4장에는 다음 개발에 적용할 6개 동네와 게임 37개를 정리했습니다. 화면과 개별 게임의 동작은 V8을 기준으로 합니다.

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
| `npm run build` | 타입 검사 후 `dist/`에 운영 빌드 생성 |
| `npm run preview` | 빌드 결과를 로컬에서 확인 |
| `npm run test:supabase` | Supabase GraphQL 서버에 실제 연결해 응답 확인 |

### 환경변수

V8은 별도 환경변수 없이 실행됩니다. 실제 통신을 확인할 때만 담당자에게 값을 받아 프로젝트 루트의 `.env.local`에 넣습니다.

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

브라우저에 전달할 수 있는 공개 키만 사용합니다. 실제 환경변수 파일, DB 비밀번호, 서버 전용 키는 커밋하지 않습니다.

## 2. 기술과 배포

| 영역 | 사용 기술과 범위 |
| --- | --- |
| 앱 | React 19 · TypeScript · React Router 8 · Vite 8 |
| 화면 | Sass(SCSS) · Paperlogy · Galmuri11 |
| 게임 | Canvas 2D · JavaScript 스테이지 · React와 분리된 iframe |
| 진행 관리 | React `useSyncExternalStore` · `localStorage` |
| 서버 통신 | Supabase JS SDK · GraphQL 연결 검사 |
| 검증 | Vitest · Testing Library |
| 배포 | GitHub `main` → Netlify 자동 빌드 및 배포 |

**현재 저장 범위** — 진행 기록과 설정은 이 브라우저에 저장됩니다. 브라우저 저장이 차단되면 현재 탭의 메모리만 사용합니다. 다른 기기와 동기화되지 않습니다.

**서버 연결 범위** — GraphQL 연결 검사를 사용할 수 있습니다. 회원 인증, PostgreSQL 서비스 테이블, 사용자별 접근 정책과 서버 저장은 ERD 확정 후 연결합니다. 연결 검사만으로 실제 회원 데이터의 읽기·쓰기를 검증할 수는 없습니다.

Netlify는 `npm run build`로 생성한 `dist/`를 배포합니다. `public/_redirects`의 `/* /index.html 200` 규칙으로 세부 주소를 직접 열거나 새로고침할 수 있습니다.

## 3. 개발 구조

**현재 진입점** — [src/main.tsx](./src/main.tsx)가 `src/prototype/`의 V8 화면과 라우터를 직접 연결합니다. `src/app/router/`에는 기존 데모용 라우터가 남아 있습니다. 화면을 고칠 때는 진입점에서 실제로 불러오는 파일을 먼저 확인합니다.

**이전 계획** — 팀 병렬 개발에 앞서 `src/app/router/`에서 기능별 라우트를 조립하도록 바꿉니다. 기능별 페이지와 로직은 `src/features/`로, 공용 도구는 `src/shared/`로 옮깁니다. 각 기능을 옮길 때 진입점, 테스트와 아래 표를 함께 갱신합니다.

| 기능 | 현재 구현 (`src/prototype/` 기준) | 이전할 위치 (`src/` 기준) |
| --- | --- | --- |
| 앱 레이아웃·탭 | `ui.tsx`의 `Shell`, `common.scss` | `app/layouts/`, `app/styles/` |
| 공용 UI | `ui.tsx`의 `Header` 등 | `shared/ui/` |
| 발견 지도·코스·가이드 | `Discover.tsx`, `map.scss`, `travel/` | `features/discover/` |
| 장소 상세·장소 데이터 | `travel/` | `features/places/` |
| 탐사 맵·게임 목록 | `arcade.tsx`의 `Explore`, `GameList` | `features/explore/` |
| 플레이·결과·엔진 | `arcade.tsx`의 `Play`, `Result`, `engine/` | `features/games/` 및 그 아래 `engine/` |
| 보상·챕터 완료·컷씬 | `rewards.tsx` | `features/rewards/` |
| 게임 목록·진행 저장 | `store.ts` | `features/games/data/`, `features/progress/` |
| 기지·도감·엔딩 | `room/base.tsx`, `room/collection.tsx`, `room/ending.tsx` | `features/base/`, `features/collection/`, `features/ending/` |
| 온보딩·MY | `profile/` | `features/onboarding/`, `features/my/` |

기능 안에서는 필요한 폴더만 사용합니다.

| 위치 | 책임 |
| --- | --- |
| `pages/`, `routes.ts` 또는 `routes.tsx` | 라우트에 연결되는 페이지와 경로 등록 |
| `ui/` | 기능 전용 컴포넌트와 같은 이름의 `*.module.scss` |
| `model/`, `hooks/` | 타입, 규칙, 계산, 검증과 React 훅 |
| `data/`, `api/` | 정적·시연 데이터와 서버 요청 분리 |
| `index.ts` | 다른 기능에 공개하는 진입점 |

공통 경로는 `src/shared/navigation/`, Supabase와 GraphQL은 `src/shared/api/`에서 관리합니다. V8 화면 에셋은 `public/v8/`, 게임 전용 리소스는 엔진의 `media/`에 있습니다. 폴더 이전 절차와 공통 파일 수정 범위는 [개발 지침](./AGENTS.md)을 따릅니다.

## 4. 게임 목록과 진행 기준

**현재 V8**은 정규 게임 15개를 모두 성공하면 동네 도장 5개를 받습니다. 보너스 2개까지 모두 성공하면 엔딩에 도달합니다. 총 별은 최대 51개입니다.

**전환 후**에는 아래 두 표의 `gameId`를 사용합니다. 동네와 표시 순서는 별도 값으로 관리합니다. 게임이 다른 동네로 옮겨져도 ID는 유지합니다.

| 구분 | 확정 목록 | V8 실행 파일과 ID 일치 | 추가 구현·이식 필요 |
| --- | ---: | ---: | ---: |
| 챕터 | 18 | 9 | 9 |
| 보너스·체험용 | 19 | 7 | 12 |
| 합계 | 37 | 16 | 21 |

V8의 `5-2`(`mg.catch`)는 새 목록에서 제외했습니다. 기존 플레이 기록은 보존합니다.

### 4-1. 챕터 게임

| 동네 | `gameId` | 이름 |
| --- | --- | --- |
| 남산 | `namsan` | 끝없는 남산 |
| 남산 | `mg.lock` | 자물쇠 관리인 |
| 남산 | `mg.katsu` | 남산 돈까스 |
| 남산 | `mg.cable` | 케이블카 내려가기 |
| 강남 | `mg.cross` | 코엑스 길 건너기 |
| 강남 | `mg.mole` | 전광판 탈출 소동 |
| 강남 | `mg.book` | 별마당 책 쌓기 |
| 성수 | `mg.queue` | 팝업 줄 서기 |
| 성수 | `mg.diff` | 연무장길 틀린그림 |
| 성수 | `mg.bike` | 서울숲 따릉이 |
| 망원 | `mg.kimbap` | 삼각김밥 까기 |
| 망원 | `mg.shop` | 편의점 알바 |
| 망원 | `mg.merge` | 카페 합치기 |
| 을지로 | `mg.beer` | 맥주 정확히 따르기 |
| 을지로 | `mg.coin` | 청계천 소원 동전 |
| 이태원 | `mg.stair` | 해방촌 108계단 |
| 이태원 | `mg.recycle` | 이태원 분리수거 |
| 이태원 | `mg.bubble` | 찜질방 계란까기 |

### 4-2. 그 밖의 게임 (보너스·체험용)

| `gameId` | 이름 |
| --- | --- |
| `mg.brick` | 한글 간판 벽돌깨기 |
| `mg.fridge` | 편의점 냉장고 채우기 |
| `mg.drum` | 얼쑤! 장구 |
| `mg.song` | 코인노래방 |
| `mg.market` | 시장 카드 뒤집기 |
| `mg.ramen` | 라면 |
| `mg.claw` | 홍대 인형뽑기 |
| `mg.slice` | 시장 재료 다듬기 |
| `mg.curl` | 한강 돗자리 |
| `mg.num` | 엘리베이터 1to50 |
| `mg.rain` | 장마철 비 피하기 |
| `mg.simon` | 지하철 노선 외우기 |
| `mg.snake` | 지하철 노선 잇기 |
| `mg.flappy` | 한강 드론쇼 |
| `mg.dalgona` | 달고나 뽑기 |
| `mg.pair` | 한글 짝꿍 |
| `mg.quiz` | 지구 예절 시험 |
| `mg.egg2` | 찜질방 계란 깨기 |
| `mg.run` | 막차 잡기 |

이태원 챕터의 `mg.bubble`(찜질방 계란까기)과 보너스·체험용 목록의 `mg.egg2`(찜질방 계란 깨기)는 별개 게임입니다.

### 4-3. 진행과 보상 규칙

- 게임별로 별 1개 이상을 받으면 성공입니다. 최초 성공 시 물건 카드를 받고, 연결된 장소가 있으면 장소 카드도 받습니다.
- 한 동네의 챕터 게임을 모두 성공하면 도장 1개를 받습니다. 보너스·체험용 게임은 동네 도장 집계에서 제외합니다.
- 게임별 최고 별만 합산합니다. 재도전으로 이전 최고 별을 넘으면 차이만 반영합니다. 최초 성공 보상은 한 번만 받습니다.
- 기지의 추가 착용 아이템은 누적 별 5개, 10개, 15개에서 하나씩 열립니다.

**결정할 사항** — 새 목록에서 보너스·체험용 게임 중 무엇을 엔딩 조건과 총 별 집계에 포함할지 ID 전환 전에 확정합니다. 그전까지는 V8의 집계 기준을 유지합니다.

## 5. 화면과 URL

하단 탭은 **발견 · 기지 · 도감 · MY**입니다. `/`로 열면 `/discover`로 이동합니다. 식별자는 경로에 넣고 필터, 모달, 탭 선택은 화면 상태로 관리합니다. 앱 화면 주소에 쿼리 스트링을 사용하지 않습니다.

| 영역 | 경로 | 화면 |
| --- | --- | --- |
| 시작 | `/`, `/onboarding` | 발견으로 이동, 온보딩 |
| 발견 | `/discover`, `/discover/districts/:districtId` | 지도, 동네 상세 |
| 장소 | `/discover/places`, `/places/:placeId`, `/places/:placeId/detail` | 목록, 정보, 상세 |
| 코스 | `/discover/courses/:courseId` | 추천 코스 |
| 가이드 | `/discover/guides`, `/discover/guides/:guideId` | 목록, 상세 |
| 기지 | `/base`, `/base/trip-dates`, `/base/customize`, `/base/recovery` | 기지, 여행 일정, 꾸미기, 복구 현황 |
| 탐사 | `/explore`, `/explore/games` | 탐사 맵, 게임 목록 |
| 게임 | `/games/:gameId/tutorial`, `/games/:gameId/play` | 안내 포함 플레이, 바로 플레이 |
| 기록 | `/runs/:runId/result`, `/runs/:runId/cards` | 플레이 결과, 최초 성공 보상 |
| 챕터 | `/chapters/:chapterId/clear`, `/chapters/:chapterId/comic` | 도장, 컷씬 |
| 도감 | `/collection`, `/collection/search` | 도감, 검색 |
| MY | `/my`, `/my/passport`, `/my/profile`, `/my/saved` | MY, 여권·도장(MY와 동일 화면), 프로필, 저장한 장소 |
| 설정 | `/my/nationality`, `/my/language`, `/my/location` | 국적, 언어, 위치 |
| 기타 | `/my/account`, `/my/emergency`, `/my/intro` | 계정, 긴급 정보, 소개 다시 보기 |
| 엔딩 | `/ending`, `/ending/recap`, `/ending/share` | 엔딩, 여행 기록, 공유 |
| 예외 | `*` | 존재하지 않는 경로 안내 |

남산 돈까스의 현재 플레이 주소는 `/games/1-2/play`입니다. ID 전환 후에는 `/games/mg.katsu/play`를 사용합니다. 결과 화면은 한 번의 플레이를 식별하는 `runId`로 찾습니다. 최근 50회만 저장하므로 기록이 만료되거나 다른 브라우저에서 열면 결과를 복원할 수 없습니다.

## 6. 팀 작업

팀원은 조직 초대를 수락한 뒤 저장소에 작업 브랜치를 푸시할 권한이 있는지 확인합니다. **Issue 하나에 작업 브랜치 하나와 PR 하나**를 연결합니다. 팀 규칙에 따라 PR 작성자를 제외한 메인 개발자 중 한 명 이상이 승인한 뒤 사람이 GitHub에서 Squash Merge합니다.

| 주 리뷰 담당 | 영역 |
| --- | --- |
| A | 온보딩, 발견, 장소, MY, 엔딩·예외 |
| B | 탐사, 게임, 보상, 기지, 도감 |
| A·B | 라우터 조립, 진행 저장, API, 공통 UI, 설정, 문서 |

화면 변경은 iPhone Safari를 우선 확인하고 Android Chrome도 검증합니다. 375·390·430px에서 터치와 스크롤을 확인합니다. 넓은 화면에서는 최대 430px의 모바일 화면을 가운데에 배치합니다.

작업 전에 [AGENTS.md](./AGENTS.md)에서 파일 중복 확인, 브랜치 생성, 검증, PR 제출 규칙을 읽어 주세요.
