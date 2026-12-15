# 현재 작업 상태

| 항목 | 상태 | 근거와 다음 확인 |
| --- | --- | --- |
| 글 작성·렌더링 | 기본 레이아웃과 MDX 태그 연결 | [작성 절차](content/writing/README.md), [참조](content/writing/components.md) |
| 기존 표지·시리즈 | 주제별 모티프와 기존 순서 적용 | `npm run post:audit`에서 실제 목록과 이름 차이를 확인 |
| 공개 콘텐츠 | 개별 원고 검토 필요 | Astra는 공개용으로 전환했고, 다른 초안은 검토 후 전환 |
| Study Engine | Phase 0 도구와 초기 Gemini 실행 기록 있음 | 정식 비교 평가와 라벨링 증거는 [로드맵](study-engine/roadmap.md) 참조 |
| 연구 계획과 오래된 UI 계획 | 문서별 상태 유지 | 계획에서 실제 구현·배포 여부를 추론하지 않는다 |

## 블로그 개선 작업

| 작업 | 현재 상태 | 다음 작업과 근거 |
| --- | --- | --- |
| 기준선과 구현 범위 · P0 | 로컬 검증 완료 | 커밋과 작업 트리의 기존 실패를 구분하고 현행 UI·미디어 예산 문서를 갱신했다. [P0 실행 기록](plans/2026-12-05-blog-engineering-improvement-proposal.md#p0-실행-기록) |
| 일본어 문서 언어 · P1 | 구현·로컬 검증 완료 | 일본어 HTML은 `ja`, 경로와 필터는 `jp`를 사용한다. 일본어 검색 결과를 확인했다. [P1 구현 기록](plans/2026-12-05-blog-engineering-improvement-proposal.md#p1-구현-기록) |
| 제목·본문 폭 · P1 | 넓은 본문과 문서 세로 스크롤 적용 | B안 제목 위계를 유지하고 한국어·일본어 최대 760px, 영어 최대 720px를 적용했다. [본문 읽기 결정](plans/2026-12-05-blog-engineering-improvement-proposal.md#본문-읽기-결정) |
| ERD와 넓은 그림 · P2 | B안 적용·로컬 검증 완료 | 영어 Chat System에 `WideFigure`와 원본 링크를 적용했다. Chromium에서 1440px 뷰포트의 그림·본문은 864·720px, 375px 뷰포트에서는 둘 다 343px였다. 가로 넘침 없이 표시되고 키보드로 원본을 열어 돌아올 수 있었다. `blog:validate`와 격리 빌드 통과. [디자인 제안](plans/2026-12-05-blog-engineering-improvement-proposal.md#6-design--editorial-system) |
| PDF 데크 파일럿 · P2 | 가져오기·갱신 로컬 검증 완료 | Paper Project의 선택 페이지 변환과 순서 변경, 노트 보존, 실패 시 이전 결과 유지 확인. [파일럿 기록](plans/2026-12-05-blog-engineering-improvement-proposal.md#p2-데크-가져오기-파일럿) |
| 공개 데크 회귀 확인 · P3 | Akiya 공개 페이지·로컬 빌드 검증 완료 | 기존 52쪽 데크의 탐색, 좁은 화면, PDF 링크와 로컬 가져오기를 확인했다. [P3 검증 기록](plans/2026-12-05-blog-engineering-improvement-proposal.md#p3-akiya-공개-데크-검증) |
| 변경과 인수인계 | 공용 작업 절차 작성 | 여러 세션에 걸친 첫 구현에서 완료 조건, 선택과 검증 증거를 기존 작업 기록에 남긴다. [작업 절차](ops/change-workflow.md) |
| 이메일 운영 보고 | 1단계 로컬 구현·검증 완료 | `npm run report:preview`로 합성 주간 보고를 확인할 수 있다. 다음 단계는 승인된 읽기 권한으로 실제 한 주를 대조하는 것이다. [보고 설계와 인수인계](plans/2026-12-05-blog-reporting-agent.md#로컬-미리보기) |
