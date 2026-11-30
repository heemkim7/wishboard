# AGENTS.md

타임스퀘어 K-점령전. 빌드 없는 ES 모듈 게임이다. 지금 구현된 동작은 `IMPLEMENTED.md`다. 지금 상태와 남은 일, 이어서 일하는 법은 `HANDOFF.md`다. 다음에 할 일의 상세 계획은 `NEXT_PLAN.md`다. `SPEC.md`와 `PRD.md`는 예전 초안이라 칸 수·코인 숫자로 쓰지 마라. 여기 적힌 경계는 그대로 둔다.

## 저장소와 배포

- Git: https://github.com/heemkim7/wishboard (`main`)
- 이 게임의 Worker 이름은 `studio`다. 배포는 `npx wrangler deploy`. 공개 주소는 https://studio.wishboard.workers.dev
- `cf_release.py`는 예전 마실채플(`studio`, `studio-qa`) 배포 도구다. 이 게임에 쓰지 말고, `studio` / `studio-qa`에 이 코드를 올리지 마라.
- 로컬은 `npx wrangler dev --port 8787`.
- `.assetsignore` 때문에 `*.md`, `worker.js`, `schema.sql`, `tools/`는 정적 에셋으로 나가지 않는다. Worker 본문은 `wrangler.jsonc`의 `main`으로만 올라간다.

## 데이터

- 이 게임의 Supabase는 `wishboard` (`https://yxddhpacuyaffaoutxjn.supabase.co`, 서울)다.
- `masil-chapel-seoul` (`gisykxqhticmdhmupnry`)은 채플 운영 DB다. 테이블을 만들거나 함수를 바꾸지 마라. `wallets` 스키마가 서로 다르다.
- 스키마 원본은 `schema.sql`. 브라우저에는 publishable 키만 둔다.
- `FLUSH_KEY`, `GUEST_KEY`, `ADMIN_KEY`는 Worker 시크릿이다. `.dev.vars`에만 두고 커밋하지 마라. `service_role` 키도 코드에 넣지 마라.
- `FLUSH_KEY`는 Supabase `app_secrets`의 값과 같아야 `coin_batch`가 통과한다.

## 깨면 안 되는 서버 동작

`worker.js`와 `net.js`의 아래 동작은 유지한다.

- Meter DO 일일 예산 가드. 80% lean, 95% hard.
- Room DO WebSocket hibernation. 핑·스태일·알람 주기와, 사람 없을 때 알람 해제를 지우지 마라.
- 위치 패킷 `v2: {t:'P', k, a:[x,y,...]}`. 같은 층, `NEAR_R` 1600 안을 우선하고 먼 피어는 `FAR_MS`로 줄인다.
- `net.js`의 1.15초 데드레커닝.
- `/rt/guest` HMAC (`GUEST_KEY`). Supabase 익명 가입으로 바꾸지 마라.
- 내 캐릭터 위치는 로컬 입력만 쓴다. 서버 좌표를 내 플레이어에 덮어쓰지 마라.
- 좌표 변환은 `toNetUnits` / `fromNetUnits`만 쓴다. 바닥은 `floor = 0`.
- 자유 텍스트 채팅은 없다. 리액션은 `{t:'E', k, e: 1~4}`.
- 운영 화면(`/admin`, `admin.html`, `admin-*.js`)은 로그인한 세션에만 내려간다. `wrangler.jsonc`의 `run_worker_first`에서 `/admin*`을 빼지 말고, 운영 화면 파일을 Worker의 문(`admGate`)을 거치지 않는 주소로 내보내지 마라. 진짜 `ADMIN_KEY`를 브라우저 화면에 넣지 마라(로컬 확인은 미리보기 `plaza-admin`의 시험용 키).

## 클라이언트

- 엔트리 `index.html` → `main.js` → `timesSquare3d.js` + `ui.js` + `ts3d/`.
- 좌표계는 미터. 원점은 7번가 × W 45th St. 북쪽은 -Z, 동쪽은 +X.
- `ts3d/nycmeta.js`는 `node tools/build-nyc.mjs`가 만든다. 손으로 고치지 마라.
- 지도 원본은 OSM이다. Google 지도/어스에서 따온 지형·건물은 넣지 마라.
- 아바타 종은 프레즌스 `av`다. `1` 쥐, `2` 고양이, `3` 곰. 모델 셋(`MouseToy.glb`, `CatToy.glb`, `BearToy.glb`)은 `tools/blender/build_animal.py`가 Mixamo 뼈대(관절 46개) 위에 만든다. 클립은 Mixamo 것 그대로 열 개(`Idle`, `Walking`, `Running`, `Dance`, `Sitting`, `Wave`, `Jump`, `ThumbsUp`, `Yes`, `No`)이고 세 종이 같은 이름을 쓴다. 뼈대와 클립 원본은 `tools/blender/src/Mousey.glb`다.
- 재질 이름이 `Main`인 메시만 이름표 색으로 칠해진다. 세 종 모두 `Main`은 후드티다. 털·주둥이·눈·귀 안쪽(`Fur`, `Muzzle`, `Eye`, `Accent`)은 그 이름이 아니어야 색이 유지된다.
- 사진 전광판은 점령자만 올리고, `ADMIN_KEY`로 `admin.html`에서 승인한 것만 송출한다.

## 운영 DB와 스위치

- 운영 DB는 배포로 바뀌지 않는다. `migrations/*.sql`은 주인이 Supabase SQL 편집기에서 손으로 돌린다. Worker와 화면은 마이그레이션 전후 두 상태에서 모두 동작해야 한다. 마이그레이션 전 함수 모양(옛 `award_tribe_roof`의 `skipped`, `inbox_list`에 `read` 없음, `starter_slot_list` 없음, `forget_login` 없음)을 처리하는 분기를 지우지 마라.
- 친구 초대는 Worker 환경 `INVITE_ON`이 정확히 `1`일 때만 켜진다. 주인이 켜기 전에는 기본값을 바꾸거나 코드에서 켜지 마라. `KAKAO_JS_KEY`는 코드에 넣지 말고 Worker 변수로만 둔다.
- 새 기능은 크론(`scheduled`, `PLAN=paid`)에 기대지 않는다. 주기 작업은 요청이 올 때 하거나 Meter DO `dark` 알람으로 한다. 일일 예산 hard(`lvlNow` 2)에서는 DO 호출을 줄이는 길을 둔다. Worker가 HTTP 경로에서 부르는 DO 호출은 `tallied` env를 거쳐 예산에 센다.
- `tools/prod-e2e.mjs`는 실서비스에 쓴다. 무료 첫 칸과 메인 타워는 가져가지 않는다. 상태 파일(살아 있는 게스트 토큰)은 `os.tmpdir()` 밖에 두지 마라.

## 하지 말 것

- `.dev.vars`, `.env*`, `*.fbx`, `*.blend`를 커밋하지 마라.
- Worker 시크릿 값을 채팅, 코드, 커밋 메시지에 적지 마라.
- 에셋 합이 Workers 한도를 넘기 때문에 OSM 원본 캐시는 `%TEMP%/kts/osm`에만 둔다.

## 이어받는 사람이 꼭 알 것 (2026-11-29 정리)

어느 AI 도구로 이어받든 이 절과 `NEXT_PLAN.md`(남은 일과 상세 계획), `HANDOFF.md`(배포 기록과 상태)를 먼저 읽는다.

- **주인과 말할 때**: 질문, 선택지, 보고를 모두 한국어로. 주인은 화면 문제를 하나씩 짚어 주지 않는다. 화면을 고치면 휴대폰만 보지 말고 세 크기를 같이 본다. 휴대폰 세로(375×812, 390×844), 휴대폰 가로(812×375), 태블릿 세로(768×1024)와 가로(1024×768), 데스크톱(1280×800). 고친 뒤 전후 캡처를 남긴다(`out/`, git에서 무시됨). 큰 일을 맡기면 문서 하나에 상/중/하로 정리하고, 맨 끝에 주인이 직접 할 일을 날짜 붙인 순서 목록으로 남기고 바로 할 일 하나를 짚는다.
- **배포는 주인이 "배포해줘"라고 할 때만.** 순서:
  1. `node tools/stamp.mjs`로 빌드 id를 새로 찍는다.
  2. 스탬프한 트리에서 전체 테스트: `node --test test/*.test.mjs tools/account.test.mjs`(package.json 없음).
  3. `node tools/stamp.mjs --check`가 ok인지 본다.
  4. 푸시할 범위(`git diff origin/main..HEAD`)에 `.dev.vars` 값, `service_role` 키, 금지 파일이 없는지 검사한다.
  5. `npx --yes wrangler@4 deploy --dry-run --outdir <임시 폴더>`가 통과하는지 본다.
  6. `git push origin main`.
  7. `npx --yes wrangler@4 deploy`.
  8. 배포 뒤 확인: `node tools/prod-check.mjs https://studio.wishboard.workers.dev`가 "no problems"인지, `/rt/health`의 `build`가 새 id인지, `/admin`과 그 변형(`/ADMIN.html`, `/%61dmin.html`, `//admin.html`, `/x/../admin-ops.js`)이 로그인 화면이나 404인지 본다.
  9. `HANDOFF.md` '지금 상태'의 실서비스 줄 맨 앞에 새 버전과 되돌릴 버전을 적는다.

  되돌리기는 `npx wrangler rollback <이전 버전 id>`다. 배포 뒤 실서비스에는 읽기 요청만 보낸다.
- **지금**: 실서비스 버전은 `5b749266-da40-4e9c-9e88-ab854cdbdd7e`(빌드 `202611300108`)이고 되돌릴 곳은 `c20d4906-ab03-4f58-b6c4-e7e246ddf3c4`다. 담긴 것: 실사 축하 영상은 만든 전광판, 워터마크는 흐린 Wish Board 여섯 개, 서비스 이름은 Wish Board.
- **로컬 `wrangler dev`도 운영 Supabase를 쓴다.** 로컬에서 걸기, 점령, 소원, 하트, 응원, 롤링페이퍼, 구매를 하지 마라. 특히 롤링페이퍼는 `127.0.0.1`과 `::1`이 서로 다른 네트워크로 세져 실서비스 보상이 나갈 수 있다. 화면 확인은 페이지 안에서 가짜 데이터를 넣어서 한다. `localhost`에서만 `?ct=2`, `?ct=3`으로 승격 단계를 미리 볼 수 있다.
- **선물 보드와 롤링페이퍼는 Supabase가 아니다.** Durable Object SQLite에 있다(`giftsrv.js`, 표 `gb`, `gm`, `gc`, `gct`, `gi`). 새 저장이 필요하면 이 표에 더하고, Supabase 테이블은 늘리지 않는다.
- **줄 끝**: 작업 사본은 CRLF, 저장소 blob은 LF다(`core.autocrlf=true`). `IMPLEMENTED.md`는 CRLF로 저장된 파일이고(CR이 줄 수보다 2개 많다) 뒤에 덧붙이기만 한다. 고친 뒤 `git diff --numstat`로 파일 전체가 바뀐 것으로 나오지 않는지 본다. Git Bash의 `sed -i`는 CR을 지우니 추적 파일에 쓰지 말고, CRLF를 지키는 node 스크립트나 편집기를 쓴다.
- **이 PC**: 헤드리스 Chrome은 한 번에 하나만 `--disable-gpu`로 띄운다. 여러 개를 띄웠다가 블루스크린이 두 번 났다. 띄우기 전에 다른 headless Chrome이 없는지 따로 명령으로 확인한다.
- **테스트 습관**: 빌드 id를 테스트에 글자로 적지 마라(`/\?v=\d{12}/`처럼 패턴으로). 소스 문장을 정규식으로 검사하는 테스트가 많으니, 함수 모양을 바꾸면 `grep -rn <함수명> test/`로 같이 고친다. `test/soon.test.mjs`의 계정 연결 테스트는 8번에 1번쯤 흔들린다. 그 파일만 다시 돌려 통과하면 된다.
- **성장 계획에서 주인이 정한 것(2026-11-29 "추천대로")**:
  - 참여자 수는 롤링페이퍼를 쓴 서로 다른 네트워크 수에 만든 사람 1을 더한 값이다(`crowdrules.js`: 3명이면 네온과 불꽃, 10명이면 메인 타워 1분 자동 예약과 금색 배지).
  - 수는 바로 보이고, 내용은 그날 0시에 열린다.
  - 연락처(이메일, 인스타 아이디)는 받지 않는다. 대기 신청은 푸시 알림으로만 받는다.
  - 사실이 아닌 문구는 쓰지 않는다("10초 만에", "영구 소장" 등. 페이지는 7일 간다).
  - 영상 워터마크는 Worker 변수 `BRAND_WATERMARK_TEXT`(기본 Wish Board)다. 서비스 이름도 Wish Board다.
  - 이벤트는 `/rt/event`와 `plaza-account.js`의 `EVENT_NAMES`로만 센다. 새 테이블은 만들지 않는다.
  - 업그레이드 가짜 문 카드는 `FAKE_DOOR_ON`이 정확히 `1`일 때만 켜진다. 주인이 켜기 전에는 꺼 둔다.
  - 유료 옵션은 숨긴다(`PAY_ON`을 넣지 않는다).
- **카카오**: 카카오디벨로퍼스 정책 제3조가 게임을 이용 제한으로 두므로 이 게임용 카카오 앱과 `KAKAO_JS_KEY`는 만들지 않는다. 공유는 휴대폰 공유 시트로 한다. 주인의 다른 카카오 앱은 건드리지 마라.
- **디자인**: 선물 보드는 카카오톡 선물 카드처럼 보이게 만든다(2026-11-28 LED 전광판 느낌은 주인이 거절). 큰 디자인 변경은 목업을 먼저 보여 준다. 화면 작업은 모바일만 보고 끝내지 않는다. 휴대폰, 태블릿, PC를 한 세트로 보고 맞춘다.
