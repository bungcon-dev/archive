# Record Archive Frontend

React 19 + Vite 7 기반 개인 음반 아카이브 UI입니다.

## 연결 저장소

Backend: https://github.com/bungcon-dev/record-archive-backend

## 현재 구현 범위

- 음반 목록/상세, 관리자 CRUD, 앨범 검색 UI
- LP 자켓 열기/닫기, 회전·기울기, reduced-motion 대응
- 원판 색상·투명도, 스플래터 v1·마블 v2, 홈·재질 표현
- 기본/텍스트/이미지 중앙 라벨, 크롭·확대·위치·회전
- 한국어·일본어·영어, 라이트·다크 테마

**2LP 선택/교체 애니메이션은 디자인 시안만 있으며 이 소스에는 아직 구현되지 않았습니다.** 로컬 앱에서 음반을 관리하려면 Java API가 필요합니다.

## 로컬 개발

Node.js 22+와 npm이 필요합니다. 백엔드를 먼저 127.0.0.1:8080에서 실행하세요.

```sh
npm ci
npm test
npm run dev
```

http://127.0.0.1:5173 에서 엽니다. Vite가 /api 요청을 8080으로 프록시합니다. 비밀번호는 백엔드 실행 환경에서 설정하며 이 저장소에 저장하지 않습니다.

## 프로덕션 빌드

```sh
npm run build
# 네이티브 번들러 실행이 제한된 환경의 대안
npm run build:portable
```

결과는 dist/입니다. 기존과 같은 단일 JAR 실행은 두 저장소를 나란히 clone한 뒤 백엔드의 build-app.sh를 실행합니다. 소스만 저장소를 나눴으며 운영 API 경로/CORS/인증 방식은 변경하지 않았습니다. Pages 공개 미리보기는 아래의 별도 빌드를 사용합니다.

## 문서와 검증

- docs/LABELS.md: 중앙 라벨 사용법·저장 계약·백업 정책
- docs/TESTING.md: 기존 통합 프로젝트 검증 기록(프런트 98개, 서버 47개)
- docs/ORIGINAL-PROJECT.md: 분리 전 프로젝트 설명과 당시 실행 방법. frontend/backend 하위 경로는 원래 단일 저장소 기준입니다.

DB, 업로드 이미지, 비밀번호, node_modules, dist는 포함하지 않습니다.

## GitHub Pages 공개 미리보기

`npm run build -- --mode pages`는 `/archive/` 하위 경로에 배포할 읽기 전용 미리보기를 생성합니다. 기본값은 가상 예시만 표시합니다.

- 공개 목록을 연결하려면 저장소의 Actions 변수 `PAGES_LIVE_API_ORIGIN`에 포트, 끝 슬래시, 경로 없이 `https://<터널 이름>.trycloudflare.com`을 지정합니다. 로컬에서 Pages 빌드를 검증할 때는 `VITE_PAGES_API_ORIGIN` 환경변수에 같은 형식의 값을 지정합니다.
- 대상은 Pages 사이트에서 CORS로 읽을 수 있는 공개 전용 `GET /api/records` JSON 배열이어야 합니다. 연결된 응답 자체는 누구나 읽을 수 있으므로 개인 메모·보관 위치 등 비공개 데이터는 서버가 응답에 넣지 않아야 합니다.
- Pages는 인증 정보 없이 최대 5초 동안 목록만 요청합니다. 미설정, 연결 실패, 빈 목록일 때는 상태를 안내하고 예시만 표시합니다. 관리자 기능, 쓰기 요청, 외부 커버 및 라벨 파일은 지원하지 않습니다. 일반 Vite 빌드와 통합 JAR의 동작은 그대로입니다. 운영 H2나 업로드 폴더를 Pages 빌드에 복사하지 마세요.
