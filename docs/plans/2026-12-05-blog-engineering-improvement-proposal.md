# 블로그 엔지니어링 개선 제안서

2026-12-05 · 검토용 · 대상은 블로그 작성 및 게시 경로

후속 작업은 [블로그 변경과 인수인계](../ops/change-workflow.md)를 따른다. CI·배포·유입·인기 글 보고는 [정기 보고 에이전트 설계](2026-12-05-blog-reporting-agent.md)에 있다.

## 1. Executive Summary

첫 구현은 기존 편집 레이아웃에서 **제목 위계, 다국어 읽기 폭, 작은 화면에서 읽을 수 있는 그림**을 다룬다. 구현 기준은 기존 UI·글쓰기 문서에, 재현 가능한 조건은 기존 검증기에 둔다. 작성과 공개를 분리하는 MDX 워크플로, Astro 5의 정적 렌더링, Vercel, 언어별 URL, 기하학 썸네일과 이어 읽기는 이미 갖춰져 있다.

- **브라우저에서 확인한 문제.** Astra는 제목이 두 번 나타나고 320px에서는 두 제목과 본문 절 제목의 활자 크기가 같다. 영어 Chat System의 2058px ERD는 375px 화면에서 343px로 줄어 필드명을 읽기 어렵다. 일본어 게시글의 실제 문서 언어는 `jp`로 출력된다.
- **저장소에서 확인한 문제.** UI 문서가 설명하는 본문 배치와 현재 CSS가 다르다. 편집 절차는 미리보기와 공개 요건을 잘 안내하지만, 글의 주장·근거·그림을 어떻게 점검할지에 대한 공통 기준이 짧게라도 필요하다. 타입 검사와 브라우저 확인 범위도 CI의 검증 이름에서 드러나지 않는다.
- **검토 순서.** 현재 변경의 검증 실패를 분리한 뒤, 대표 글에서 행 길이 및 이미지 표현을 비교한다. 저자가 시안을 선택하면 기존 문서와 컴포넌트에 반영한다. 반복해서 발생하는 객관적 결함부터 검증을 보강하고, 외부 하네스·에디터·미디어 이전은 별도 결정으로 둔다.

## 2. Current State Audit

### 저장소와 실행 경계

기준 커밋은 `189b8d2`이고 작업 브랜치는 `feat/study-engine-phase0`다. 조사 시 작업 트리에 기존 수정·삭제·미추적 파일이 있었다. 현행 상태는 관련 파일의 작업 트리 복사본으로 확인했고, 실패 귀속을 위해 커밋 아카이브도 별도로 빌드했다. 복사본에서 ignore 대상, 환경변수 파일, 원본 Git 메타데이터를 제외하고 설치된 의존성을 재사용했다.

| 영역 | 확인한 동작과 판단 |
| --- | --- |
| 지침과 문서 | 커밋의 장문 `CLAUDE.md`는 작업 트리에서 이미 `@AGENTS.md`와 문서 링크로 축소되어 있다. `docs/README.md`가 절차·참조·결정·계획의 위치를 정의하고, 코드 맵이 탐색을 돕는다. 글쓰기 시작점에는 `.vscode/hunbot.code-snippets`가 있다. 블로그용 별도 에이전트 Rules나 상시 실행 편집 프롬프트는 조사한 설정에서 찾지 못했다. `.agents/skills/`의 Modern Web Guidance와 Chrome Extensions, `.claude/skills/`의 대응 심볼릭 링크 및 `skills-lock.json`은 조사 시 작업 트리에 있었다. 공유 배포 상태나 호스트별 로딩은 미확인이다. |
| 작성과 공개 | `post:new`와 VS Code 스니펫으로 작성한다. 개발 서버의 `/__drafts/`는 완전히 메타데이터가 없는 글도 메모리 기본값으로 미리 본다. 게시에는 Zod 스키마와 `getAllPosts()`의 draft·placeholder 필터가 적용된다. 현재 빌드의 두 HTML 출력 경로에 `/__drafts/` 디렉터리가 없었다. |
| MDX와 본문 | Astro에서 CJK 강조 파싱, 수식, 로컬 링크와 외부 링크 처리를 적용한다. MDX의 기본 태그 주입은 `remark-editorial-components.mjs`에 있고 이미 선언한 바인딩을 존중한다. 블로그는 `BlogPost.astro`의 편집 레이아웃을 사용한다. `prose.css`는 학술 리뷰 등과 공유되므로 블로그 변화의 영향 범위를 확인해야 한다. |
| 디자인 | `tokens.css`는 종이색·잉크·강조색과 언어별 글꼴을 관리한다. `prose.css`는 공통 요소를, `editorial.css`는 블로그의 본문과 사이드바를 관리한다. 목차, 시리즈, 출처와 이어 읽기의 역할이 이미 있다. Astra 표지 모티프는 목록과 관련 글에 쓰인다. |
| 미디어 | `public/images`와 기존 경로 규칙을 사용한다. 폭별 변형과 치수를 가진 수동 매핑은 `responsive-public-images.ts`에 세 항목이 있다. 일반 Markdown 이미지는 해당 매핑을 거치지 않는다. `WideFigure`는 폭 예외와 캡션을 제공하며 자체 이미지 출력에 lazy 로딩을 적용한다. 현재 이미지 Props에는 치수나 변형이 없다. `media:validate`는 미디어 companion 계약을 검증한다. |
| 빌드와 운영 | `npm`·Node 24, Astro와 Pagefind, Vercel `main` 배포 설정이다. 작업 트리의 공개 API 허용 목록은 조회수 하나다. GitHub Actions는 원본 검증과 Node 테스트 후 빌드, 출력 검증을 실행한다. `ui:validate`는 소스·HTML의 계약을 확인한다. CI 단계에 `astro check`, 실제 브라우저 회귀, 스크린 리더 검사, 시각 비교는 없다. |

[문서 인덱스](../README.md) · [작성 결정](../decisions/blog-authoring.md) · [공개 검토](../content/workflow.md) · [콘텐츠 스키마](../../src/content.config.ts) · [CI](../../.github/workflows/ci.yml)

### 대표 게시글 브라우저 확인

로컬 복사본의 `.vercel/output/static`을 Chromium 153.0.8010.12에서 열었다. Playwright가 HTTP 요청에 생성 파일로 응답했고, 외부 네트워크 요청은 차단했다. 9개 페이지를 1440·800·320 CSS px 라이트와 375 CSS px 다크로 확인했다. 스크린샷은 분석 동의를 거절한 상태다. 원격 웹폰트 차단으로 글줄 수치와 화면은 시스템 대체 글꼴 기준이다.

| 표본 경로 | 브라우저 및 원문에서 확인한 사항 |
| --- | --- |
| `/ko/blog/study/astra/` | 1440px에서 헤더 외곽 980px, 본문 문단 680px, 사이드바 208px. 헤더와 본문 문단의 왼쪽 위치는 각각 230px, 264px이다. 320px에서 헤더와 본문 H1 및 첫 H2가 모두 31.5px이다. 320px에서 목차 버튼의 Enter 열기·Esc 닫기를 확인했다. 저자가 핵심 요약과 예시를 직접 연결하는 흐름은 유효하다. |
| `/en/blog/technical_note/chat/chatting-system01/` | 같은 ERD가 상단 hero와 본문에 표시된다. 375px에서 본문 그림 폭 343px, 원본 2058×804, alt는 `ERD`다. 두 이미지에 치수·`srcset`이 없고 본문에는 캡션과 원본 열기 링크가 없다. 이어지는 스키마 설명은 일부 질문에 답하므로 함께 보존할 가치가 있다. |
| `/ko/blog/paper-review/whitepaper_ai_frontier_2024/`, `/jp/blog/paper/whitepaper_ai_frontier_2024/`, `/en/blog/paper/whitepaper_ai_frontier_2024/` | 같은 주제의 세 언어 표본. 한국어 글은 도입부터 저자의 2026년 관점을 제시하고, 백서 요약과 후속 흐름을 나눈다. 특정 Figure를 논할 때는 원문 링크와 해당 Figure 번호를 함께 찾을 수 있게 하면 근거 확인이 쉬워진다. 일본어 HTML의 `lang="jp"`는 번역 링크의 `hreflang="ja"`와 다르다. |
| `/ko/blog/devlog/blog/blog_develop_14/`, `/ko/blog/devlog/on-the-block/on-the-block05/` | 개발일지 14는 이미지 변환의 변환 전후 바이트와 관련 결정을 같은 글에 둔다. 이런 수치는 당시 측정의 범위·시점을 유지해야 한다. 320px에서 개발일지 14 표의 가로 스크롤은 블록 안에 머문다. On-the-Block은 시리즈와 이어 읽기 표본으로 사용했다. |
| `/en/blog/product_thinking/how/` | 날짜, 고민, 이후에 다시 읽은 시점이 글의 전개를 이룬다. 이 시간 순서와 질문형 문체를 저자의 의도로 보존할 수 있다. |
| `/en/blog/review/kossda_snu01/` | 수식 8개를 렌더링한다. CDN 스타일을 차단하면 네 너비 모두 페이지 가로 넘침이 발생했다. 설치된 KaTeX 0.16.22의 CSS와 폰트를 로컬에서 공급한 대조에서는 네 너비 모두 페이지 폭 안에 들어왔다. 사이트가 요청하는 CDN 버전은 0.16.8이다. 이 대조는 스타일 의존 재현이며 공개 배포 장애의 증거로 사용하지 않는다. |

외부 스타일 차단 기준 HTTP 200은 36/36, 페이지 가로 넘침이 없었던 조합은 32/36이다. 넘친 네 조합은 모두 같은 수식 글이었다. Astra, 영어 Chat System, 일본어 WhitePaper에 320px에서 본문 텍스트 간격을 덮어쓴 제한적 확인에서도 페이지 폭은 유지됐다. 표 내부 스크롤은 여러 글에서 관측했으며 키보드 스크롤·스크린 리더 조작은 추가 검증 대상이다.

**Astra, 1440px 라이트.** 헤더, 본문 제목, 이어 읽기가 한 화면에 드러난다.

![Astra 데스크톱에서 헤더 제목 아래에 별도의 본문 제목이 있고 오른쪽에 이어 읽기와 참고 링크가 보인다](assets/2026-12-05-blog-engineering/astra-desktop.png)

| Astra · 375px 다크 | Chat System · 375px 다크 |
| --- | --- |
| ![Astra 모바일에서 영문 헤더 제목과 한국어 본문 제목이 연이어 표시된다](assets/2026-12-05-blog-engineering/astra-mobile.png) | ![Chat System 모바일에서 네 개 테이블을 담은 ERD가 폭 343px로 축소되어 필드명을 읽기 어렵다](assets/2026-12-05-blog-engineering/chat-erd-mobile.png) |

### 본문 폭 대조

1440px에서 문단의 max-width만 임시 CSS로 바꿨다. 첫 8개 이내의 긴 최상위 문단(문자열 길이 160 초과)에서 DOM Range로 줄을 식별하고 문단의 마지막 줄을 뺀 뒤, 화면에서 폭을 가진 grapheme의 줄당 개수를 셌다. 괄호는 현행 폭에서 집계한 줄 수다. 혼합 문자열·대체 글꼴·표본 수의 영향을 받는다.

| 글 | 600px P50 / P90 | 현재 680px P50 / P90 | 760px P50 / P90 |
| --- | --- | --- | --- |
| Astra · KO | 49 / 51 | 55 / 58 (3줄) | 66 / 66 |
| Chat System · EN | 68 / 75 | 77 / 86 (13줄) | 86 / 92 |
| WhitePaper · JP | 45 / 61 | 52 / 75 (37줄) | 57 / 76 |

이 실험으로 영어 본문을 더 좁게 두는 대안을 검토할 근거가 생겼다. Astra의 작은 표본과 세 언어의 다른 글꼴을 고려해 이 수치로 공통 폭을 확정하지 않는다. 브라우저 DOM에서 최상위 문단은 1440px에서 한국어·일본어 17px/34px, 영어 18px/36px였다. `prose.css`의 기본 줄높이 1.85·1.8에 `editorial.css`의 최상위 문단 2가 우선한다.

## 3. Research Findings

| 근거와 종류 | 이 저장소에서의 적용과 확인 |
| --- | --- |
| **OpenAI Harness Engineering** · 2026-02-11 사례. 전용 제품과 대규모 에이전트 변경을 전제로 저장소를 지식의 원천으로 두고, 짧은 진입점과 기계적 제약을 사용했다. 프로젝트 내 경험 보고다. | 이미 잡힌 `AGENTS.md → 문서 → 코드/검증기` 구조로 문서 드리프트를 해결한다. 독립 문서 트리와 정리 에이전트를 만들 비용은 지금 발생시키지 않는다. 새 세션에서 단문 요청으로 올바른 소유 문서와 검사까지 도달하는지 확인한다. [OpenAI 사례](https://openai.com/index/harness-engineering/) |
| **Codex Goals, Best Practices, Astra** · 제품 문서와 2026-09-11 모델별 실험. 완료 조건과 증거를 분명히 하고, Skill의 맥락·실행 비용은 모델과 작업에 따라 달라진다. | 미디어 회귀 조사처럼 종료 조건이 분명한 작업에만 Goals를 선택적으로 쓴다. 종료 조건은 양쪽 도구가 읽는 계획이나 작업 설명에도 둔다. Skill에는 먼저 일반 요청과 기존 문서로 실패가 반복됐는지 확인한다. 모델별 실험 결과를 이 저장소의 개선률로 환산하지 않는다. [Goals](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex) · [Best Practices](https://learn.chatgpt.com/guides/best-practices) · [Astra 실험](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra) |
| **Anthropic** · 2025-11-26 장기 실행 사례와 2026-03-24 설계 실험. 세션 간 아티팩트와 브라우저 평가가 누락을 찾았고, 평가자 판단은 교정이 필요했다. UI 실험의 일부 반복 실행은 수 시간 걸렸으며 연구자 선호와 자동 점수가 항상 일치하지 않았다. | 기존 검사 결과와 전후 화면을 사용해 구현 뒤 평가 패스를 둔다. 수정자에게도 똑같은 통과 조건을 주되 저자가 의미·문체와 최종 시안을 확인한다. 장기 작업은 기존 계획 한 곳에 현재 상태를 기록한다. [장기 실행 사례](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) · [설계 실험](https://www.anthropic.com/research/harness-design-long-running-apps) |
| **WCAG 2.2와 언어 태그** · 2024-12-12 Recommendation. 1.4.10 Reflow와 1.4.12 Text Spacing은 AA다. 1.4.8의 80/40 글리프는 AAA의 조절 수단 기준이다. KLReq는 2026-03-21 Group Note Draft다. | 320px에서 읽기와 기능을 유지하고, 표·도면 같은 2차원 콘텐츠는 필요한 영역 안에서 다룬다. 간격 덮어쓰기를 검사하고, 일본어 `lang="ja"`는 기존 `/jp/` 식별자와 분리한다. 고정 px 또는 모든 언어의 `ch`를 가독성 규칙으로 삼는 대신 실제 줄바꿈을 비교한다. [WCAG](https://www.w3.org/TR/WCAG22/) · [Visual Presentation](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation) · [Hangul Text Layout](https://www.w3.org/TR/klreq/) · [IANA 언어 레지스트리](https://www.iana.org/assignments/language-subtag-registry/language-subtag-registry) |
| **Dyson & Haselgrove, Munzner** · 2001년 화면 읽기 실험은 행 길이와 읽기 속도에 따른 이해·읽기율·스크롤 차이를 살폈다. 2009년 InfoVis 논문은 독자가 풀 문제, 데이터·과업, 인코딩, 구현에 맞는 검증을 제안한다. | 영어 대조의 후보 폭을 줄여갈 근거와 검증 방식으로 사용한다. 오래된 영어 중심 통제 실험으로 한국어 px를 정할 수 없다. ERD라면 특정 관계 찾기, 차트라면 두 조건 비교처럼 독자가 답해야 할 질문을 먼저 적고 그림과 설명을 선택한다. [화면 읽기 실험](https://www.renevanmaarsseveen.nl/wp-content/uploads/overig3/effectief%20lezen%20van%20scherm.pdf) · [InfoVis 논문](https://vis.csail.mit.edu/classes/6.859/readings/pdfs/Munzner-ANestedModelForVisualizationDesignAndValidation.pdf) |
| **Chrome 웹 지침과 web.dev** · 지속 갱신되는 구현 문서. 줄바꿈·텍스트 확대, 이미지 크기 예약과 실제 LCP 항목의 요청 우선순위를 안내한다. Chrome의 에이전트용 DevTools는 상호작용·에뮬레이션·런타임 진단 도구다. | 로컬 지침의 필요한 항목과 브라우저를 읽기 변경에 활용한다. 이미지 치수는 기존 경로를 유지해 추가 가능하고, 우선순위는 실제 요청과 LCP 후보를 확인해 선택한다. 정적 빌드의 자산 합계, 실험실 타이밍, 필드 성능은 각각 별도로 기록한다. 이 작업의 화면·크기 확인에는 기존 브라우저로 충분했다. [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance) · [공개 가이드 코드](https://github.com/GoogleChrome/modern-web-guidance) · [DevTools](https://developer.chrome.com/docs/devtools/agents) · [CLS](https://web.dev/articles/optimize-cls) · [LCP](https://web.dev/articles/optimize-lcp) |
| **Minto, Google, GitHub Docs** · 저자의 비즈니스 글쓰기 방법과 기술문서의 편집 지침. Google은 문단의 한 중심 생각, 중요한 정보의 위치, 시각 자료의 alt·캡션·긴 설명을 안내한다. GitHub는 실제 저장소에서 `markdownlint` 규칙 등록, 오류·경고 설정, 규칙별 양성·음성 테스트를 관리한다. | 분석 글에 핵심 주장과 근거의 순서를 적용하고, 개발일지와 에세이의 전개를 살린다. GitHub의 규칙 코드와 테스트의 연결만 참고한다. 기존 Astro 검사에서 표현할 수 있는 정확한 조건을 먼저 쓴다. [Minto](https://www.barbaraminto.com/concept) · [Google 문단](https://developers.google.com/style/paragraph-structure) · [Google 그림](https://developers.google.com/style/images) · [GitHub 구현 안내](https://github.com/github/docs/blob/main/src/content-linter/README.md) |
| **Playwright** · 테스트 도구 문서. 화면 기준 이미지는 실행 환경에 의존하고, 자동 접근성 탐지는 일부 문제를 다룬다. | 브라우저에서 폭·실제 이미지·키보드 계약을 먼저 확인한다. 화면 고정 비교는 반복 회귀와 안정적인 렌더링 환경이 확인될 때 고려한다. [Visual Comparisons](https://playwright.dev/docs/test-snapshots) · [Accessibility Testing](https://playwright.dev/docs/accessibility-testing) |

## 4. Gap Analysis

| 처리 | 착수할 범위 |
| --- | --- |
| **Keep** | Astro·MDX·Vercel·Git 작성, 기존 draft/placeholder 차단, URL과 SEO, Pagefind, 기본 MDX 컴포넌트, CJK 처리, 시리즈와 썸네일, 자산 예산과 기존 검증을 유지한다. |
| **Improve** | 제목과 본문의 위계, 일본어 문서 언어, 언어별 행 길이, 작은·넓은 시각 자료의 선택과 상세 확인, 이미지 공간 예약을 보강한다. 일본어 언어 속성 변경은 CSS와 브라우저 스크립트의 소비자까지 확인한다. |
| **Consolidate** | UI 지침의 폭·활자, 작성 가이드의 편집 절차, 컴포넌트의 Props, 운영 문서의 예산을 각각 기존 소유 위치에 둔다. 코드 맵과 기능 문서는 소유 파일에 연결한다. |
| **Remove** | 활성 UI 지침의 980px 공통 정렬과 `--prose-measure` 설명, 성능 문서의 ‘민감 확장자에서만 실패’ 설명을 현재 계약에 맞게 교체한다. ‘초안 공개’ 등 해결된 과거 지적은 계획의 당시 기록으로 남기고 활성 체크리스트에서 뺀다. 미디어 ADR의 API 두 개 설명은 시점 표시나 현행 링크로 바로잡는다. |
| **Introduce** | 대표 글과 브라우저 확인 절차, 글 유형별 짧은 리뷰 방법, 누락을 방지하는 좁은 회귀 검사를 도입한다. 먼저 기존 문서와 검증기를 확장한다. |
| **Defer** | R2·미디어 Manifest·WYSIWYG ADR 실행, 범용 린터/자동 교정, 상시 화면 diff, 신규 Skill·MCP·Hook·Subagent·Agent Framework, 전체 기존 글 개편을 보류한다. |

## 5. Target Architecture

| 책임 | 정본 | 다음 실행에서 활용하는 방식 |
| --- | --- | --- |
| 범위·권한·진입점 | `AGENTS.md`, 현재의 `CLAUDE.md` import, [문서 인덱스](../README.md) | 작업에 관련된 문서만 찾는다. `CLAUDE.md`에는 Claude 전용 차이가 생긴 경우만 기록한다. |
| 디자인과 콘텐츠 표현 | [UI 규칙](../ops/ui-conventions.md), `tokens.css`, `prose.css`, `editorial.css` | 토큰과 본문 규칙을 읽고 CSS·DOM·화면을 함께 확인한다. 정해진 사용자 정책과 구현값은 각각 한 곳에서 관리한다. |
| 글쓰기와 공개 판단 | [작성 가이드](../content/writing/README.md), [공개 검토](../content/workflow.md) | 가이드에는 초안·리뷰 절차와 글 유형 선택을, 공개 문서에는 권리·번역·공개 승인과 데이터 경계를 둔다. |
| 콘텐츠와 미디어 구현 | [컴포넌트 참조](../content/writing/components.md), [공개 이미지 가이드](../content/public-images.md), 스키마·컴포넌트 코드 | 글은 기존 MDX 태그와 공개 경로를 사용한다. Props와 예외는 참조에, 크기·가공·권리 주의는 이미지 문서에 둔다. |
| 검증과 의사결정 | `package.json`, `.github/workflows/ci.yml`, 검증기, [운영 문서](../ops/), [결정 기록](../decisions/) | CI 명령은 코드에서 읽고 사람이 볼 표본과 관찰 방법은 관련 운영 절에 기록한다. 지속적인 정책 변경의 이유만 결정 기록에 남긴다. |

**작업 흐름**

목적과 대상 → 해당 지침·코드·표본 확인 → 수정 전 재현과 완료 조건 기록 → 좁은 구현 → 빌드·실제 렌더 확인 → 저자 검토 → 공개 결정. 반복 실패의 재현 방법은 소유 문서나 테스트에 반영한다. 제안서는 이 전환의 기록으로 `docs/plans/`에 둔다.

## 6. Design & Editorial System

### 본문과 페이지

- **제목과 스캔 순서.** 기존 frontmatter 제목을 페이지의 기본 H1으로 취급하는 방향을 제안한다. 새 글에서는 본문이 첫 절부터 시작할 수 있게 가이드한다. 기존 본문 H1은 문구와 의미를 저자와 확인한 뒤 해당 글 단위로 다룬다. 제목·부제·절·목차를 320px와 데스크톱에서 비교하고 앵커와 검색 노출을 확인한다.
- **활자 선택.** 현행 serif 제목, sans 본문, mono 메타와 종이·잉크 토큰을 기준으로 삼는다. A안은 본문 폭을 유지하고 제목과 문단·목록 간격을 조정한다. B안은 언어별 폭을 조정하면서 본문 정렬을 안정시킨다. 600/760px 대조는 첫 실험이며, 실제 폰트 로드 상태에서 줄 끝, 다시 읽는 위치, 라틴 식별자·수식 혼합 및 제목 넘침을 비교한다. `ch`는 숫자 0의 폭이므로 라틴의 근사치로 사용하고, CJK 후보는 `ic`/폰트 상대 단위나 별도 max-inline-size와 실제 샘플로 판단한다. rem 기반 확대와 unitless line-height, 문단·목록·인용의 간격은 함께 보되 한 번에 한 변수를 바꿔 영향이 드러나게 한다.
- **정렬과 보조 정보.** 공통 페이지 프레임, 읽기 폭, 넓은 블록 폭을 별도 역할로 표현한다. 현재 그리드는 사이드바 유무에 따라 문단의 시작 위치를 바꾼다. 헤더·본문의 왼쪽 정렬을 맞출지 여부는 같은 텍스트의 정렬 시안을 검토해 결정한다. 목차·보조 탐색·코드·인용·캡션은 역할에 맞게 시각 계층을 적용한다. 캡션은 그림과 가까이 두고 긴 설명은 읽을 수 있는 문장으로 유지한다.
- **언어와 읽기 설정.** URL·콘텐츠 ID의 `jp`는 유지하면서 블로그 문서 언어에 유효한 `ja`를 적용하는 안을 추천한다. `:lang(jp)`, JS의 문서 언어 참조, 대체 텍스트·폰트·번역 링크를 함께 검증하고, 다른 레이아웃은 영향 확인 후 범위를 정한다. 한국어의 `keep-all`은 혼합어·긴 토큰에서 단절과 여백을 함께 확인한다. `text-wrap: balance`는 짧은 제목 후보에만 실험한다.

### 시각 자료와 콘텐츠 처리

| 독자가 할 일 | 표현과 구현 방향 | 수용 확인 |
| --- | --- | --- |
| UI의 상태나 변경점 찾기 | 일반 이미지는 본문 열에 둔다. 관련 영역만 자르고 단계를 문장이나 캡션으로 적는다. 단순 개념도는 내용이 필요한 크기만 사용하고, 내용형 SVG는 이름과 텍스트 설명을 제공한다. | 모바일에서 표시하려는 버튼이나 상태를 찾고, 이미지 없이도 변경 이유를 설명할 수 있다. |
| 복잡한 시스템 관계 읽기 | 기존 `WideFigure`를 넓은 그림의 기본 후보로 삼는다. 모바일에는 짧은 핵심 설명과 허용된 원본·상세 링크, 필요한 경우 분할 뷰 또는 키보드로 조작 가능한 국소 스크롤을 사용한다. | Chat System에서 `chat_rooms`와 `chat_room_members`의 관계를 찾아 설명한다. 확대/원본 접근과 본문 흐름을 모두 확인한다. |
| 연구 Figure나 수치 비교 | 본문에서 무엇을 비교할지 알려주고, 단위·모집단·조건·오차/누락을 해당되는 만큼 캡션이나 인접 본문에 보존한다. 원문 Figure 번호, 출처, 재사용 권리를 확인한다. 권리가 불분명하면 원문에 연결하거나 허용된 데이터로 도식을 작성한다. | 그림만으로 지지되는 주장과 저자의 해석을 확인할 수 있다. 색 이외의 표지와 텍스트 대안이 있고, 상세 수치가 필요한 글은 표·원자료로 연결한다. |
| 정확한 코드·수식·표 값 확인 | 복사 가능한 Shiki 코드, KaTeX 수식, 의미 있는 헤더가 있는 HTML 표를 우선한다. 긴 블록은 자체 폭과 스크롤을 관리하고 키보드 조작을 확인한다. 수식의 주요 변수와 관계는 본문에서 설명한다. | 코드 복사, 표 헤더와 값 대응, 키보드 초점·스크롤·빠져나오기, 수식 로드 실패 대조로 확인한다. |
| 입력을 바꿔 결과 비교 | 상호작용이 과제에 필요할 때 기존 정적 우선 패턴을 쓴다. 입력의 의미·기본 상태·텍스트 결과를 제공하고, 필요한 스크립트를 해당 경로에 한정한다. | 키보드·터치·모션 감소 상태에서 결과를 읽는다. 스크립트가 없을 때도 요점과 출처에 도달할 수 있다. |

이미지 경로 정책은 유지한다. 첫 구현은 `WideFigure` 또는 한 개의 기존 이미지 경로에서 명시적 치수 쌍과 공간 예약을 검증한다. 실제 LCP 후보는 지연 로딩 없이 요청 우선순위를 확인하고, 하단 그림은 지연 로딩과 실제 표시 폭에 맞춘 변형을 고려한다. 반복 작성 부담이 확인되면 기존 로컬 이미지 매핑이나 기존 파서에서 로컬 파일의 치수를 빌드 시 파생하는 안을 비교한다. 이 경우 대상은 `public/` 경계 안의 경로로 한정하고 네트워크 조회·기존 URL 변경 없이 처리한다. 객체 저장소와 편집기는 조사 당시의 작업 트리 초안 `docs/decisions/authoring-editor-and-media.md`에서 별도 결정을 기다린다. [현행 이미지 가이드](../content/public-images.md)

### 저자의 편집 흐름

| 글의 목적 | 구조 선택과 편집 질문 |
| --- | --- |
| 기술 분석 | 질문과 현재 답을 앞에 두고, 근거·선택지·사례·한계로 내려간다. 머리말과 첫 문장만 읽어도 논리의 진행을 알 수 있는가? |
| 논문 리뷰 | 연구 질문 → 접근·비교 조건 → 결과 → 저자의 해석·한계를 한 가지 기본 흐름으로 사용한다. 원문이 직접 보인 것과 본문이 추론한 것을 문장 단위로 찾을 수 있는가? |
| 개발 기록 | 증상과 영향 → 재현·선택 → 결과 → 남은 문제를 기본으로 한다. 시행착오의 순서가 결정을 이해시키는 경우 시간순을 유지한다. 측정은 기준 버전, 입력, 전후 조건을 함께 남긴다. |
| 개인 에세이 | 장면, 질문, 시간의 전개를 허용한다. 문단이 같은 질문을 반복하거나 독자가 맥락을 잃는 곳만 지적한다. 미해결 결론을 저자의 판단으로 보존한다. |

AI 검토는 먼저 절마다 핵심 주장과 근거를 짚고, 문단이 하나의 생각을 전개하는지와 절 제목을 훑었을 때 구조가 드러나는지 확인한다. 용어는 첫 등장과 한·영 대응 표현, 식별자를 대조한다. 그다음 기술적 오류·근거 부족·중복·그림이 필요한 위치를 파일과 근거를 붙여 제안한다. 표현 수정은 의도가 분명한 작은 범위에서 검토하고, 의미·목소리·제목·증거 채택·번역·공개 여부는 저자가 판단한다. 문장 수·글자 수·그림 비율은 검토 단서로만 사용한다. [작성 가이드](../content/writing/README.md) · [Google Technical Writing](https://developers.google.com/tech-writing) · [GitHub Content Design](https://docs.github.com/en/contributing/writing-for-github-docs/content-design-principles)

## 7. Harness Design

- **진입점 하나.** 현재 `CLAUDE.md`의 `@AGENTS.md`를 사용한다. Claude Code의 직접 `AGENTS.md` 로딩은 버전·설정에 따라 달라지므로 현재 import가 호환 경로다. 팀 공유 문맥은 저장소 문서에 둔다. 개인 자동 메모리에는 공개 정책이나 검증 기준을 맡기지 않는다. [Codex AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md) · [Claude Code 프로젝트 지침](https://code.claude.com/docs/en/memory)
- **작업 문맥.** 예를 들어 “Chat System의 ERD를 폰에서 읽기 쉽게 해줘”라고 받으면 에이전트는 컴포넌트 참조와 UI 규칙을 열고, 모바일의 읽기 과제를 명시하고, 현재 그림·대체 텍스트·기존 `WideFigure`를 확인한다. 변경 후 모바일과 데스크톱에서 그 관계를 찾을 수 있는지, 소스·URL·이미지 요청이 보존되는지를 확인하고 증거를 남긴다.
- **실행할 수 있는 제약.** 타입·렌더·출력 링크·draft 누출·로컬 이미지 해상도·페이지 overflow처럼 실패 이유를 설명할 수 있는 규칙은 기존 검사 가까이에 둔다. 의미가 있는 alt, 인용의 해석, 독자 과제 달성은 사람에게 보여줄 근거를 수집한다. 결함의 원인이나 명확한 처방이 없으면 경고 수준에서 살핀다.
- **피드백.** 작업 요약에서 변경 범위, 재현 환경, 통과·실패·미확인, 저자 판단 지점을 짧게 남긴다. 구현을 마친 뒤 같은 기준으로 독립적인 검토 단계에서 출력과 원문을 다시 살핀다. 반복 문제가 있으면 실패를 재현하는 최소 표본을 만들고 규칙 소유 문서나 검사 하나를 고친다.
- **도구의 도입 조건.** 기본은 기존 CLI·로컬 브라우저다. Skill은 문서로 해결되지 않는 반복 절차가 같은 입력·출력을 가질 때만, Playwright/axe 또는 DevTools MCP는 반복 회귀를 현재 확인 방식으로 재현하기 어려울 때만 비교한다. 신규 설치나 연결은 각 후보의 판단 시점에 결정한다. 구체적인 비용과 대안은 §10에 둔다.

## 8. Verification Strategy

### 이번 실행 결과

복사본에서 `nvm use`로 Node 24.22.3을 선택하고 기존 명령을 실행했다. 브라우저 측정은 같은 파일을 공급한 뒤 `document.fonts.ready`를 기다려 DOM의 사각형·계산 스타일·`scrollWidth`를 읽었다. 반복 확인 시에도 현재 작업 트리와 비교할 커밋을 기록하고, 원본의 환경변수 없이 같은 빌드 경로를 사용한다.

| 검사 | 작업 트리 복사본 | 커밋 복사본과 해석 |
| --- | --- | --- |
| `npm run build` | 통과. 두 출력 경로에 HTML 각 308개, Pagefind 각 117페이지. 학술 리뷰 글 없음과 일본어 stemming 미지원 안내가 있었다. | 통과. 원격 CI나 Vercel 배포는 확인하지 않았다. |
| `npm test` | 296/296 통과. | 별도로 실행하지 않았다. |
| `content:validate` | 실패. `blog:validate`는 233개 frontmatter 처리, 메타데이터 없는 28개 로컬 초안을 제외. 이후 Library에서 동일 paper id·itemId 중복으로 종료했다. 뒤에 연결된 하위 검증은 이 실행에서 도달하지 않았다. | 통과. 중복은 작업 트리 미추적 데이터와 기존 샘플의 충돌이다. |
| `links:validate` | 실패. 잘못된 언어 접두사 중복과 미생성 목적지 2개가 두 출력 경로에서 각각 보고됐다. | 통과. 기존 두 디렉터리 출력 때문에 같은 출처→목적지가 중복 집계된다. |
| `perf:budget` | 실패. `public/images` 해당 확장자 합계 19,261,374 B로 19,200,000 B 상한 초과. 첫 assert에서 멈춰 개별 상한의 실행 결과는 미확인이다. | 통과. 작업 트리의 로컬 추가 이미지가 예산에 포함된다. |
| `npm run astro -- check` | 실패. 243개 파일을 검사해 오류 14개. 예로 `PickCard.astro`, `draft-sources.ts`, 로컬 상호작용 프리뷰의 타입 진단이 있다. | 248개 파일에서 같은 14개 진단. 본 구현 작업과 분리해서 처리할 기존 부채다. |
| 기타 검증 | `product:validate`, `csp:validate`, `views:validate`, `blog:listing:validate`, `routes:validate`, `seo:validate`, `ui:validate`, `search:validate`, `homepage:validate`, `library-page:validate`, `post:audit` 통과. 개별 실행으로 CI 앞단 실패 이후의 결과도 확인했다. | 이 묶음은 작업 트리에서만 실행했다. |

### 구현 단계의 평가 계약

| 시점 | 자동·객관적 관측 | 사람의 검토 |
| --- | --- | --- |
| 원본과 공개 | Node 24에서 관련 기존 검사와 빌드. MDX·스키마·제목/앵커·이미지 경로·리소스 공개 계약을 점검한다. `links:validate`는 생성물의 내부 `href`·`src`를 검사하므로 신규 `srcset` 후보·앵커에 공백이 있으면 좁은 단위 테스트로 보완한다. | 외부 근거로 추적 가능, 원본과 해석이 구분됨, 저자의 문체와 공개 승인 유지. |
| 레이아웃·접근성 | 대표 경로를 320/375/중간/데스크톱, 라이트·다크로 렌더링한다. 페이지 overflow, 문서 언어, 이미지 load와 크기 예약, 포커스 가능한 컨트롤과 숨김 상태, 목차 앵커를 확인한다. 200% 텍스트 확대와 320 CSS px 상당 Reflow, 사용자 지정 간격도 확인한다. 두 테마의 캡션·링크·메타에서 실제 전경/배경으로 WCAG AA 텍스트 대비를 확인한다. | 제목→첫 주장 찾기, 긴 문단의 다음 줄 복귀, 국소 스크롤 영역의 키보드 접근과 이탈, 포커스 표시·보조기기 읽기 순서, 대체 설명의 충분함을 확인한다. |
| 미디어와 성능 | 동일 페이지·브라우저·DPR·뷰포트·캐시 상태에서 `currentSrc`, 응답 바이트, 이미지 로딩 전후 위치를 기록한다. 폰트 준비와 이미지 decode 이후 스크린샷을 찍는다. 지연 네트워크와 CDN CSS 미공급 조건도 별도로 본다. | 축소해도 관계나 수치를 찾을 수 있는지, 정보 손실 없이 용량이 줄었는지 확인한다. |
| 회귀와 재평가 | CSS/MDX 공통 변경에서 대표 표본을 반복 확인한다. 문제가 재발하면 안정적인 DOM assertion을 먼저 만든다. 화면 diff 도입 시 OS·브라우저·폰트·DPR·테마·동의 상태·애니메이션을 고정하고 외부 변동 영역을 제어한다. | 의도한 변화와 원치 않은 변화를 전후 화면에서 비교한다. 화면 기준 갱신과 디자인 선택은 검토를 거친다. |

이번 실행의 브라우저 커버리지는 §2에 한정된다. 이 작업에서 실제 내려받은 폰트의 글리프·줄바꿈, 원격 CSP/성능/댓글·조회수, 200% 확대, 전체 키보드·스크린 리더 조작, 실제 기기·Safari/Firefox, `WideFigure`의 공개 글 사례, CLS·LCP 수치는 미확인이다. 생성 파일 가로 폭의 정상 여부와 뷰포트당 한 테마의 표본 검사로 WCAG 적합성을 결론내리지 않는다.

## 9. Implementation Roadmap

| 순서 | 범위와 의존성 | 완료 조건 |
| --- | --- | --- |
| **P0 · 기준선과 범위 정리** | 현재 작업 트리의 공개 대상과 기존 변경의 소유자를 확인한다. 커밋/작업 트리 검증 차이를 보존하고, 진행할 구현 diff와 데이터 정리를 분리한다. 기존 UI 문서·예산 설명의 현행화를 함께 준비한다. | 기존 실패와 이후 변경의 실패를 구분할 수 있다. 대표 경로, 브라우저 조건, 실행 명령, 적용할 문서 위치가 기록된다. 커밋 아카이브에서의 정상 검사를 다시 비교할 수 있다. |
| **P1 · 읽기 시안과 본문 계약** | P0 표본으로 실제 폰트의 A/B와 제목·정렬을 확인한다. 저자 시안 선택 후 블로그의 스타일 및 필요한 언어 속성에서 최소 diff를 적용한다. | 샘플 3개 언어의 헤더·첫 절·본문·목차를 확인한다. 페이지 가로 overflow와 경로/메타 회귀가 없고 리뷰 포맷을 보존한다. 일본어 태그 변경 시 CSS·언어 제안·`hreflang`을 대조한다. UI 문서에 선택 이유가 반영된다. |
| **P2 · 그림 1건과 편집 기준 적용** | P1 폭의 영향을 받는 Chat System ERD에서 기본 슬롯·넓은 슬롯·상세 접근을 비교한다. 이미 공개된 글의 그림 배치·캡션 변경은 저자 검토 후 적용한다. 편집 지침은 Astra·WhitePaper·개발일지·에세이의 기존 강점을 예로 삼는다. | 모바일에서 관계를 확인하고 데스크톱에서도 원본 의도를 보존한다. 이미지 예약 공간을 관측하고 캡션·alt·출처 역할을 확인한다. `blog:validate`, 빌드, 링크, 예산의 신규 실패가 없다. 작성·참조 문서가 기능과 일치한다. |
| **P3 · 반복 검증을 기존 검사에 정착** | P1/P2에서 실제 재현된 결함만 대상으로 한다. `astro check` 기존 오류 해소 여부는 별도로 결정한다. | 기존 테스트 또는 작은 새 검사가 해당 회귀에서 실패하는 것을 한 번 확인한다. 같은 대표 과제를 짧은 요청으로 다른 도구 환경에서 실행해 관련 규칙·경로·검사를 찾고, 실행 증거와 미확인 사항을 남기는지 관찰한다. |
| **P4 · 필요할 때 도구 재검토** | 반복 재현·검증의 불편이 P3 이후에도 남고, §10의 도입 조건을 충족할 때 착수한다. | 실패 사례, 대안, 설치와 운영 비용, 개인정보 영향, 철회 경로를 한 건으로 제시한다. 가장 작은 도구로 확인을 마친다. |

스코프가 작은 변경은 P1/P2에서 독립적으로 검토·되돌릴 수 있게 한다. 개선 신호는 반복 설명이 필요했던 질문, 재발 결함을 잡은 검사, 이미지는 보이지만 정보를 찾지 못한 사례의 해결 여부다. 문서·Skill·자동화의 개수를 세어 품질을 판단하지 않는다.

## 10. Trade-offs & Open Decisions

| 사용자 결정 | 권고와 비용 | 에이전트가 결정할 수 있는 일 |
| --- | --- | --- |
| 본문 우선 목표와 시안 | 현행 정체성을 기준으로 제목 위계부터 정리하고, 실제 폰트 확보 뒤 언어별 폭 시안을 선택한다. 폭을 줄이면 시선 이동이 줄 가능성이 있고 페이지 길이가 늘어난다. 정렬을 바꾸면 사이드바가 있는 글에서도 시작점이 달라진다. | 대표 글·CSS 후보·브라우저 샘플링과 명백한 버그의 범위를 정하고 근거를 제시한다. |
| 첫 편집 대상과 수정 범위 | ERD 표현, Astra 제목 처리, 글 유형별 편집 메모를 소규모로 검토한다. 제목과 그림 역할의 변경은 저자의 선택을 먼저 받는다. 과거 수치나 글의 주장은 당시 맥락을 남긴다. | 비공개 초안을 공개 후보에서 제외하고, 주장·출처·예시의 개선점을 줄 단위로 작성한다. |
| 미디어·수식 투자 | 현재 경로에서 치수·상세 보기부터 해결한다. KaTeX 스타일 의존의 우선순위는 실제 글 빈도와 저자의 오프라인 읽기 필요로 정한다. 로컬 제공을 검토할 경우 자산·라이선스·CSP·버전 동기화 비용을 함께 본다. R2/에디터는 이미지 게시 비용과 저장소 성장의 근거를 따로 검토한 후 결정한다. | 동일 리소스의 변형·용량·디코딩·공간 예약 효과를 측정하고 기존 매핑과 비교한다. |
| 검증을 차단 조건으로 올릴 시점 | 타입 오류 14개의 별도 정리와 브라우저 회귀의 반복성을 확인한 뒤, 실제 회귀를 검출하는 결정적 검사부터 CI에 올린다. | 기존 검사 결과 비교, 로컬 수동 체크와 재현 가능한 assertion, 문서 드리프트 수정안을 작성한다. |

| 추가 도구 후보 | 도입이 정당해지는 상황과 효과 | 비용·데이터 노출·간단한 대안 |
| --- | --- | --- |
| Playwright/axe 또는 화면 비교 | 동일한 overflow·포커스·스냅샷 회귀가 로컬 수동 확인에서도 반복되고 기계적으로 재현 가능할 때. 작은 브라우저 테스트가 고정된 계약을 검증한다. | 브라우저 설치·CI 시간, 폰트와 이미지 기준 갱신, 실패 분석, 스크린샷 저장·공개 여부 관리가 필요하다. 현재는 기존 브라우저와 수동 표본으로 시작한다. axe 결과는 사람의 키보드·보조기기 확인과 함께 읽는다. |
| Chrome DevTools MCP | 직접 조작이나 프로파일 수집을 반복하는데 기존 스크립트로 원인까지 확인하기 어려울 때. | 노출하는 브라우저 기능과 세션 권한이 늘고 호출 결과가 컨텍스트를 차지한다. 채택 시 로컬 격리 프로필과 네트워크 범위를 확인한다. 수동 DevTools와 현재 로컬 브라우저가 먼저다. |
| Skill·Hook·외부 린터 | 같은 작업이 동일한 순서로 되풀이되거나, 기존 명령으로 잡히지 않는 명확한 규칙 공백이 반복될 때. | Skill 설명·본문의 토큰, 규칙 중복과 오탐 수정을 유지해야 한다. Hook은 실행범위와 자동 차단을 넓힌다. 링크 한 줄 또는 기존 스크립트의 선택적 검사로 먼저 해결한다. |
| 별도 평가 Agent/Framework | 하나의 검토 과정에서 실제로 놓치는 고비용 결함이 반복되고 직접 검토보다 추가 평가의 발견률이 나을 때. | 추가 세션·브라우저·토큰 비용과 판단 충돌을 관리해야 하며 비공개 입력의 전달 경계도 넓어진다. 구현 뒤 별도 시점에서 검토하고 저자가 판단하는 기본 흐름을 유지한다. |

## 11. References

외부 자료 열람 기준일은 2026-12-05다. 본문 링크는 각각 사용한 주장 근처에 둔다. 아래는 읽은 자료의 위치와 적용 범위다.

- **Agent와 하네스.** OpenAI의 제품 엔지니어링 사례(2026-02-11), Codex 제품·설정 문서, Astra 모델별 경험, Anthropic의 장기 작업(2025-11-26)과 브라우저 기반 평가 실험(2026-03-24). [Harness Engineering](https://openai.com/index/harness-engineering/) · [Using Goals](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex) · [Codex Best Practices](https://learn.chatgpt.com/guides/best-practices) · [Astra](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra) · [Effective Harnesses](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) · [Harness Design](https://www.anthropic.com/research/harness-design-long-running-apps) · [Claude Code Memory](https://code.claude.com/docs/en/memory)
- **웹 표준 및 렌더링.** WCAG 2.2 Recommendation과 WAI의 설명, 언어 레지스트리 및 한글 조판 초안, Chrome 가이드와 구현 저장소. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Visual Presentation](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation) · [Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) · [Text Spacing](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html) · [KLReq](https://www.w3.org/TR/klreq/) · [언어 태그 선택](https://www.w3.org/International/questions/qa-choosing-language-tags) · [Chrome 가이드](https://developer.chrome.com/docs/modern-web-guidance) · [GitHub 구현](https://github.com/GoogleChrome/modern-web-guidance) · [DevTools](https://developer.chrome.com/docs/devtools/agents)
- **글쓰기·연구.** 기술문서에 적용하는 Google·GitHub 지침, Minto의 방법론, 2001년 화면 읽기 실험과 2009년 시각화 검증 모형. [Google Technical Writing](https://developers.google.com/tech-writing) · [Style Guide](https://developers.google.com/style) · [Paragraph Structure](https://developers.google.com/style/paragraph-structure) · [Images](https://developers.google.com/style/images) · [GitHub Style](https://docs.github.com/en/contributing/style-guide-and-content-model/style-guide) · [Content Design](https://docs.github.com/en/contributing/writing-for-github-docs/content-design-principles) · [Content Linter](https://docs.github.com/en/contributing/collaborating-on-github-docs/using-the-content-linter) · [github/docs 코드](https://github.com/github/docs/tree/main/src/content-linter) · [Minto](https://www.barbaraminto.com/) · [Dyson & Haselgrove](https://www.renevanmaarsseveen.nl/wp-content/uploads/overig3/effectief%20lezen%20van%20scherm.pdf) · [Munzner](https://vis.csail.mit.edu/classes/6.859/readings/pdfs/Munzner-ANestedModelForVisualizationDesignAndValidation.pdf)
- **검증과 성능.** Playwright 방법론과 Google의 실험실·필드 최적화 지침. [Playwright 화면 비교](https://playwright.dev/docs/test-snapshots) · [Playwright 접근성](https://playwright.dev/docs/accessibility-testing) · [CLS](https://web.dev/articles/optimize-cls) · [LCP](https://web.dev/articles/optimize-lcp)
