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

**2LP 선택/교체 애니메이션은 디자인 시안만 있으며 이 소스에는 아직 구현되지 않았습니다. GitHub Pages 단독 저장 방식도 검토만 했으며 적용되지 않았습니다.** 현재 Java API가 필요합니다.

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

결과는 dist/입니다. 기존과 같은 단일 JAR 실행은 두 저장소를 나란히 clone한 뒤 백엔드의 build-app.sh를 실행합니다. 소스만 저장소를 나눴으며 운영 API 경로/CORS/인증 방식은 변경하지 않았습니다. 별도 호스트나 Pages 배포에는 경로·API 연결 설정 작업이 추가로 필요합니다.

## 문서와 검증

- docs/LABELS.md: 중앙 라벨 사용법·저장 계약·백업 정책
- docs/TESTING.md: 기존 통합 프로젝트 검증 기록(프런트 98개, 서버 47개)
- docs/ORIGINAL-PROJECT.md: 분리 전 프로젝트 설명과 당시 실행 방법. frontend/backend 하위 경로는 원래 단일 저장소 기준입니다.

DB, 업로드 이미지, 비밀번호, node_modules, dist는 포함하지 않습니다.

## Discogs 컬렉션 조회

관리자 로그인 후 **Discogs 컬렉션 불러오기**를 누르면 서버에 설정된 계정의 컬렉션을 페이지별로 조회합니다. 목록을 닫거나 로그아웃하면 조회 결과가 사라집니다. 기존 음반과의 대조는 후보 표시만 하며 저장, 이미지 다운로드, 공개 화면 반영은 하지 않습니다. 토큰 설정은 백엔드 문서를 참고하세요. 토큰을 프런트엔드나 저장소에 넣지 마세요.
