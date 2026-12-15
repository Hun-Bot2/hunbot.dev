# 블로그 엔지니어링 개선 제안서

2026-12-05 · 검토용 · 블로그 작성, 읽기 및 게시 경로

후속 작업은 [블로그 변경과 인수인계](../ops/change-workflow.md)를 따른다. CI·배포·유입·인기 글 보고는 [정기 보고 에이전트 설계](2026-12-05-blog-reporting-agent.md)에 있다.

## 1. Executive Summary

이번 개편은 **넓고 읽기 쉬운 단일 열과 문서 전체 세로 스크롤**을 블로그 글의 기본으로 삼는다. 기술 글, 에세이, 논문 리뷰, 학습 자료가 같은 읽기 흐름을 사용한다. 외부 슬라이드나 별도로 작성한 HTML 프레젠테이션의 페이지 탐색과 확대는 전용 뷰어가 맡는다. 기존 MDX 작성·공개 흐름, Astro 정적 렌더링, Vercel과 언어별 URL을 활용한다.

- **브라우저에서 확인한 문제.** Astra는 제목이 두 번 나타나고 320px에서는 두 제목과 본문 절 제목의 활자 크기가 같다. 영어 Chat System의 2058px ERD는 375px 화면에서 343px로 줄어 필드명을 읽기 어렵다. 일본어 게시글의 실제 문서 언어는 `jp`로 출력된다.
- **저장소에서 확인한 문제.** UI 문서가 설명하는 본문 배치와 현재 CSS가 다르다. 편집 절차는 미리보기와 공개 요건을 잘 안내하지만, 글의 주장·근거·그림을 어떻게 점검할지에 대한 공통 기준이 짧게라도 필요하다. 타입 검사와 브라우저 확인 범위도 CI의 검증 이름에서 드러나지 않는다.
- **검토 순서.** 대표 글에서 제목 위계와 실제 행 길이를 확인하고, 넓은 그림의 상세 접근과 출처를 점검한다. 반복되는 객관적 결함부터 기존 검증을 보강한다. [본문 읽기와 프레젠테이션](#본문-읽기와-프레젠테이션)
- **프레젠테이션 저작.** 정밀한 슬라이드는 전문 도구에서 제작하고, 블로그에서는 가져온 슬라이드와 MDX 설명·수식·인터랙션을 같은 읽기 흐름에 연결한다. 기존 데크를 활용해 이 흐름을 먼저 검증하고, 전용 편집기는 동일 과업에서 제작 품질과 편의성이 입증되거나 웹 저작에서 별도 가치가 입증될 때 재검토한다. [Presentation Authoring](#presentation-authoring--build-vs-adopt)

## 2. Current State Audit

### 저장소와 실행 경계

기준 커밋은 `189b8d2`이고 작업 브랜치는 `feat/study-engine-phase0`다. 조사 시 작업 트리에 기존 수정·삭제·미추적 파일이 있었다. 현행 상태는 관련 파일의 작업 트리 복사본으로 확인했고, 실패 귀속을 위해 커밋 아카이브도 별도로 빌드했다. 복사본에서 ignore 대상, 환경변수 파일, 원본 Git 메타데이터를 제외하고 설치된 의존성을 재사용했다.

| 영역 | 확인한 동작과 판단 |
| --- | --- |
| 지침과 문서 | 커밋의 장문 `CLAUDE.md`는 작업 트리에서 이미 `@AGENTS.md`와 문서 링크로 축소되어 있다. `docs/README.md`가 절차·참조·결정·계획의 위치를 정의하고, 코드 맵이 탐색을 돕는다. 글쓰기 시작점에는 `.vscode/hunbot.code-snippets`가 있다. 블로그용 별도 에이전트 Rules나 상시 실행 편집 프롬프트는 조사한 설정에서 찾지 못했다. `.agents/skills/`의 Modern Web Guidance와 Chrome Extensions, `.claude/skills/`의 대응 심볼릭 링크 및 `skills-lock.json`은 조사 시 작업 트리에 있었다. 공유 배포 상태나 호스트별 로딩은 미확인이다. |
| 작성과 공개 | `post:new`와 VS Code 스니펫으로 작성한다. 개발 서버의 `/__drafts/`는 완전히 메타데이터가 없는 글도 메모리 기본값으로 미리 본다. 게시에는 Zod 스키마와 `getAllPosts()`의 draft·placeholder 필터가 적용된다. 현재 빌드의 두 HTML 출력 경로에 `/__drafts/` 디렉터리가 없었다. |
| MDX와 본문 | Astro에서 CJK 강조 파싱, 수식, 로컬 링크와 외부 링크 처리를 적용한다. MDX의 기본 태그 주입은 `remark-editorial-components.mjs`에 있고 이미 선언한 바인딩을 존중한다. 블로그는 `BlogPost.astro`의 편집 레이아웃을 사용한다. `prose.css`는 학술 리뷰 등과 공유되므로 블로그 변화의 영향 범위를 확인해야 한다. |
| 디자인 | `tokens.css`는 종이색·잉크·강조색과 언어별 글꼴을 관리한다. `prose.css`는 공통 요소를, `editorial.css`는 블로그의 본문과 사이드바를 관리한다. 목차, 시리즈, 출처와 이어 읽기의 역할이 이미 있다. Astra 표지 모티프는 목록과 관련 글에 쓰인다. |
| 읽기 경로 | `BlogPost`와 `AcademicReviewPost`의 본문은 정적 `.prose` 슬롯이다. 학술 리뷰 경로는 Astro `render()`의 제목 목록을 레이아웃으로 넘기지만 현재 공통 목차는 DOM을 다시 읽고 `window.scrollTo()`를 호출한다. 읽기 진행률도 `window.scrollY` 기준이다. 해설에는 주장과 출처를 함께 보여주는 전용 Split Reader가 있고, 학습 경로는 공개 글을 잇는 정적 안내다. |
| 프레젠테이션 | `PresentationEmbed`는 로컬 HTML iframe, 슬라이드 이미지 뷰어, 파일 폴백을 지원한다. iframe은 `sandbox="allow-scripts"`, 이미지는 자체 이전·다음 조작을 쓴다. 기존 데크와 글 본문은 각각 렌더링된다. 이미지 데크는 그림 영역만 전체 화면 대상으로 잡고 탐색 버튼은 그 밖에 둔다. 좁은 세로 화면에서는 그 뷰어를 숨긴다. |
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
| **Keep** | Astro·MDX·Vercel·Git 작성, 기존 draft/placeholder 차단, URL과 SEO, Pagefind, 기본 MDX 컴포넌트, CJK 처리, 시리즈와 썸네일, 기존 데크 등록부·임베드·폴백, 자산 예산과 기존 검증을 유지한다. |
| **Improve** | 제목과 본문의 위계, 일본어 문서 언어, 언어별 행 길이, 작은·넓은 시각 자료의 선택과 상세 확인, 이미지 공간 예약을 보강한다. 일본어 언어 속성 변경은 CSS와 브라우저 스크립트의 소비자까지 확인한다. |
| **Consolidate** | UI 지침의 폭·활자, 작성 가이드의 편집 절차, 컴포넌트의 Props, 운영 문서의 예산을 각각 기존 소유 위치에 둔다. 코드 맵과 기능 문서는 소유 파일에 연결한다. |
| **Remove** | R2 원격 미디어 저장은 로드맵에서 제외한다(2026-12-11, 저자 결정). 활성 UI 지침의 980px 공통 정렬과 `--prose-measure` 설명, 성능 문서의 ‘민감 확장자에서만 실패’ 설명을 현재 계약에 맞게 교체한다. ‘초안 공개’ 등 해결된 과거 지적은 계획의 당시 기록으로 남기고 활성 체크리스트에서 뺀다. 미디어 ADR의 API 두 개 설명은 시점 표시나 현행 링크로 바로잡는다. |
| **Introduce** | 외부 데크 한 개의 가져오기 파일럿, 넓은 시각 자료의 표현 기준, 대표 글의 브라우저 확인 절차와 글 유형별 리뷰 방법을 검토한다. 먼저 기존 문서와 검증기를 확장한다. |
| **Defer** | 미디어 Manifest·일반 글 WYSIWYG ADR 실행, 자체 프레젠테이션 편집기, 범용 린터/자동 교정, 상시 화면 diff, 신규 Skill·MCP·Hook·Subagent·Agent Framework, 전체 기존 글 개편을 보류한다. |

글의 본문과 목차·진행률은 브라우저 문서에서 이어진다. 페이지 이동이 필요한 발표는 별도 데크 또는 임베드 안에서 탐색하며 글은 그 자료의 설명과 출처를 제공할 수 있다.

## 5. Target Architecture

| 책임 | 정본 | 다음 실행에서 활용하는 방식 |
| --- | --- | --- |
| 범위·권한·진입점 | `AGENTS.md`, 현재의 `CLAUDE.md` import, [문서 인덱스](../README.md) | 작업에 관련된 문서만 찾는다. `CLAUDE.md`에는 Claude 전용 차이가 생긴 경우만 기록한다. |
| 디자인과 콘텐츠 표현 | [UI 규칙](../ops/ui-conventions.md), `tokens.css`, `prose.css`, `editorial.css` | 토큰과 본문 규칙을 읽고 CSS·DOM·화면을 함께 확인한다. 정해진 사용자 정책과 구현값은 각각 한 곳에서 관리한다. |
| 글쓰기와 공개 판단 | [작성 가이드](../content/writing/README.md), [공개 검토](../content/workflow.md) | 가이드에는 초안·리뷰 절차와 글 유형 선택을, 공개 문서에는 권리·번역·공개 승인과 데이터 경계를 둔다. |
| 콘텐츠와 미디어 구현 | [컴포넌트 참조](../content/writing/components.md), [공개 이미지 가이드](../content/public-images.md), 스키마·컴포넌트 코드 | 글은 기존 MDX 태그와 공개 경로를 사용한다. Props와 예외는 참조에, 크기·가공·권리 주의는 이미지 문서에 둔다. |
| 프레젠테이션 저작과 게시 | 외부 편집 원본, Git의 [`DeckMeta` 등록부](../../src/data/decks.ts)와 MDX | 편집 원본에서 다시 내보낸다. 등록부에 검토한 리비전과 슬라이드 연결을 두고, MDX에서 의미 단위·설명·인터랙션을 관리한다. |
| 검증과 의사결정 | `package.json`, `.github/workflows/ci.yml`, 검증기, [운영 문서](../ops/), [결정 기록](../decisions/) | CI 명령은 코드에서 읽고 사람이 볼 표본과 관찰 방법은 관련 운영 절에 기록한다. 지속적인 정책 변경의 이유만 결정 기록에 남긴다. |

**작업 흐름**

목적과 대상 → 해당 지침·코드·표본 확인 → 수정 전 재현과 완료 조건 기록 → 좁은 구현 → 빌드·실제 렌더 확인 → 저자 검토 → 공개 결정. 반복 실패의 재현 방법은 소유 문서나 테스트에 반영한다. 제안서는 이 전환의 기록으로 `docs/plans/`에 둔다.

### 본문 읽기와 프레젠테이션

| 대상 | 표시와 탐색 계약 |
| --- | --- |
| 게시글·논문 리뷰·학습 글 | 기존 MDX를 제목과 앵커 순서대로 한 번 렌더링한다. 글의 스크롤은 브라우저 문서가 소유한다. 제목·목차·진행률은 문서 흐름을 따른다. 그림과 캡션도 같은 흐름에 두고, 좁을 때 필요한 표·코드·도식의 가로 탐색은 해당 자료에 한정한다. [블로그 레이아웃](../../src/layouts/BlogPost.astro) · [본문 스타일](../../src/styles/editorial.css) |
| 외부 데크·HTML 프레젠테이션 | 기존 데크 라우트와 `PresentationEmbed`를 시작점으로 삼는다. 슬라이드 ID와 링크를 기준으로 페이지를 탐색한다. 뷰어의 실제 공간에 맞게 배치하고, 좁은 폭에서는 세로 목록이나 파일 링크를 제공할 수 있다. 원고·캡션·출처는 그대로 읽을 수 있다. [데크 임베드](../features/presentation-embed.md) |
| 그림·프레젠테이션 확대 | 실제 세부를 확인해야 할 때 해당 자료의 명시적 컨트롤로 상세 보기나 전체 화면을 연다. 정적 대안, 종료 링크 또는 버튼을 제공하고 종료 후 원래 자료와 초점을 복원한다. 페이지 탐색은 전용 뷰어 안에서 처리한다. [Fullscreen API](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API) · [Modal Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) |

프레젠테이션에서 세로·가로·몰입 표시를 도입한다면 한 데크의 원본 순서와 슬라이드 ID를 공유하고, 스크롤 스냅은 뷰어 안에서만 검토한다. 형식 선택은 자료의 목적과 크기로 결정한다. 차트·코드와 수식은 기존 정적 표현과 복사·검색이 가능한 HTML을 우선한다. SVG·D3·Three.js는 독자 과업에 필요한 그래프나 위젯에 한정하고 정적 대안을 둔다. [Scroll Snap](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll_snap) · [Distill](https://distill.pub/2020/communicating-with-interactive-articles/)

## 6. Design & Editorial System

### 본문과 페이지

- **제목과 스캔 순서.** 기존 frontmatter 제목을 페이지의 기본 H1으로 취급하는 방향을 제안한다. 새 글에서는 본문이 첫 절부터 시작할 수 있게 가이드한다. 기존 본문 H1은 문구와 의미를 저자와 확인한 뒤 해당 글 단위로 다룬다. 제목·부제·절·목차를 320px와 데스크톱에서 비교하고 앵커와 검색 노출을 확인한다.
- **활자 선택.** 현행 serif 제목, sans 본문, mono 메타와 종이·잉크 토큰을 사용한다. 본문은 넓은 화면에서 한 열에 더 많은 공간을 사용한다. 언어별 실제 글꼴의 줄바꿈을 비교하며, 좁은 화면에서는 컨테이너 폭에 맞춰 자연스럽게 줄바꿈한다. B안의 제목 위계와 작성자가 정한 제목 문구·앵커는 유지한다.
- **정렬과 보조 정보.** 공통 페이지 프레임, 읽기 폭, 넓은 블록 폭을 별도 역할로 표현한다. 현재 그리드는 사이드바 유무에 따라 문단의 시작 위치를 바꾼다. 헤더·본문의 왼쪽 정렬을 맞출지 여부는 같은 텍스트의 정렬 시안을 검토해 결정한다. 목차·보조 탐색·코드·인용·캡션은 역할에 맞게 시각 계층을 적용한다. 캡션은 그림과 가까이 두고 긴 설명은 읽을 수 있는 문장으로 유지한다.
- **언어와 읽기 설정.** URL·콘텐츠 ID의 `jp`는 유지하면서 블로그 문서 언어에 유효한 `ja`를 적용하는 안을 추천한다. `:lang(jp)`, JS의 문서 언어 참조, 대체 텍스트·폰트·번역 링크를 함께 검증하고, 다른 레이아웃은 영향 확인 후 범위를 정한다. 한국어의 `keep-all`은 혼합어·긴 토큰에서 단절과 여백을 함께 확인한다. `text-wrap: balance`는 짧은 제목 후보에만 실험한다.
- **자료 상세 보기.** Figure와 독립 프레젠테이션은 필요한 경우 캡션·출처와 함께 확대한다. 확대·닫기 버튼과 페이지 상태는 해당 뷰어에 둔다. [WCAG Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)

### 시각 자료와 콘텐츠 처리

| 독자가 할 일 | 표현과 구현 방향 | 수용 확인 |
| --- | --- | --- |
| UI의 상태나 변경점 찾기 | 일반 이미지는 본문 열에 둔다. 관련 영역만 자르고 단계를 문장이나 캡션으로 적는다. 단순 개념도는 내용이 필요한 크기만 사용하고, 내용형 SVG는 이름과 텍스트 설명을 제공한다. | 모바일에서 표시하려는 버튼이나 상태를 찾고, 이미지 없이도 변경 이유를 설명할 수 있다. |
| 복잡한 시스템 관계 읽기 | 기존 `WideFigure`를 넓은 그림의 기본 후보로 삼는다. 모바일에는 짧은 핵심 설명과 허용된 원본·상세 링크, 필요한 경우 분할 뷰 또는 키보드로 조작 가능한 국소 스크롤을 사용한다. | Chat System에서 `chat_rooms`와 `chat_room_members`의 관계를 찾아 설명한다. 확대/원본 접근과 본문 흐름을 모두 확인한다. |
| 연구 Figure나 수치 비교 | 본문에서 무엇을 비교할지 알려주고, 단위·모집단·조건·오차/누락을 해당되는 만큼 캡션이나 인접 본문에 보존한다. 원문 Figure 번호, 출처, 재사용 권리를 확인한다. 권리가 불분명하면 원문에 연결하거나 허용된 데이터로 도식을 작성한다. | 그림만으로 지지되는 주장과 저자의 해석을 확인할 수 있다. 색 이외의 표지와 텍스트 대안이 있고, 상세 수치가 필요한 글은 표·원자료로 연결한다. |
| 정확한 코드·수식·표 값 확인 | 복사 가능한 Shiki 코드, KaTeX 수식, 의미 있는 헤더가 있는 HTML 표를 우선한다. 긴 블록은 자체 폭과 스크롤을 관리하고 키보드 조작을 확인한다. 수식의 주요 변수와 관계는 본문에서 설명한다. | 코드 복사, 표 헤더와 값 대응, 키보드 초점·스크롤·빠져나오기, 수식 로드 실패 대조로 확인한다. |
| 입력을 바꿔 결과 비교 | 상호작용이 과제에 필요할 때 기존 정적 우선 패턴을 쓴다. 입력의 의미·기본 상태·텍스트 결과를 제공하고, 필요한 스크립트를 해당 경로에 한정한다. | 키보드·터치·모션 감소 상태에서 결과를 읽는다. 스크립트가 없을 때도 요점과 출처에 도달할 수 있다. |

이미지 경로 정책은 유지한다. 첫 구현은 `WideFigure` 또는 한 개의 기존 이미지 경로에서 명시적 치수 쌍과 공간 예약을 검증한다. 실제 LCP 후보는 지연 로딩 없이 요청 우선순위를 확인하고, 하단 그림은 지연 로딩과 실제 표시 폭에 맞춘 변형을 고려한다. 반복 작성 부담이 확인되면 기존 로컬 이미지 매핑이나 기존 파서에서 로컬 파일의 치수를 빌드 시 파생하는 안을 비교한다. 이 경우 대상은 `public/` 경계 안의 경로로 한정하고 네트워크 조회·기존 URL 변경 없이 처리한다. 블로그 미디어는 Git에서 계속 관리한다. R2는 로드맵에서 제외했다. 그 이전 검토 근거와 일반 글 편집기 검토는 `docs/decisions/authoring-editor-and-media.md`에 있다. [현행 이미지 가이드](../content/public-images.md)

### 저자의 편집 흐름

| 글의 목적 | 구조 선택과 편집 질문 |
| --- | --- |
| 기술 분석 | 질문과 현재 답을 앞에 두고, 근거·선택지·사례·한계로 내려간다. 머리말과 첫 문장만 읽어도 논리의 진행을 알 수 있는가? |
| 논문 리뷰 | 연구 질문 → 접근·비교 조건 → 결과 → 저자의 해석·한계를 한 가지 기본 흐름으로 사용한다. 원문이 직접 보인 것과 본문이 추론한 것을 문장 단위로 찾을 수 있는가? |
| 개발 기록 | 증상과 영향 → 재현·선택 → 결과 → 남은 문제를 기본으로 한다. 시행착오의 순서가 결정을 이해시키는 경우 시간순을 유지한다. 측정은 기준 버전, 입력, 전후 조건을 함께 남긴다. |
| 개인 에세이 | 장면, 질문, 시간의 전개를 허용한다. 문단이 같은 질문을 반복하거나 독자가 맥락을 잃는 곳만 지적한다. 미해결 결론을 저자의 판단으로 보존한다. |

AI 검토는 먼저 절마다 핵심 주장과 근거를 짚고, 문단이 하나의 생각을 전개하는지와 절 제목을 훑었을 때 구조가 드러나는지 확인한다. 용어는 첫 등장과 한·영 대응 표현, 식별자를 대조한다. 그다음 기술적 오류·근거 부족·중복·그림이 필요한 위치를 파일과 근거를 붙여 제안한다. 표현 수정은 의도가 분명한 작은 범위에서 검토하고, 의미·목소리·제목·증거 채택·번역·공개 여부는 저자가 판단한다. 문장 수·글자 수·그림 비율은 검토 단서로만 사용한다. [작성 가이드](../content/writing/README.md) · [Google Technical Writing](https://developers.google.com/tech-writing) · [GitHub Content Design](https://docs.github.com/en/contributing/writing-for-github-docs/content-design-principles)

### Presentation Authoring — Build vs. Adopt

#### 기존 데크에서 확인한 점

`DeckMeta`가 데크 ID, 언어, 파일 위치, 슬라이드 순서와 원본 링크 표시 조건을 관리한다. `PresentationEmbed`는 HTML·이미지·PDF 폴백을 이미 고른다. 검증기는 등록 항목과 로컬 파일 계약을 확인한다. 현재 로컬 작성 진입점은 개발 서버의 초안 미리보기다. 아래의 Blog Studio는 이 진입점과 로컬 가져오기 명령을 잇는 제안이다. [데크 등록부](../../src/data/decks.ts) · [데크 검증기](../../src/lib/decks/validateDeckMeta.ts) · [임베드](../../src/components/decks/PresentationEmbed.astro) · [작성 가이드](../content/writing/README.md)

| 표본 | 확인한 내용 | 설계에 반영할 점 |
| --- | --- | --- |
| Paper Project · 학술 프로젝트 발표 | 등록부는 PDF 링크만 보유한다. 실제 파일은 30쪽, 2,153,894 B이며 PDF 구조 태그가 없다. 1·4쪽에서 텍스트를 추출했다. 4쪽은 세 열이 나란히 놓이고, 폭 343px로 줄이면 작은 본문과 출처를 읽기 어렵다. [표본 PDF](../../public/decks/paper-project/paper-project.pdf) | 기존 PDF로 페이지·썸네일 추출과 판독성 보완을 시험한다. 세 열의 요지를 HTML로 설명하고, 함께 배치된 원본과 개별 Figure를 상세 보기로 연결한다. |
| Akiya AI · 한국어 발표 | 52쪽 PDF에 구조 태그가 있고 1·4쪽에서 텍스트를 추출했다. 4쪽 PDF 렌더와 기존 JPG에서 세 열의 지표·주석 배치가 같은 순서로 보였다. 52개 JPG의 합계는 2,908,998 B, PDF는 715,080 B다. [표본 PDF](../../public/decks/akiya-ai-paperwork-local-jobs/ko/akiya-ai-paperwork-local-jobs-ko.pdf) | 구조 태그 유무와 실제 읽기 순서·대안 설명을 따로 확인한다. 파일 합계는 초기 전송량과 별개이므로 현재 페이지와 필요한 썸네일 요청만 측정한다. |
| Sample Slide Deck | 기존 SVG 3장을 480×270으로 렌더링했다. | 기존 SVG 등록 경로의 호환 표본으로 쓴다. 실제 내보내기에서 흔한 글꼴 대체·외부 참조·필터는 별도 표본이 필요하다. |

Node 24.22.3의 `npm run deck:validate`는 데크 10개와 안전하지 않은 URL 테스트를 통과했다. PDF 페이지·태그는 `pdfinfo`로, 글자는 `pdftotext`로, 4쪽 화면은 `pdftoppm -f 4 -l 4 -scale-to-x <폭> -scale-to-y -1`로 1280px와 343px에서 확인했다. SVG는 `rsvg-convert`를 사용했다. 이 관찰 범위는 기존 파일의 출력이다. 저자의 실제 제작 도구·시간, Figma에서 같은 슬라이드를 내보냈을 때의 차이, PDF.js로 블로그에 통합한 결과는 비교 실험이 필요하다.

#### 세 접근법 비교

아래는 제품 문서에 있는 기능과 이 저장소에 적용할 때의 비용을 대조한 것이다. 저작 속도와 결과 품질의 우열은 §8의 동일 작업으로 확인한다.

| 기준 | A · 외부 전문 저작 | B · 블록 편집 | C · 캔버스·SVG 편집 |
| --- | --- | --- | --- |
| 원본 재현·배치 정확도 | 외부 도구에서 만든 좌표·레이어와 출력물을 보존한다. Figma Slides Design Mode에는 레이어와 수치 배치 기능이 있다. 내보낸 글꼴·색·효과는 대조가 필요하다. | 문서 순서와 제한된 열·슬롯에 적합하다. 자유 배치, 객체 겹침, 동일 좌표 재현에는 별도 모델이 필요하다. | tldraw 같은 SDK로 객체 위치·크기·회전과 겹침을 제어할 수 있다. 정밀 단위, 렌더 차이와 내보내기 재현은 제품에서 책임진다. |
| 타이포그래피·정렬·가이드·벡터 | Design Mode의 Auto Layout·가이드·정렬·벡터 편집을 활용한다. 편집 권한과 Full seat 조건이 있다. | 기존 CSS·언어별 글꼴·디자인 토큰을 재사용한다. 블록 이동과 템플릿 슬롯이 주 도구이며, 정렬 가이드와 도형 편집은 범위를 늘린다. | tldraw의 간격·경계·핸들 Snap을 활용할 수 있다. 글자 조판, 한글 IME, 정밀 패스 편집·가이드·레이어 UI의 적합성은 별도로 확인한다. |
| 컴포넌트·템플릿 | Figma 컴포넌트와 템플릿을 외부 원본에서 관리한다. 블로그는 버전별 출력물을 받는다. | Git의 Astro/MDX 컴포넌트와 절 템플릿을 사용한다. 편집기와 렌더러가 속성·지원 블록을 공유해야 한다. | 마스터 슬라이드, 연결된 인스턴스, 스타일과 템플릿의 변경 전파·버전 호환에 구현 비용이 든다. |
| 수식·코드·과학 콘텐츠 | LaTeX·그래프·다이어그램을 출력물에 넣을 수 있다. 데이터 조작, 코드 복사, 수식 읽기는 연결된 MDX에서 제공한다. | 텍스트·코드·수식·데이터를 의미 있는 단위로 관리할 수 있다. Tiptap KaTeX 확장과 기존 MDX 수식·코드 렌더러의 왕복을 시험한다. 그래프·위젯에는 전용 블록과 속성 편집이 필요하다. | 도형과 그래프 좌표 조작에 유리하다. 수식·코드와 데이터의 구조는 객체에 별도로 보존해야 게시할 때 의미를 유지할 수 있다. |
| 저작·조작·게시 비용 | 정밀 작업은 기존 편집 조작을 사용한다. 내보내기, 로컬 가져오기, 설명·출처 검토와 재가져오기 단계가 생긴다. | 의미 단위 글을 브라우저에서 고치고 미리 볼 수 있다. 입력, MDX 저장, 실행 취소, JSX 왕복, 게시 실패 복구가 실제 시간을 좌우한다. | 선택·Snap은 SDK로 시작할 수 있다. 글자와 객체 편집 전환, 여러 객체 수정, 되돌리기, 템플릿·내보내기 품질이 제작 비용을 좌우한다. |
| 접근성·반응형 게시 | 고정 구도의 PDF·SVG·이미지를 원본 보기로 제공한다. 좁은 화면의 본문·대안 설명·출처는 HTML에 둔다. | 의미 있는 HTML을 같은 DOM에서 세로·가로로 배치하기 쉽다. 소스 순서, 키보드 조작, 복합 Figure의 대안은 검증한다. | 좌표 중심 게시물에는 읽기 순서, 키보드 탐색, 텍스트 대안과 좁은 폭의 레이아웃을 설계해야 한다. |
| 개발·유지비·라이선스 | 로컬 가져오기·검토·렌더링이 초기 작업이다. Figma를 고르면 사용 좌석·계정의 실제 비용과 외부 원본 반출 권한을 확인한다. | Tiptap은 MIT 코어와 유료 플랫폼, BlockNote는 MPL 2.0 코어와 GPL-3.0 또는 상용 계약의 XL 패키지로 나뉜다. MDX 변환, 블록 확장, 편집 의존성 갱신이 지속 비용이다. | 객체 모델·직렬화·접근성·내보내기·업데이트의 유지 범위가 가장 넓을 것으로 본다. tldraw 프로덕션에는 키가 필요하고 비상업 Hobby는 심사와 워터마크 조건, 상용은 연간 계약이 있다. 로컬 전용 시안은 개발 모드로 비교할 수 있다. |

Tiptap은 헤드리스 편집기라 조작 UI를 만들고, BlockNote는 기본 블록 UI로 시작할 수 있다. Tiptap Markdown은 문서상 베타이며 BlockNote는 Markdown 변환의 정보 손실을 명시한다. B를 시험할 때는 Git MDX가 원본이다. 편집기 내부 JSON은 작업 중에만 쓰고, frontmatter·CJK·수식·코드·JSX와 미지원 블록을 열기→수정→저장에서 보존하는지 확인한다. Slidev의 Markdown·KaTeX·코드 중심 저작은 비교 기준으로 유용하다. Slidev 파일을 별도로 작성하면 Astro 원고와 게시 체계가 두 벌이 되므로 초기 실험은 기존 MDX를 쓴다. [Tiptap](https://tiptap.dev/docs/editor/getting-started/overview) · [Tiptap Markdown](https://tiptap.dev/docs/editor/markdown) · [BlockNote Markdown](https://www.blocknotejs.org/docs/features/export/markdown) · [Slidev 구문](https://sli.dev/guide/syntax)

#### 권장 구조와 가져오기 계약

**하이브리드로 시작한다.** 정밀한 발표 자료는 외부에서 저작하고, 논문 리뷰와 학습 내용은 기존 MDX 한 원본으로 작성한다. 글에서 설명과 연결된 슬라이드나 Figure를 참조하고 수식·코드·인터랙션은 읽는 흐름 안에 둔다. 발표 탐색이 필요한 경우에는 기존 `PresentationEmbed` 또는 독립 데크 경로를 사용한다. 가로·세로·몰입 전환 검토는 전용 프레젠테이션에 한정한다.

1. **로컬 입력과 미리보기.** 외부 도구에서 내보낸 PDF와 순서를 지정한 SVG·이미지를 받는다. Figma Slides의 데크 내보내기는 PDF·PPTX를 지원하며, PNG·JPG·SVG는 Full seat와 편집 권한이 필요한 Design Mode에서 선택한 슬라이드·레이어에 적용할 수 있다. PDF를 다중 슬라이드 입력으로 삼고, SVG·이미지 묶음의 순서·치수는 가져오기 미리보기에서 확인한다. PPTX/Figma 원본과 편집 가능한 객체·레이어가 필요한 수정은 외부 편집 원본에서 이뤄진다. [Figma 내보내기](https://help.figma.com/hc/en-us/articles/24848334599447)
2. **파생 파일과 설명.** PDF.js 후보는 로컬에서 페이지 수·회전·표시 치수·텍스트 후보를 추출하고 썸네일을 생성한다. `numPages`·`getPage`와 페이지의 `getViewport`·`render`·`getTextContent`를 사용한다. 렌더러 출력은 기존 로컬 도구와 실제 글꼴·수식·벡터 표본으로 대조한다. 텍스트 추출 결과는 편집 보조로만 쓰고 저자가 제목·짧은 alt·긴 설명·출처와 공개할 설명 노트를 검토한다. PDF 태그·텍스트 유무만으로 읽기 순서와 수식의 의미를 판정하지 않는다. 외부 참조나 스크립트가 포함된 SVG는 거부하거나 검토된 래스터 파생본을 사용한다. [PDF.js 문서 API](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib-PDFDocumentProxy.html) · [페이지 API](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib-PDFPageProxy.html) · [WAI 복합 이미지 설명](https://www.w3.org/WAI/tutorials/images/complex/)
3. **Git 기록과 다시 가져오기.** 현재 데크 등록부에 필요해진 필드만 추가한다. 기존 `deckId`와 순서가 바뀌어도 유지할 `slideId`, 입수한 파일의 SHA-256 리비전, 페이지 번호 또는 파일 순서, 회전·치수, 썸네일·표시 경로와 MDX 절 참조가 첫 후보이다. 같은 해시는 재실행해도 중복 등록하지 않는다. 갱신은 임시 위치에서 페이지·파일 diff를 미리 보고, 추가·삭제·순서 변경으로 대응이 모호할 때 저자가 매핑을 확인한다. 승인 후 설명을 잃지 않은 상태에서 등록부와 파생 파일을 함께 반영한다. 이전 공개 참조와 복구용 리비전을 유지하고 게시 실패 시 기존 데크를 계속 제공한다.
4. **저장·공개 경계.** 파일럿은 승인된 파생 파일의 `public/decks` 경로를 재사용한다. 가져오기 경로는 로컬 파일을 입력으로 받고, 미게시 원본과 검토 전 파생물을 로컬 미리보기 경계에 둔다. `sourceReviewed`는 원본 다운로드 버튼을 표시하는 UI 조건이다. 공개 전에는 빌드 출력의 실제 파일 목록을 확인한다. 원격 저장(R2)은 로드맵에서 제외했으므로 공개 파생본은 Git의 `public/decks`에 두고, 비공개 원본은 공개 디렉터리·MDX에 넣지 않는다.
5. **읽기 비용.** 기본 페이지에는 크기가 예약된 정적 자산과 HTML을 제공한다. 현재 절 중심으로 로드하고, 목록에는 작은 썸네일을 사용한다. PDF.js는 로컬 가져오기부터 검토한다. 확대에서 벡터 충실도가 실제로 필요한 경우에만 PDF 페이지 렌더러를 해당 보기에서 요청 시 로드하는 대안을 시험한다. 개별 확대, 본문 앵커, 자료 원본 링크와 기존 검색·SEO를 유지한다.

## 7. Harness Design

- **진입점 하나.** 현재 `CLAUDE.md`의 `@AGENTS.md`를 사용한다. Claude Code의 직접 `AGENTS.md` 로딩은 버전·설정에 따라 달라지므로 현재 import가 호환 경로다. 팀 공유 문맥은 저장소 문서에 둔다. 개인 자동 메모리에는 공개 정책이나 검증 기준을 맡기지 않는다. [Codex AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md) · [Claude Code 프로젝트 지침](https://code.claude.com/docs/en/memory)
- **작업 문맥.** 예를 들어 “Chat System의 ERD를 폰에서 읽기 쉽게 해줘”라고 받으면 에이전트는 컴포넌트 참조와 UI 규칙을 열고, 모바일의 읽기 과제를 명시하고, 현재 그림·대체 텍스트·기존 `WideFigure`를 확인한다. 변경 후 모바일과 데스크톱에서 그 관계를 찾을 수 있는지, 소스·URL·이미지 요청이 보존되는지를 확인하고 증거를 남긴다.
- **실행할 수 있는 제약.** 타입·렌더·출력 링크·draft 누출·로컬 이미지 해상도·페이지 overflow처럼 실패 이유를 설명할 수 있는 규칙은 기존 검사 가까이에 둔다. 의미가 있는 alt, 인용의 해석, 독자 과제 달성은 사람에게 보여줄 근거를 수집한다. 결함의 원인이나 명확한 처방이 없으면 경고 수준에서 살핀다.
- **읽기 변경의 인수인계.** 적용한 글·경로와 제목 ID, 본문 폭과 문서 스크롤 검증, 키보드와 링크 확인 결과를 남긴다. 작성 원칙은 기존 글쓰기 가이드, 허용된 태그·레이아웃은 컴포넌트 참조에 둔다. [기존 작성 가이드](../content/writing/README.md)
- **표시 변경의 인수인계.** 글의 경우 본문 폭·문서 스크롤·기존 목차와 링크를 확인한 결과를 남긴다. 전용 뷰어의 경우 자료 ID와 재현 조건, 전체 화면과 폴백, 종료 위치와 초점, 제스처 충돌을 기록한다. [인수인계](../ops/change-workflow.md)
- **피드백.** 작업 요약에서 변경 범위, 재현 환경, 통과·실패·미확인, 저자 판단 지점을 짧게 남긴다. 구현을 마친 뒤 같은 기준으로 독립적인 검토 단계에서 출력과 원문을 다시 살핀다. 반복 문제가 있으면 실패를 재현하는 최소 표본을 만들고 규칙 소유 문서나 검사 하나를 고친다.
- **데크 변경의 인수인계.** 등록 대상과 공개 승인, 입력 리비전, 쓴 변환기와 버전, 순서 변경으로 저자가 확인한 매핑, 검증한 페이지, 기존 앵커·복구 결과를 작업 요약에 남긴다. 도구 선택의 근거로는 실제 저작과 게시에서 관측한 결과를 사용한다. [인수인계](../ops/change-workflow.md)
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

브라우저 커버리지는 §2의 감사와 §5의 기존 읽기 기준선에 한정된다. 이 작업에서 실제 내려받은 폰트의 글리프·줄바꿈, 원격 CSP/성능/댓글·조회수, 200% 확대, 전체 키보드·스크린 리더 조작, Safari/Firefox, `WideFigure`의 공개 글 사례, CLS·LCP 수치는 미확인이다. 생성 파일 가로 폭의 정상 여부와 뷰포트당 한 테마의 표본 검사로 WCAG 적합성을 결론내리지 않는다.

### 본문과 전용 뷰어의 검증

| 대상 | 확인할 동작 |
| --- | --- |
| 본문 | 넓은 뷰포트에서 언어별 실제 줄 길이와 제목 위계를 확인한다. 320 CSS px에서는 문서 가로 넘침과 잘린 텍스트가 없고, 긴 글의 첫 절에서 마지막 절까지 브라우저 세로 스크롤로 이어진다. 기존 제목 ID·앵커·목차·인쇄와 스크립트 없는 본문을 보존한다. [WCAG Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) |
| 전용 프레젠테이션 | 가로 탐색·세로 목록·전체 화면을 도입하는 경우 동일 슬라이드 ID, 키보드와 종료 버튼, 요청 거절 시 폴백, 종료 뒤 위치·초점, 현재 자료와 확대 상태를 유지한다. 표·코드·그래프 조작에서 페이지 탐색이 잘못 시작되지 않아야 한다. 적용한 브라우저와 증거를 기록한다. [Fullscreen API](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API) · [WAI Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) |

### 프레젠테이션 가져오기와 저작 도구의 검증

| 범위 | 수용 조건과 기록할 증거 |
| --- | --- |
| 가져오기·갱신 | Paper Project에서 적은 수의 대표 페이지를 선정하고 30쪽 메타데이터, 선택 페이지·회전·치수·썸네일·출처를 확인한다. PDF에 페이지를 삽입·이동한 공개 가능한 사본으로 같은 해시 재시도, 잘못된 입력, 중단, 순서 변경, 이전 리비전 복구를 재현한다. 페이지 번호가 바뀌어도 `slideId`·앵커·기존 노트가 맞는 내용을 가리킨다. SVG·이미지는 기존 표본으로 경로·순서·검토 전 파일 제외를 확인한다. `deck:validate`와 빌드 후 공개 파일·기존 임베드를 확인한다. |
| 원본 재현과 반응형 읽기 | 같은 폭의 승인된 PDF 렌더와 게시 Figure를 비교해 한국어 줄바꿈, 열·정렬, 소수점·수식, 색과 잘림을 본다. 좁은 폭에서도 독자가 4쪽의 요점과 출처를 글에서 찾은 뒤 전용 뷰어 또는 원본 링크를 열 수 있어야 한다. 코드·수식·그래프와 대안 설명의 DOM·검색·키보드 탐색을 검증한다. 기본 글에 가져오기 의존성이 섞이거나 초기에 전체 데크가 전송되는지 요청 목록과 바이트로 확인한다. |
| 제작 과업 비교 | 저자가 평소 쓰는 도구와 작업 순서를 기준으로 삼는다. 같은 승인 자료로 4쪽의 세 열·정렬·한국어 라벨·출처를 만들고, 별도 기술 절에서 수식·코드와 값이 바뀌는 그래프를 배치한다. 제목과 객체 위치를 고치고 페이지 순서를 바꿔 게시본까지 갱신한다. 같은 글꼴·자산을 사용해 저작/수정/게시 시간, 수동 단계와 오류·복구, 원본과 결과 화면, 재사용과 편집 편의, 라이선스·필요 기능을 기록한다. 저자가 기준 도구와 필수 품질을 정하고, A+MDX와 후보별로 실제 수행한 결과를 남긴다. |

전용 편집기 구현 승인에는 같은 과업에서 기존 도구에 준하는 디자인 품질·수정 편의가 입증되거나, 웹용 수식·코드·데이터 상호작용 저작에 명확한 추가 가치가 입증되어야 한다. B는 MDX 직접 저작 대비 반복 작업과 오류를 줄이고 §6의 왕복 계약을 지킬 때 범위를 정한다. C는 외부 도구와 가져오기 흐름으로 해결되지 않는 반복 정밀 작업이 확인되고, 조판·좌표·도형·게시 결과와 유지비를 저자가 수용할 때 검토한다. 이번 확인은 기존 파일과 검증기에 한정되어 제작 과업 비교 결과는 비어 있다.

## 9. Implementation Roadmap

| 순서 | 범위와 의존성 | 완료 조건 |
| --- | --- | --- |
| **P0 · 기준선과 범위 정리** | 현재 작업 트리의 공개 대상과 기존 변경의 소유자를 확인한다. 커밋/작업 트리 검증 차이를 보존하고, 진행할 구현 diff와 데이터 정리를 분리한다. 기존 UI 문서·예산 설명의 현행화를 함께 준비한다. | 기존 실패와 이후 변경의 실패를 구분할 수 있다. 대표 경로, 브라우저 조건, 실행 명령, 적용할 문서 위치가 기록된다. 커밋 아카이브에서의 정상 검사를 다시 비교할 수 있다. |
| **P1 · 본문 폭과 제목 위계** | 대표 글에서 실제 폰트의 읽기 폭과 제목 위계를 조정한다. 논문 리뷰와 학습 글도 기존 문서 세로 흐름을 사용한다. | 세 언어의 헤더·본문·목차, 좁은 화면의 리플로우와 문서 세로 탐색을 확인한다. 현행 폭은 UI 문서에 반영한다. |
| **P2 · 넓은 시각 자료와 데크 파일럿** | Chat System ERD와 넓은 그림의 자세히 보기·캡션·출처를 비교한다. 외부 데크는 전용 뷰어에서 가져오기와 재가져오기를 별도로 확인한다. | 해당 글의 문서 흐름을 유지하고 그림의 상세 정보에 도달할 수 있다. 데크는 원본·출처·리비전과 페이지 링크를 확인한다. 관련 기존 검증으로 회귀를 찾는다. |
| **P3 · 회귀 확인과 공개 적용** | 검증이 끝난 대상의 공개 범위를 저자와 확인한다. 전용 프레젠테이션에 전체 화면이나 탐색을 추가하는 경우 해당 뷰어에서만 검증한다. | 자동 검사와 필요한 브라우저 표본을 통과하고 기존 글·데크와의 호환 결과를 인수인계에 남긴다. |
| **P4 · 상호작용과 도구 재검토** | 정적 파일럿 이후 SVG/D3/Three.js가 특정 독자 과업에 필요하면 위젯을 비교한다. 저작 병목이 확인되면 §8의 비교 과업과 §10의 비용 기준을 사용하고 전용 편집기 결정을 검토한다. | 정적 대안과 과업 결과·비용을 비교한다. 새 도구와 편집기를 검토했다면 제작·게시 검증 결과, 운영·라이선스·데이터 비용과 철회 경로를 기록하고 저자의 구현 결정을 받는다. |

스코프가 작은 변경은 P1/P2에서 독립적으로 검토·되돌릴 수 있게 한다. 개선 신호는 반복 설명이 필요했던 질문, 재발 결함을 잡은 검사, 이미지는 보이지만 정보를 찾지 못한 사례의 해결 여부다. 문서·Skill·자동화의 개수를 세어 품질을 판단하지 않는다.

### P0 실행 기록

2026-12-06 · `feat/study-engine-phase0` · 기준 `22a8918` · Node 24.22.3. `git archive HEAD`와 현재 작업 트리의 빌드 입력을 별도 디렉터리에 복사하고 설치된 의존성을 재사용했다. 두 복사본은 환경변수 파일과 Git 제외 파일을 제외했다. 기존 원고와 자산의 공개 여부는 저자 검토에서 결정한다.

| 대상 | `build` | `library:validate` | `perf:budget` | `links:validate` |
| --- | --- | --- | --- | --- |
| 기준 커밋 | 통과 | 통과 | 통과 | 통과 |
| 변경 전 작업 트리 | 통과 | 샘플과 로컬 원고 사이의 ID·itemId 중복 | 이미지 총량 19,261,374 B, 상한 61,374 B 초과 | 목적지 2개에 실패. 언어 접두어 중복과 미생성 경로가 각각 두 빌드 출력에 보고됨. |

위 실패는 읽기 구현과 별도다. 새 원고를 공개하거나 자산 예산을 완화하기 전에 해당 파일을 저자와 검토한다. 화면 비교에는 Astra, Chat System과 세 언어 백서 리뷰, 기존 320·375·800·1440 CSS px 관찰을 사용한다. 이후에는 변경에 해당하는 기존 검사와 필요한 대표 경로만 재검증한다. 현행 기준은 [UI 규칙](../ops/ui-conventions.md)과 [미디어 예산](../ops/performance.md)에 갱신했다.

### P1 구현 기록

일본어 HTML의 문서 언어를 `ja`로 정정했다. Pagefind가 HTML 언어별로 인덱스를 나누므로 게시글, 검색 화면과 일본어로 색인되는 페이지에 동일한 매핑을 적용했다. URL·라우트 언어·검색 필터의 `jp`는 계속 사용한다. 일본어 글꼴 선택과 링크 미리보기는 문서 언어 변경을 반영한다. [HTML 언어 선언](https://www.w3.org/International/questions/qa-html-language-declarations) · [Pagefind 다국어 인덱스](https://pagefind.app/docs/multilingual/)

기준 커밋에 위 변경만 적용한 복사본에서 `blog:validate`, `build`, `routes:validate`, `seo:validate`, `search:validate`, `links:validate`가 통과했다. 이전 빌드의 HTML 경로 302개와 언어별 색인 수가 유지됐다. 일본어 색인 18개는 `jp`에서 `ja`로 바뀌었다. 로컬 Chromium에서 세 언어 게시글의 문서 언어·검색 필터와 일본어 글꼴 우선순위를 점검했다. `/jp/search/?q=Frontier`에서 일본어 백서 리뷰가 검색됐다. `astro check`의 기존 오류 14개는 파일·위치·오류 코드가 모두 같았다.

`6f3d9e0`의 읽기 시안을 동일한 웹폰트가 로드된 Chromium 라이트 테마에서 비교했다. 375 CSS px의 Astra에서 페이지 제목·첫 본문 제목·절 제목의 크기는 현행 31.5/31.5/31.5px, 시안 33.75/27/24.3px였다. 저자는 B안의 제목 위계를 선택하고 영어 본문을 600px보다 넓히도록 요청했다. 1440 CSS px에서 Chat System·영어 백서 리뷰·에세이를 600·640·660·680px로 비교했다. 640px의 줄당 문자 중앙값은 글별 70–73자, 90백분위는 75–76자였다. 600px의 중앙값은 65–67자, 기존 680px은 75–78자였다. 영어 글의 텍스트 블록에 최대 640px를 적용했다. 제목 문구·태그·앵커, 한국어·일본어의 읽기 폭, 그림·코드·표의 배치는 기존 계약을 따른다. 격리 빌드에서 콘텐츠·UI 검사가 통과했다. 최종 Chromium 표본의 320·375·1440 CSS px에서 가로 넘침 없이 제목 위계와 읽기 폭을 확인했다.

### 본문 읽기 결정

저자 검토 후 글에는 문서 전체의 세로 스크롤을 사용하고 본문 폭을 넓히기로 했다. 실험용 백서 읽기 모드와 내부 세로 스크롤을 제거했다. 넓은 그림 확대, 슬라이드 탐색과 몰입 보기는 자료나 전용 데크의 기능이다. 제목 위계는 B안을 유지한다. 한국어·일본어는 최대 760px, 영어는 최대 720px를 사용한다. 1440 CSS px 실제 웹폰트 대조에서 영어 Chat System과 에세이의 줄당 문자 중앙값은 640px에서 71·73자, 720px에서 82·81자였다. Astra와 일본어 백서의 760px 중앙값은 60·55자였다. 격리 빌드에서 콘텐츠·UI 검사가 통과했다. 로컬 Chromium의 대표 글에서 320·375·1440 CSS px의 페이지 세로 스크롤과 가로 넘침 여부를 확인했다. 백서 초안 미리보기에서도 기존 네 개 절을 같은 문서에서 확인했다.

### P2 데크 가져오기 파일럿

기준 `7ba16a9`에 로컬 `deck:preview` 명령을 추가했다. 이미 설치된 Poppler로 PDF의 선택 페이지를 변환한다. Git 밖에서 슬라이드 JPEG·썸네일·리비전 매니페스트를 검토하고, 순서가 바뀐 PDF는 저자가 작성한 페이지 매핑을 사용한다. 명령과 파일 계약은 [데크 작성 가이드](../features/presentation-embed.md#preview-a-pdf-import-locally)에 있다.

- Paper Project 30쪽 중 1·4·8·12쪽을 Poppler 26.02.0으로 변환했다. 선택한 원본 페이지는 1440×810pt, 회전은 0°였다. JPEG 4개는 총 459,181 B, 썸네일 4개는 37,605 B였다.
- 순서 변경과 삽입을 재현한 31쪽 사본에서 `design`의 PDF 링크는 `#page=4`에서 `#page=1`로 바뀌었다. 슬라이드 ID, 앵커 값, JPEG 해시, 대체 텍스트·출처·노트는 일치했다. 같은 리비전을 다시 입력했을 때 변경 목록은 비었으며 원본 재입력 시 기존 페이지 링크와 JPEG를 복원했다. 잘못된 ID, 범위 밖 페이지, 썸네일 변환 실패를 거부하고 이전 결과를 보존했다.
- Node 24에서 `deck:validate`와 격리 `build`가 통과했다. 일반 빌드의 Paper Project는 기존 PDF를 제공하고 생성 슬라이드를 포함하지 않는다.
- 브라우저 검증용 빌드의 `PresentationEmbed`에는 슬라이드 4개를 등록했다. Chromium 1440 CSS px에서 첫 이미지와 다음 이미지만 처음 요청했고, 화살표 키와 버튼으로 4쪽 그림에 도달했다. 375 CSS px에서는 기존 PDF 링크에 접근할 수 있었고 문서 가로 넘침이 없었다.

SVG·이미지 묶음 자동 가져오기와 전문 도구 제작 과업 비교는 PDF 파일럿의 후속 검토 항목이다.

### P3 Akiya 공개 데크 검증

저자가 이미 공개된 Akiya AI 데크를 검증 표본으로 지정했다. 공개 연구 페이지와 PDF가 모두 HTTP 200으로 응답했고, 공개 PDF의 SHA-256은 로컬 가져오기에 사용한 파일과 일치했다. [공개 연구 페이지](https://hun-bot.dev/ko/research/decks/)

- Node 24의 `deck:validate`가 통과했다. Akiya의 PDF 52쪽과 등록 이미지 52개를 대조했다. `deck:preview`로 1·4·52쪽의 JPEG와 썸네일을 생성하고 해당 페이지 링크를 확인했다.
- 공개 페이지와 `7ba16a9` 기준 로컬 빌드를 Chromium에서 확인했다. 첫 화면에는 1·2번 이미지만 요청했다. 버튼 클릭과 Enter·Space로 탐색했고, 4쪽에서 화면을 1440에서 375 CSS px로 줄여도 현재 슬라이드와 PDF 링크에 접근할 수 있었다. 이미지 표시 폭은 944px에서 303px로 줄었고 문서 가로 넘침은 없었다. 로컬 빌드에서 52쪽에 도달하면 다음 버튼이 비활성화됐다.
- 현재 연구 페이지는 슬라이드 순서와 카운터로 탐색하고, 새로고침하면 1쪽에서 시작한다. 공개 PDF 버튼은 문서 전체를 연다. 슬라이드별 공유 링크와 전체 화면은 별도 뷰어 UX를 결정할 때 이 기준선과 비교한다.

## 10. Trade-offs & Open Decisions

| 사용자 결정 | 권고와 비용 | 에이전트가 결정할 수 있는 일 |
| --- | --- | --- |
| 본문 폭과 정렬 | 넓은 읽기 열과 문서 세로 흐름을 적용했다. 추가 폭·정렬 변경은 실제 글의 줄바꿈과 사이드바 배치를 보고 판단한다. | 대표 글에서 읽기 폭과 좁은 화면 리플로우를 검증한다. |
| 발표 페이지의 탐색 | 실제 발표 표본에서 전용 뷰어의 페이지 배치와 전체 화면이 필요한지 판단한다. | 논리적 슬라이드 ID, 기존 파일 링크, 폴백과 복원 동작을 확인한다. |
| 첫 편집 대상과 수정 범위 | ERD 표현, Astra 제목 처리, 글 유형별 편집 메모를 소규모로 검토한다. 제목과 그림 역할의 변경은 저자의 선택을 먼저 받는다. 과거 수치나 글의 주장은 당시 맥락을 남긴다. | 비공개 초안을 공개 후보에서 제외하고, 주장·출처·예시의 개선점을 줄 단위로 작성한다. |
| 미디어·수식 투자 | 현재 경로에서 치수·상세 보기부터 해결한다. KaTeX 스타일 의존의 우선순위는 실제 글 빈도와 저자의 오프라인 읽기 필요로 정한다. 로컬 제공을 검토할 경우 자산·라이선스·CSP·버전 동기화 비용을 함께 본다. R2는 로드맵에서 제외했다. 에디터는 저작 병목의 근거를 따로 검토한 후 결정한다. | 동일 리소스의 변형·용량·디코딩·공간 예약 효과를 측정하고 기존 매핑과 비교한다. |
| 프레젠테이션 저작과 파일럿 표본 | 저자가 실제 제작 도구와 비교에 사용할 원고, 공개 가능한 데크·페이지와 출처를 선택한다. 전문 편집기가 필요하다는 근거가 생기면 실제 제작 과업과 유지 범위를 기준으로 구현 여부를 결정한다. 일반 글용 로컬 편집기 판단은 해당 작성 ADR에서 따로 다룬다. | 승인된 파일의 출력·읽기 계약을 비교하고, 가져오기 변경 내역과 복구 경로를 검증한다. 좌석·라이선스·외부 저장소 사용에 따른 비용과 파일의 외부 처리 범위를 보고한다. |
| 검증을 차단 조건으로 올릴 시점 | 타입 오류 14개의 별도 정리와 브라우저 회귀의 반복성을 확인한 뒤, 실제 회귀를 검출하는 결정적 검사부터 CI에 올린다. | 기존 검사 결과 비교, 로컬 수동 체크와 재현 가능한 assertion, 문서 드리프트 수정안을 작성한다. |

| 추가 도구 후보 | 도입이 정당해지는 상황과 효과 | 비용·데이터 노출·간단한 대안 |
| --- | --- | --- |
| Playwright/axe 또는 화면 비교 | 동일한 overflow·포커스·스냅샷 회귀가 로컬 수동 확인에서도 반복되고 기계적으로 재현 가능할 때. 작은 브라우저 테스트가 고정된 계약을 검증한다. | 브라우저 설치·CI 시간, 폰트와 이미지 기준 갱신, 실패 분석, 스크린샷 저장·공개 여부 관리가 필요하다. 현재는 기존 브라우저와 수동 표본으로 시작한다. axe 결과는 사람의 키보드·보조기기 확인과 함께 읽는다. |
| Chrome DevTools MCP | 직접 조작이나 프로파일 수집을 반복하는데 기존 스크립트로 원인까지 확인하기 어려울 때. | 노출하는 브라우저 기능과 세션 권한이 늘고 호출 결과가 컨텍스트를 차지한다. 채택 시 로컬 격리 프로필과 네트워크 범위를 확인한다. 수동 DevTools와 현재 로컬 브라우저가 먼저다. |
| Skill·Hook·외부 린터 | 같은 작업이 동일한 순서로 되풀이되거나, 기존 명령으로 잡히지 않는 명확한 규칙 공백이 반복될 때. | Skill 설명·본문의 토큰, 규칙 중복과 오탐 수정을 유지해야 한다. Hook은 실행범위와 자동 차단을 넓힌다. 링크 한 줄 또는 기존 스크립트의 선택적 검사로 먼저 해결한다. |
| 별도 평가 Agent/Framework | 하나의 검토 과정에서 실제로 놓치는 고비용 결함이 반복되고 직접 검토보다 추가 평가의 발견률이 나을 때. | 추가 세션·브라우저·토큰 비용과 판단 충돌을 관리해야 하며 비공개 입력의 전달 경계도 넓어진다. 구현 뒤 별도 시점에서 검토하고 저자가 판단하는 기본 흐름을 유지한다. |
| PDF.js | 반복 가져오기에서 PDF 메타데이터와 썸네일 생성이 필요한 경우 로컬 변환 후보로 검토한다. 뷰어에서 원본 벡터 확대까지 필요한 경우 워커를 해당 경로에서만 평가한다. | 버전·글꼴·워커 보안 갱신, 최대 파일 크기·페이지 수 제어와 추가 로드 비용이 있다. 표본은 현재 PDF 링크, 정적 파생본과 설치된 로컬 변환 도구로 확인할 수 있다. |

## 11. References

외부 자료 열람 기준일은 2026-12-05~06이다. 본문 링크는 각각 사용한 주장 근처에 둔다. 아래는 읽은 자료의 위치와 적용 범위다.

- **Agent와 하네스.** OpenAI의 제품 엔지니어링 사례(2026-02-11), Codex 제품·설정 문서, Astra 모델별 경험, Anthropic의 장기 작업(2025-11-26)과 브라우저 기반 평가 실험(2026-03-24). [Harness Engineering](https://openai.com/index/harness-engineering/) · [Using Goals](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex) · [Codex Best Practices](https://learn.chatgpt.com/guides/best-practices) · [Astra](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra) · [Effective Harnesses](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) · [Harness Design](https://www.anthropic.com/research/harness-design-long-running-apps) · [Claude Code Memory](https://code.claude.com/docs/en/memory)
- **웹 표준 및 렌더링.** WCAG 2.2 Recommendation과 WAI의 설명, 언어 레지스트리 및 한글 조판 초안, Chrome 가이드와 구현 저장소. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Visual Presentation](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation) · [Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) · [Text Spacing](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html) · [KLReq](https://www.w3.org/TR/klreq/) · [언어 태그 선택](https://www.w3.org/International/questions/qa-choosing-language-tags) · [Chrome 가이드](https://developer.chrome.com/docs/modern-web-guidance) · [GitHub 구현](https://github.com/GoogleChrome/modern-web-guidance) · [DevTools](https://developer.chrome.com/docs/devtools/agents)
- **글쓰기·연구.** 기술문서에 적용하는 Google·GitHub 지침, Minto의 방법론, 2001년 화면 읽기 실험과 2009년 시각화 검증 모형. [Google Technical Writing](https://developers.google.com/tech-writing) · [Style Guide](https://developers.google.com/style) · [Paragraph Structure](https://developers.google.com/style/paragraph-structure) · [Images](https://developers.google.com/style/images) · [GitHub Style](https://docs.github.com/en/contributing/style-guide-and-content-model/style-guide) · [Content Design](https://docs.github.com/en/contributing/writing-for-github-docs/content-design-principles) · [Content Linter](https://docs.github.com/en/contributing/collaborating-on-github-docs/using-the-content-linter) · [github/docs 코드](https://github.com/github/docs/tree/main/src/content-linter) · [Minto](https://www.barbaraminto.com/) · [Dyson & Haselgrove](https://www.renevanmaarsseveen.nl/wp-content/uploads/overig3/effectief%20lezen%20van%20scherm.pdf) · [Munzner](https://vis.csail.mit.edu/classes/6.859/readings/pdfs/Munzner-ANestedModelForVisualizationDesignAndValidation.pdf)
- **검증과 성능.** Playwright 방법론과 Google의 실험실·필드 최적화 지침. [Playwright 화면 비교](https://playwright.dev/docs/test-snapshots) · [Playwright 접근성](https://playwright.dev/docs/accessibility-testing) · [CLS](https://web.dev/articles/optimize-cls) · [LCP](https://web.dev/articles/optimize-lcp)
- **전용 프레젠테이션.** Astro 정적 콘텐츠·부분 상호작용, 웹 플랫폼 레이아웃, 프레젠테이션과 인터랙티브 글 사례를 검토했다. 구현 근거와 적용 한계는 §5에 있다. [Astro MDX](https://docs.astro.build/en/guides/integrations-guide/mdx/) · [Content Collections](https://docs.astro.build/en/guides/content-collections/) · [Scroll Snap](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll_snap) · [Container Queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries) · [reveal.js](https://revealjs.com/scroll-view/) · [Slidev](https://sli.dev/guide/) · [Distill](https://distill.pub/2020/communicating-with-interactive-articles/) · [D3](https://d3js.org/what-is-d3) · [Three.js](https://threejs.org/manual/) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- **Immersive Presentation.** 플랫폼 계약·호환 데이터·접근성 지침을 확인했다. 로컬 수용 조건은 §8에 있다. [Fullscreen Standard](https://fullscreen.spec.whatwg.org/) · [Fullscreen API](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API) · [Screen Orientation](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Orientation_API) · [VisualViewport](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport) · [showModal](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal) · [Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) · [History API](https://developer.mozilla.org/en-US/docs/Web/API/History_API/Working_with_the_History_API) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- **Presentation Authoring · 2026-12-06.** 제품 문서의 저작·가져오기 범위와 라이선스 조건이다. 실제 제작 품질과 효율은 §8의 과업으로 검증한다. [Figma Slides Design Mode](https://help.figma.com/hc/en-us/articles/25423848723863) · [Export](https://help.figma.com/hc/en-us/articles/24848334599447) · [Components](https://help.figma.com/hc/en-us/articles/30630178611991) · [Tiptap Editor](https://tiptap.dev/docs/editor/getting-started/overview) · [Math](https://tiptap.dev/docs/editor/extensions/nodes/mathematics) · [Tiptap 라이선스와 요금](https://tiptap.dev/feature-comparison) · [BlockNote](https://www.blocknotejs.org/docs) · [BlockNote 라이선스](https://www.blocknotejs.org/pricing) · [tldraw Snap](https://tldraw.dev/sdk-features/snapping) · [tldraw 라이선스 키](https://tldraw.dev/sdk-features/license-key) · [PDF.js](https://mozilla.github.io/pdf.js/) · [Slidev 내보내기](https://sli.dev/guide/exporting)
