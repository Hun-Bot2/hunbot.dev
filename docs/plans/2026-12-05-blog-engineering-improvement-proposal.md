# 블로그 엔지니어링 개선 제안서

2026-12-05 · 검토용 · 블로그 작성, 읽기 및 게시 경로

후속 작업은 [블로그 변경과 인수인계](../ops/change-workflow.md)를 따른다. CI·배포·유입·인기 글 보고는 [정기 보고 에이전트 설계](2026-12-05-blog-reporting-agent.md)에 있다.

## 1. Executive Summary

이번 개편은 **일반 글의 읽기 배치와 일부 콘텐츠의 적응형 읽기 구조**를 함께 다룬다. 제목 위계, 다국어 읽기 폭, 그림의 상세 확인은 두 모드의 공통 기반이다. 일반 기술 글·에세이는 세로 스크롤을 유지한다. 적응형 논문 리뷰·학습 자료·HTML 프레젠테이션에서는 충분히 넓으면 가로 절 탐색을, 좁거나 확대하면 세로 읽기를 기본으로 제공한다. 독자가 선택하면 모바일과 데스크톱에서 현재 절을 전체 화면으로 열고 같은 본문·앵커를 탐색한다. 네이티브 전체 화면을 사용할 수 없거나 확대를 보장하기 어려운 환경에서는 화면 맞춤 오버레이를 제공한다. 기존 MDX 작성·공개 흐름, Astro 5의 정적 렌더링, Vercel과 언어별 URL을 활용한다.

- **브라우저에서 확인한 문제.** Astra는 제목이 두 번 나타나고 320px에서는 두 제목과 본문 절 제목의 활자 크기가 같다. 영어 Chat System의 2058px ERD는 375px 화면에서 343px로 줄어 필드명을 읽기 어렵다. 일본어 게시글의 실제 문서 언어는 `jp`로 출력된다.
- **저장소에서 확인한 문제.** UI 문서가 설명하는 본문 배치와 현재 CSS가 다르다. 편집 절차는 미리보기와 공개 요건을 잘 안내하지만, 글의 주장·근거·그림을 어떻게 점검할지에 대한 공통 기준이 짧게라도 필요하다. 타입 검사와 브라우저 확인 범위도 CI의 검증 이름에서 드러나지 않는다.
- **검토 순서.** 현재 변경의 검증 실패를 분리한 뒤, 같은 리뷰에서 두 읽기 모드와 행 길이·이미지 표현을 함께 비교한다. 저자가 시안과 페이지 경계를 선택하면 기존 문서와 컴포넌트에 반영한다. 반복해서 발생하는 객관적 결함부터 검증을 보강한다. [Adaptive Reading Architecture](#adaptive-reading-architecture)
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
| **Remove** | 활성 UI 지침의 980px 공통 정렬과 `--prose-measure` 설명, 성능 문서의 ‘민감 확장자에서만 실패’ 설명을 현재 계약에 맞게 교체한다. ‘초안 공개’ 등 해결된 과거 지적은 계획의 당시 기록으로 남기고 활성 체크리스트에서 뺀다. 미디어 ADR의 API 두 개 설명은 시점 표시나 현행 링크로 바로잡는다. |
| **Introduce** | 같은 본문에서 적응형 읽기와 몰입 보기를 전환하는 계약, 외부 데크를 로컬에서 가져와 절에 연결하는 파일럿, 대표 글의 브라우저 확인 절차, 글 유형별 짧은 리뷰 방법을 도입한다. 먼저 기존 문서와 검증기를 확장한다. |
| **Defer** | R2·미디어 Manifest·일반 글 WYSIWYG ADR 실행, 자체 프레젠테이션 편집기, 범용 린터/자동 교정, 상시 화면 diff, 신규 Skill·MCP·Hook·Subagent·Agent Framework, 전체 기존 글 개편을 보류한다. |

가로 읽기의 공백은 기존 데크 뷰어에서 해결할 수 있는 범위보다 넓다. 본문 앵커와 목차·진행률·검색의 소유권을 정하고, 같은 글에 의미 단위와 모드 정책을 추가해야 한다. 한 HTML 리뷰로 공통 읽기 구조를 검증하고, 기존 외부 데크 한 개를 같은 구조에 연결해 가져오기 계약을 검증한다.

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

### Adaptive Reading Architecture

#### 현재 경로와 대표 표본

`BlogPost.astro`는 `getAllPosts()`로 공개 대상을 고른 정적 상세 경로에서 MDX 본문을 렌더링한다. `AcademicReviewPost.astro`는 자체 스키마와 공개 필터를 가진 학술 리뷰 레이아웃이고, `ExplainerPost.astro`는 본문과 주장·출처 패널의 관계가 있는 별도 레이아웃이다. 학습 경로는 언어별 공개 문서와 데크를 순서대로 참조한다. **읽기 모드 때문에 컬렉션이나 URL을 통합하지 않는다.** 기존 경로에 공통 본문 표현을 적용하고 해설의 출처 패널과 학습 경로의 탐색 흐름을 따로 검증한다. [블로그 상세 경로](../../src/pages/%5Blang%5D/blog/%5B...slug%5D.astro) · [학술 리뷰 레이아웃](../../src/layouts/AcademicReviewPost.astro) · [Explainers](../features/explainers.md) · [Learning Paths](../features/learning-paths.md) · [PresentationEmbed](../features/presentation-embed.md)

| 표본 | 관찰 또는 파일 근거 | 검증 역할 |
| --- | --- | --- |
| `/ko/blog/paper-review/whitepaper_ai_frontier_2024/` | 앞선 감사의 로컬 빌드 HTML 본문에 최상위 H2 네 개와 표 한 개가 있다. Chromium 153에서 1440px/375px 모두 200, 본문 폭 680px/343px, 문서 가로 넘침 없음. 두 너비 모두 두 번째 목차 항목 클릭은 URL hash를 갱신하지 않았고, 동일 hash로 직접 열면 절로 이동했다. 외부 폰트·네트워크는 차단했다. | 공개 백서 리뷰로 첫 비교. 요약 → 이후 변화 → 저자 해석 → 결론의 경계를 이용한다. 기존 제목과 네 앵커, 문단·인용·표를 비교한다. |
| `/ko/blog/paper-review/vision_language_models/` | 같은 빌드에 최상위 H2 13개, H3 26개, `pre` 45개가 있는 CLIP/VLM 학습 자료다. | 큰 절에서 코드를 읽을 수 있는지와 짧은 절 옆 여백을 점검한다. 임의로 쪼개거나 잘라 내는 구현을 발견할 표본이다. |
| `/en/blog/review/kossda_snu01/`, `/en/blog/technical_note/chat/chatting-system01/` | 기존 빌드에서 각각 수식 8개, 본문 ERD·표·코드가 확인됐다. | 수식·복사 가능한 코드·큰 그림과 표의 국소 스크롤을 점검한다. Chat System은 일반 기술 글의 기본 세로 동작도 보호한다. |
| `academicReviews`, 신규 HTML 프레젠테이션 | 버전 관리 중인 학술 리뷰 컬렉션에는 `.gitkeep`만 있고 앞선 감사 빌드에 전용 상세 페이지가 없었다. 발표 자산은 기존 로컬 iframe·이미지 데크로 출력된다. | 공개 허가를 받은 실제 논문 리뷰를 추가하기 전에는 격리된 승인 표본 또는 합성 리뷰로 `AcademicReviewPost`를 테스트한다. 신규 프레젠테이션은 한 원본의 HTML로 시험하고 기존 파일 데크와 섞지 않는다. |

#### 기술 비교와 선택 이유

| 접근 | 적용 범위와 비용 | 제안 |
| --- | --- | --- |
| **Astro MDX·Content Collections** | 스키마와 기존 공개 필터, 정적 `render()`가 본문과 제목을 제공한다. 같은 문서와 검색 계약을 유지할 수 있다. 빌드 단계의 절 묶기가 이미 쓰는 KaTeX·Shiki·MDX 컴포넌트의 출력이나 제목 ID를 건드릴 위험이 있다. | 첫 구현의 기반. 설치된 MDX 파이프라인에서는 사용자 rehype 플러그인 뒤에 제목 ID가 붙는다. ID가 이미 존재한다고 가정하지 않고, 제목 부여와 묶기 순서를 고정 테스트로 확인한다. [Astro MDX](https://docs.astro.build/en/guides/integrations-guide/mdx/) · [Content Collections](https://docs.astro.build/en/guides/content-collections/) |
| **Native Scroll Snap + CSS Grid + Container Queries** | 섹션별 가로 배치와 내부 텍스트·그림의 reflow를 CSS가 맡는다. `proximity`와 링크는 키보드·터치·트랙패드에서 네이티브 이동을 제공할 수 있다. 가로 트랙의 높이는 긴 절에 영향을 받으며, 스냅과 하위 제목 focus가 충돌하는 경우를 확인해야 한다. | 첫 시안은 단일 절 폭, `inline proximity`, 유동 높이다. 화면 높이에 고정하거나 펼침 상태를 강제로 스냅시키는 설정은 피한다. [MDN Scroll Snap](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll_snap) · [CSSWG 사양](https://www.w3.org/TR/css-scroll-snap-1/) · [Container Queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries) |
| **작은 Astro 스크립트, Web Components, Astro Islands** | 작은 스크립트로 모드 전환·확정 이동·상태 표시는 가능하다. Custom Element는 컨트롤 수명주기를 격리하기에 좋지만 별도 구성과 API가 생긴다. Island는 시각화에 프레임워크가 필요한 경우 일부 UI만 hydrate할 수 있다. | 처음에는 레이아웃에 범위가 정해진 Astro 스크립트를 사용한다. 동일 컨트롤이 여러 독립 표면에서 재사용될 때 Custom Element를 검토한다. 정적 Shell의 본문과 링크는 light DOM에 유지한다. Island는 승인된 실험 위젯에 한정한다. [Custom Elements](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_custom_elements) · [Astro Islands](https://docs.astro.build/en/concepts/islands/) |
| **IntersectionObserver·ResizeObserver** | 문서 viewport 또는 가로 트랙을 root로 써 표시된 절을 관찰할 수 있다. 비동기 관찰이므로 이를 앵커 이동의 판단 근거로만 쓰면 타이밍 차이가 생긴다. 컨테이너 크기는 ResizeObserver로 확인 가능하다. | 명시적 이동은 대상 ID로 결정한다. 관찰자는 화면에 가까운 절과 진행 상태를 읽는 보조 수단으로 사용한다. 모드별 root를 교체하고 해제한다. Scroll Snap Events는 지원 브라우저에서만 가능한 향후 최적화다. [Intersection Observer](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API) · [ResizeObserver](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver) · [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) |
| **reveal.js·Slidev** | reveal.js 5의 Scroll View와 viewport 전환은 한 데크를 두 방식으로 제공하는 실례다. Slidev는 Markdown·Vue 기반 저작과 정적 번들·발표자 기능을 제공한다. 두 접근 모두 데크 단위 레이아웃·런타임을 가져오며 Astro 본문·제목·검색 경로 통합에 비용이 든다. | 기존 `PresentationEmbed`에서 사용하는 독립 발표 자료의 후보로 남긴다. 자동 모드의 UX는 참고하고 발표 프레임워크를 블로그 본문 엔진으로 도입하는 안은 보류한다. [reveal.js Scroll View](https://revealjs.com/scroll-view/) · [Slidev Guide](https://sli.dev/guide/) |
| **EPUB 계열 페이지네이션** | Readium과 epub.js는 리플로우·읽기 위치 개념을 보여 준다. EPUB 변환이나 문서 분할은 현재 MDX 컴파일, 기존 앵커·검색 및 임베드 계약에 별도 계층을 만든다. CSS 다단으로 글자를 나누면 코드·Figure와 캡션, 조건과 해석이 의도와 달리 갈릴 수 있다. | 의미 단위의 페이지 경계가 필요한 현재 글에는 Astro가 렌더한 절을 사용한다. [Readium Web](https://www.edrlab.org/software/readium-web/) · [epub.js](https://github.com/futurepress/epub.js) |

#### 한 원본과 의미 단위

- **작성 계약.** 기존 글은 기존 표시를 유지하고, 파일럿에서 작성자가 명시적으로 읽기 전환을 허용한다. 정착 후에는 의미 단위 편집을 마친 논문 리뷰·학습 자료·HTML 프레젠테이션에서 자동 모드를 기본값으로 한다. 스키마에는 필요성이 입증되면 작은 선택 필드(예: `reading: adaptive`)만 검토한다. 제목·절·그림·수식은 기존 MD/MDX에 한 번 작성한다. 이미 공개한 제목 ID와 H2/H3 계층을 보존한다. 페이지 번호·해상도·줄 수는 원고 필드에 두지 않는다.
- **절 경계.** 첫 시안은 최상위 H2 하나와 그 뒤의 내용에서 다음 최상위 H2 직전까지를 하나의 의미 단위로 본다. 앞선 도입은 첫 단위와 함께 두어 사라지지 않게 한다. 표·코드·수식·그림과 캡션·인터랙티브 블록은 자르지 않는다. 독자 과업을 확인할 때 뜻이 나뉘는 곳은 저자가 H2와 절 경계를 조정한다. 기본 절 추출이 부정확한 MDX에는 명시적 래퍼 후보를 검토하며, 위치 기반 ID나 별도 덱 파일 생성을 기본 계약으로 두지 않는다.
- **렌더 계약.** 빌드에서 `article` 안의 원본 순서를 보존한 절을 한 번 렌더한다. 절이 배치 래퍼를 필요로 하면 제목 ID와 중복 없는 연결은 최종 HTML에서 확인한다. 첫 절, 각주 링크와 반환 링크, 목차 하위 항목, MDX/Markdown에서의 import·컴포넌트 우선순위가 출력에서 유지된다. `.prose > *`와 `.prose > .editorial-wide`는 현재 최상위 요소를 전제하므로, 절 래퍼 파일럿에서는 폭·캡션·코드 규칙을 원래 역할에 맞게 적용하고 비대상 글·학술 리뷰를 같이 확인한다. [현행 편집 CSS](../../src/styles/editorial.css) · [본문 CSS](../../src/styles/prose.css) · [MDX 태그 등록](../../src/utils/remark-editorial-components.mjs)
- **URL과 탐색.** 모드는 같은 canonical URL 안의 표현 상태다. 기존 `#heading-id`로 직접 열기·복사·뒤로 가기·검색 결과 이동이 가능해야 한다. 이전·다음·목차는 실제 `href` 링크를 쓰고, 버튼이나 링크로 명시 이동할 때 절 앵커와 논리적 초점을 맞춘다. 수동 스와이프나 관찰 콜백은 브라우저 이력에 항목을 계속 추가하지 않는다. 모드·크기 전환 전에는 현재 절과 가능한 하위 ID를 저장하고, 같은 위치로 복귀한다. 각주·내부 링크도 같은 이동 계약으로 검증한다. `ReadingControls`의 세로 진행률과 가로 절 번호는 활성 모드에 맞춰 하나만 표시한다. [현재 목차](../../src/components/TableOfContents.astro) · [읽기 진행률](../../src/components/ReadingControls.astro)
- **전환의 수명주기.** 네이티브 앵커가 가리키는 요소를 확인하고 컨트롤과 공간 조건이 준비된 시점에만 가로 레이아웃을 활성화한다. 크기 감지는 가로 트랙 바깥의 읽기 프레임에서 한다. 모드 전환은 본문이나 위젯을 제거·재마운트하지 않고, 활성 입력 요소가 여전히 보이면 초점을 유지한다. 보이지 않게 된 컨트롤에만 초점 복구가 필요하다. 대상 절 번호는 명시적 이동에 한해 보조기기에 한 번 알리고, 수동 스크롤에서는 초점을 이동하지 않는다.

#### 모드 정책과 표현

| 입력 | 소유 규칙 |
| --- | --- |
| 일반 글, 승인되지 않은 글, 스크립트가 로드되지 않은 상태 | 기본 문서의 선형 HTML과 세로 읽기를 제공한다. 기사 링크와 표·코드·캡션·출처는 모두 접근할 수 있다. |
| 승인된 글, 선택값 `자동` | 읽기 프레임의 실제 `inline-size`와 사용 가능한 높이를 CSS px 및 글꼴 기준으로 확인한다. 여백, 토큰과 보조 패널을 제외하고 선택한 레이아웃이 읽기 폭을 확보할 때 가로 모드를 사용한다. 숫자는 파일럿에서 확정한다. 모바일·짧은 창·좁은 컨테이너·확대에서 조건을 만족하지 못하면 같은 절의 세로 읽기로 전환한다. |
| 독자의 `세로` / `가로` 선택 | `세로`는 너비와 관계없이 지킨다. `가로`는 조건을 만족할 때 적용하고, 좁은 환경에서는 세로로 제공하며 선택을 바꿀 수 있는 이유를 컨트롤 근처에서 알린다. `자동`으로 돌아갈 수 있다. 저장한 선택은 로컬에 두고 저장이 불가능해도 현재 문서에서는 조작할 수 있다. |
| 긴 절 또는 좁은 공간의 복잡한 블록 | 가로 스크롤은 글 폭 전체에 붙이지 않고 승인된 절 트랙이나 값 확인이 필요한 표·수식·도식에 한정한다. 긴 절은 글꼴을 축소하거나 콘텐츠를 자르는 대신 자연 높이로 세로 문서 스크롤을 허용한다. 이 방법의 빈 공간과 긴 이동은 파일럿에서 잰다. 그래도 독자가 문단을 읽기 위해 두 방향을 오가면 세로 모드로 복귀한다. |

**섹션 레이아웃.** Text Focus는 중심 주장과 설명을 한 문단 열에 둔다. Split Layout은 비교하거나 함께 읽을 자료에 적용하고 넓을 때만 나란히 둔다. DOM 순서는 좁은 폭에서도 질문 → 설명 → 관련 Figure/캡션 순으로 이해 가능하게 저자가 결정한다. Visualization Focus는 그림의 해상도·공간과 접근 가능한 요약·원자료를 우선한다. Interactive Focus는 조작이 질문의 답을 바꾸는 경우만 사용하고, 목적·초기 상태·결과 요약을 HTML로 제공한다. 첫 구현은 Text Focus와 기존 `WideFigure`를 재사용하는 정적 Split/Visualization 시안으로 제한한다. Distill의 2020년 글은 기존 사례와 연구를 종합한 설계 근거다. 이 블로그에서 학습이 개선되는지는 파일럿에서 별도로 확인한다. [Distill의 인터랙티브 글 설계](https://distill.pub/2020/communicating-with-interactive-articles/)

**시각화 확장.** 개념도와 정적 차트는 SVG, 데이터 비교·필터·강조가 독자의 과업일 때는 SVG/DOM과 D3 모듈, 3차원 구조의 관계를 직접 돌려 확인해야 할 때는 Three.js를 후보로 둔다. 원자료와 소스 코드는 프로젝트에 한 번 유지하고, 정적 그림과 텍스트 대안을 HTML에서 읽을 수 있게 한다. canvas가 실패하거나 WebGL이 없거나 사용자가 동작을 원치 않으면 대안으로 읽는다. 실험 위젯은 승인 후 해당 콘텐츠에서만 지연 로드하고, 보이지 않을 때 애니메이션을 중단하며 해제 시 GPU 자원을 정리한다. 스와이프로만 조작 가능한 컨트롤은 두지 않는다. [D3](https://d3js.org/what-is-d3) · [Three.js Manual](https://threejs.org/manual/) · [Three.js 자원 정리](https://threejs.org/manual/en/cleanup.html)

**성능·공개 경계.** 정적 본문과 `data-pagefind-body`, canonical, `hreflang`, RSS, sitemap, draft 필터를 유지한다. 모드마다 두 개의 본문 DOM을 만들거나 별도 인덱싱 경로를 생성하지 않는다. 다른 절을 숨기지 않아 검색·브라우저 내 찾기와 보조기기의 순차 읽기에서도 전체 본문에 도달한다. 인쇄 매체에서는 가로 스크롤과 컨트롤을 해제하고 선형 본문을 출력한다. 기존 이미지 경로와 치수·로딩 정책을 유지하고, 무거운 새 자료는 승인된 글에서만 로드한다. CSP, iframe sandbox, 방문 분석 이벤트를 이 기능을 위해 확장하지 않는다. [Google Search Central](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) · [Pagefind 인덱싱](https://pagefind.app/docs/indexing/) · [현행 CSP](../ops/csp.md)

#### 몰입형 프레젠테이션과 모바일 조작

**범위.** 적응형 읽기는 `세로/가로` 배치와 `본문/몰입` 보기를 별도 상태로 관리한다. 모바일 기본은 본문·세로다. 독자가 콘텐츠 영역의 **전체 화면** 버튼을 누르면 현재 절 또는 선택한 페이지가 열리며, 텍스트·수식·코드·그림·위젯·목차가 한 읽기 영역에 있다. 세로 방향에서는 본문을 위아래로 자연스럽게 읽으면서 이전·다음과 목차를 쓸 수 있다. 가로 방향에서는 실제 읽기 영역이 충분할 때 가로 절 배치와 Split/Visualization Focus를 사용한다. 두 방향 모두 종료·목차·이전/다음·절 진행 상태를 유지한다. [기존 슬라이드 뷰어](../../src/components/decks/SlideImageDeck.astro) · [기존 전체 화면 요청](../../src/components/decks/deck-viewer.js)

| 플랫폼 기술 | 조사와 설계 판단 |
| --- | --- |
| **Fullscreen API** | Chromium·Firefox·Safari의 표준 경로와 폴백을 로컬 브라우저에서 확인한다. WebKit은 Safari 16.4에서 macOS/iPadOS의 unprefixed 지원을 기록했으며, MDN 호환 데이터는 iPhone 일반 HTML에 같은 지원을 표시하지 않는다. 진입은 신뢰된 클릭·키보드 활성화에서 `document.fullscreenEnabled`와 `requestFullscreen`을 확인한 뒤 즉시 요청하고, 실패 또는 권한 거절이면 오버레이로 이어간다. 요소 소유권은 `fullscreenElement`와 `fullscreenchange`로 확인한다. UA 검사와 fullscreen keyboard lock을 사용하지 않는다. [MDN API](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API) · [요청 조건](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen) · [호환 데이터](https://github.com/mdn/browser-compat-data/blob/main/api/Element.json) · [Safari 16.4](https://webkit.org/blog/13966/webkit-features-in-safari-16-4/) |
| **HTML Dialog API** | `showModal()`은 주요 브라우저에서 2022년부터 널리 지원되며 top layer, 배경 inert, 포커스와 닫기 처리를 제공한다. `<dialog>` 자체는 `requestFullscreen()`의 대상이 될 수 없다. 이미 공개 문서에 렌더한 본문 전체를 dialog로 옮기면 iframe·그래프의 수명주기와 활성 상태를 잃을 수 있다. 우선 본문 몰입 모드에는 같은 루트의 화면 맞춤 오버레이를 사용한다. 앞으로 독립 Figure가 원래부터 dialog 안에 있고 동일 노드를 사용할 수 있으면 그 확대에 `showModal()`을 검토한다. [HTML 사양](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-dialog-element) · [MDN showModal](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal) · [WAI Modal Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) |
| **Dynamic Viewport Units·Safe Area** | `dvh`는 Chrome 108, Firefox 101, Safari 15.4부터 지원되며 모바일 주소 표시줄 변화를 반영한다. 미지원 환경에는 `vh` 또는 사용 가능한 뷰포트 높이로 폴백한다. 가상 키보드는 `dvh`만으로 대응할 수 없다. 헤더/탐색 영역과 내부 스크롤을 분리하고, 종료·탐색 버튼은 네 방향 `env(safe-area-inset-*, 0px)`과 기본 여백을 확보한다. 기존 `width=device-width,initial-scale=1`과 공통 뷰포트 메타를 유지한다. [Viewport units](https://web.dev/blog/viewport-units) · [MDN env()](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/env) · [WebKit Safe Area](https://webkit.org/blog/7929/designing-websites-for-iphone-x/) |
| **Screen Orientation·VisualViewport** | CSS와 컨테이너 크기가 레이아웃을 결정한다. 지원되면 `screen.orientation`의 변경 이벤트를 보조 신호로 쓰고, 일반 resize에서도 재배치한다. `lock()`과 회전 요구 화면은 사용하지 않는다. `visualViewport`는 확대·주소 표시줄·가상 키보드 상황에서 실제 보이는 영역과 컨트롤의 겹침을 필요한 경우에만 보정한다. 값의 변경으로 확대율을 되돌리거나 장을 이동시키지 않는다. [Screen Orientation API](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Orientation_API) · [VisualViewport](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport) |
| **Pointer Events·History API** | 가로 절 트랙은 네이티브 스크롤 스냅을 사용한다. 스크롤식 몰입 보기의 추가 스와이프는 전용 탐색 영역만 소유한다. `pointercancel`과 복수 포인터, 탭·선택과의 경계를 명시한다. URL 앵커는 동일 문서 링크로 보존한다. 화면 맞춤 오버레이가 브라우저 뒤로 가기로 닫혀야 할 때만 같은 URL의 세션 마커를 한 번 추가하고, `popstate`에서 닫기와 복원을 처리한다. 각 페이지 이동이나 회전마다 이력을 쌓지 않는다. [Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) · [touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action) · [History API](https://developer.mozilla.org/en-US/docs/Web/API/History_API/Working_with_the_History_API) |

**한 DOM과 두 진입 경로.** Astro가 정적으로 렌더한 읽기 루트 안에 본문과 필수 컨트롤을 함께 둔다. 네이티브는 이 루트를 top layer로 올린다. 오버레이는 그 루트에 viewport 배치를 적용하고, 조상 요소의 transform이나 overflow가 화면을 가두지 않도록 레이아웃을 확인한다. 모달로 제공하는 동안에는 배경 UI를 실제로 inert 처리하고, 활성 읽기 영역에 제목과 종료 동작을 제공하며, 배경 탭 이동과 스크롤 전이를 시험한다. 종료 시 기존 inert 상태와 초점을 복구한다. 필요한 접근성 동작을 제공할 수 없는 구형 환경은 선형 확장 보기와 닫기 링크를 사용한다. 본문 복제·이동과 iframe sandbox 변경을 요구하지 않는 구조를 우선한다. [Fullscreen 사양](https://fullscreen.spec.whatwg.org/) · [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance)

**진입·회전·복원.** 진입 전 문서의 모드 선택, 절 ID와 하위 앵커, 읽기 위치, 실행 버튼, 목차 상태를 반환 지점으로 기록한다. 내부에서 선택한 절·그래프 입력·카메라 위치는 몰입 세션의 상태다. 회전하거나 키보드가 열릴 때 같은 노드와 안정적인 절 ID로 위치를 다시 맞추며 위젯을 재초기화하지 않는다. 과거 픽셀 오프셋보다 절과 하위 앵커를 우선하고, 종료 후 실행 버튼이 보이면 초점을 되돌리며 보이지 않으면 원래 절 제목에 둔다. 종료 버튼, 브라우저의 Escape·제스처, `fullscreenchange` 또는 `popstate`는 중복 복원 없이 같은 종료 경로로 모인다. 오버레이의 명시적 닫기는 현재 이력 항목을 이 세션이 소유할 때만 되감는다. 네이티브 상태에는 별도 이력 항목을 추가하지 않는다.

**제스처 소유권.** 링크·버튼·스크롤 표·코드 선택·차트·확대 이미지·Three.js 카메라 영역에서 시작된 조작은 해당 요소가 소유한다. 트랙의 네이티브 스크롤에 두 번째 페이지 스와이프 인식기를 중첩하지 않는다. 세로 몰입 보기의 전용 탐색 영역에서는 한 손가락의 명확한 가로 이동만 페이지 명령으로 해석하고, 핀치·페이지 상하 스크롤·시스템 가장자리 제스처를 보존한다. 시각화가 활성화된 상태에서도 이전·다음 버튼이 항상 대안이다. Native Fullscreen에서 일부 모바일 브라우저는 핀치 확대를 제한할 수 있으므로, 터치 경로에서 화면 맞춤 보기를 기본 후보로 둔다. [MDN의 전체 화면 확대 제약](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API/Guide#viewport_scaling_in_mobile_browsers) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

**개별 Figure 확장.** 읽기 루트와 같은 컨트롤 계약에서 확대 대상을 `절` 또는 안정적인 Figure ID로 고를 수 있게 한다. Figure는 제목·캡션·출처·필요한 대체 설명과 조작 기능을 함께 제공한다. 문서가 이미 몰입 중이면 해당 Figure에 집중하는 보기를 같은 루트 안에서 열고, 복귀하면 원래 절과 위젯 상태를 보여준다. 독립 확대는 Figure별 탐색 과업과 정적 폴백을 확인한 후 적용한다. 기존 이미지 확대 컴포넌트나 Three.js 장면을 모두 전환하는 작업은 파일럿 범위에서 제외한다.

## 6. Design & Editorial System

### 본문과 페이지

- **제목과 스캔 순서.** 기존 frontmatter 제목을 페이지의 기본 H1으로 취급하는 방향을 제안한다. 새 글에서는 본문이 첫 절부터 시작할 수 있게 가이드한다. 기존 본문 H1은 문구와 의미를 저자와 확인한 뒤 해당 글 단위로 다룬다. 제목·부제·절·목차를 320px와 데스크톱에서 비교하고 앵커와 검색 노출을 확인한다.
- **활자 선택.** 현행 serif 제목, sans 본문, mono 메타와 종이·잉크 토큰을 기준으로 삼는다. A안은 본문 폭을 유지하고 제목과 문단·목록 간격을 조정한다. B안은 언어별 폭을 조정하면서 본문 정렬을 안정시킨다. 600/760px 대조는 첫 실험이며, 실제 폰트 로드 상태에서 줄 끝, 다시 읽는 위치, 라틴 식별자·수식 혼합 및 제목 넘침을 비교한다. `ch`는 숫자 0의 폭이므로 라틴의 근사치로 사용하고, CJK 후보는 `ic`/폰트 상대 단위나 별도 max-inline-size와 실제 샘플로 판단한다. rem 기반 확대와 unitless line-height, 문단·목록·인용의 간격은 함께 보되 한 번에 한 변수를 바꿔 영향이 드러나게 한다.
- **정렬과 보조 정보.** 공통 페이지 프레임, 읽기 폭, 넓은 블록 폭을 별도 역할로 표현한다. 현재 그리드는 사이드바 유무에 따라 문단의 시작 위치를 바꾼다. 헤더·본문의 왼쪽 정렬을 맞출지 여부는 같은 텍스트의 정렬 시안을 검토해 결정한다. 목차·보조 탐색·코드·인용·캡션은 역할에 맞게 시각 계층을 적용한다. 캡션은 그림과 가까이 두고 긴 설명은 읽을 수 있는 문장으로 유지한다.
- **언어와 읽기 설정.** URL·콘텐츠 ID의 `jp`는 유지하면서 블로그 문서 언어에 유효한 `ja`를 적용하는 안을 추천한다. `:lang(jp)`, JS의 문서 언어 참조, 대체 텍스트·폰트·번역 링크를 함께 검증하고, 다른 레이아웃은 영향 확인 후 범위를 정한다. 한국어의 `keep-all`은 혼합어·긴 토큰에서 단절과 여백을 함께 확인한다. `text-wrap: balance`는 짧은 제목 후보에만 실험한다.
- **몰입 보기의 시각 계층.** 기존 종이·잉크·강조색과 본문 활자 규모를 유지한다. ‘전체 화면’ 및 ‘닫기’는 번역된 이름이 있는 명시적 컨트롤을 쓰고, 목차와 절 진행 상황은 같은 헤더에 둔다. 컨트롤은 세로·가로에서 안전 영역 안에 유지하며, 화면이 낮거나 텍스트가 커져도 종료·탐색이 가려지지 않게 줄바꿈한다. [WCAG Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)

### 시각 자료와 콘텐츠 처리

| 독자가 할 일 | 표현과 구현 방향 | 수용 확인 |
| --- | --- | --- |
| UI의 상태나 변경점 찾기 | 일반 이미지는 본문 열에 둔다. 관련 영역만 자르고 단계를 문장이나 캡션으로 적는다. 단순 개념도는 내용이 필요한 크기만 사용하고, 내용형 SVG는 이름과 텍스트 설명을 제공한다. | 모바일에서 표시하려는 버튼이나 상태를 찾고, 이미지 없이도 변경 이유를 설명할 수 있다. |
| 복잡한 시스템 관계 읽기 | 기존 `WideFigure`를 넓은 그림의 기본 후보로 삼는다. 모바일에는 짧은 핵심 설명과 허용된 원본·상세 링크, 필요한 경우 분할 뷰 또는 키보드로 조작 가능한 국소 스크롤을 사용한다. | Chat System에서 `chat_rooms`와 `chat_room_members`의 관계를 찾아 설명한다. 확대/원본 접근과 본문 흐름을 모두 확인한다. |
| 연구 Figure나 수치 비교 | 본문에서 무엇을 비교할지 알려주고, 단위·모집단·조건·오차/누락을 해당되는 만큼 캡션이나 인접 본문에 보존한다. 원문 Figure 번호, 출처, 재사용 권리를 확인한다. 권리가 불분명하면 원문에 연결하거나 허용된 데이터로 도식을 작성한다. | 그림만으로 지지되는 주장과 저자의 해석을 확인할 수 있다. 색 이외의 표지와 텍스트 대안이 있고, 상세 수치가 필요한 글은 표·원자료로 연결한다. |
| 정확한 코드·수식·표 값 확인 | 복사 가능한 Shiki 코드, KaTeX 수식, 의미 있는 헤더가 있는 HTML 표를 우선한다. 긴 블록은 자체 폭과 스크롤을 관리하고 키보드 조작을 확인한다. 수식의 주요 변수와 관계는 본문에서 설명한다. | 코드 복사, 표 헤더와 값 대응, 키보드 초점·스크롤·빠져나오기, 수식 로드 실패 대조로 확인한다. |
| 입력을 바꿔 결과 비교 | 상호작용이 과제에 필요할 때 기존 정적 우선 패턴을 쓴다. 입력의 의미·기본 상태·텍스트 결과를 제공하고, 필요한 스크립트를 해당 경로에 한정한다. | 키보드·터치·모션 감소 상태에서 결과를 읽는다. 스크립트가 없을 때도 요점과 출처에 도달할 수 있다. |

이미지 경로 정책은 유지한다. 첫 구현은 `WideFigure` 또는 한 개의 기존 이미지 경로에서 명시적 치수 쌍과 공간 예약을 검증한다. 실제 LCP 후보는 지연 로딩 없이 요청 우선순위를 확인하고, 하단 그림은 지연 로딩과 실제 표시 폭에 맞춘 변형을 고려한다. 반복 작성 부담이 확인되면 기존 로컬 이미지 매핑이나 기존 파서에서 로컬 파일의 치수를 빌드 시 파생하는 안을 비교한다. 이 경우 대상은 `public/` 경계 안의 경로로 한정하고 네트워크 조회·기존 URL 변경 없이 처리한다. 블로그 미디어는 Git에서 계속 관리한다. R2 도입 보류의 근거와 일반 글 편집기 검토는 `docs/decisions/authoring-editor-and-media.md`에 있다. [현행 이미지 가이드](../content/public-images.md)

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

**하이브리드로 시작한다.** 정밀한 발표 자료는 외부에서 저작하고, 웹에서 먼저 읽을 논문 리뷰·학습 자료·인터랙티브 설명은 기존 MDX로 저작한다. 두 방식은 §5의 같은 읽기 뷰를 사용한다. 외부 데크의 한 슬라이드는 Figure로 한 의미 단위에 연결하거나, 여러 슬라이드를 같은 개념의 보조 자료로 둔다. 그림과 연결된 제목·설명·출처·수식·코드는 HTML에 한 번 작성한다. 넓은 데스크톱 가로 탐색, 좁은 뷰포트의 세로 읽기와 몰입 보기에서 같은 절·앵커·위젯 상태를 쓴다. 기존 `PresentationEmbed`의 독립 데크는 현재 동작을 유지한다.

1. **로컬 입력과 미리보기.** 외부 도구에서 내보낸 PDF와 순서를 지정한 SVG·이미지를 받는다. Figma Slides의 데크 내보내기는 PDF·PPTX를 지원하며, PNG·JPG·SVG는 Full seat와 편집 권한이 필요한 Design Mode에서 선택한 슬라이드·레이어에 적용할 수 있다. PDF를 다중 슬라이드 입력으로 삼고, SVG·이미지 묶음의 순서·치수는 가져오기 미리보기에서 확인한다. PPTX/Figma 원본과 편집 가능한 객체·레이어가 필요한 수정은 외부 편집 원본에서 이뤄진다. [Figma 내보내기](https://help.figma.com/hc/en-us/articles/24848334599447)
2. **파생 파일과 설명.** PDF.js 후보는 로컬에서 페이지 수·회전·표시 치수·텍스트 후보를 추출하고 썸네일을 생성한다. `numPages`·`getPage`와 페이지의 `getViewport`·`render`·`getTextContent`를 사용한다. 렌더러 출력은 기존 로컬 도구와 실제 글꼴·수식·벡터 표본으로 대조한다. 텍스트 추출 결과는 편집 보조로만 쓰고 저자가 제목·짧은 alt·긴 설명·출처와 공개할 설명 노트를 검토한다. PDF 태그·텍스트 유무만으로 읽기 순서와 수식의 의미를 판정하지 않는다. 외부 참조나 스크립트가 포함된 SVG는 거부하거나 검토된 래스터 파생본을 사용한다. [PDF.js 문서 API](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib-PDFDocumentProxy.html) · [페이지 API](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib-PDFPageProxy.html) · [WAI 복합 이미지 설명](https://www.w3.org/WAI/tutorials/images/complex/)
3. **Git 기록과 다시 가져오기.** 현재 데크 등록부에 필요해진 필드만 추가한다. 기존 `deckId`와 순서가 바뀌어도 유지할 `slideId`, 입수한 파일의 SHA-256 리비전, 페이지 번호 또는 파일 순서, 회전·치수, 썸네일·표시 경로와 MDX 절 참조가 첫 후보이다. 같은 해시는 재실행해도 중복 등록하지 않는다. 갱신은 임시 위치에서 페이지·파일 diff를 미리 보고, 추가·삭제·순서 변경으로 대응이 모호할 때 저자가 매핑을 확인한다. 승인 후 설명을 잃지 않은 상태에서 등록부와 파생 파일을 함께 반영한다. 이전 공개 참조와 복구용 리비전을 유지하고 게시 실패 시 기존 데크를 계속 제공한다.
4. **저장·공개 경계.** 파일럿은 승인된 파생 파일의 `public/decks` 경로를 재사용한다. 가져오기 경로는 로컬 파일을 입력으로 받고, 미게시 원본과 검토 전 파생물을 로컬 미리보기 경계에 둔다. `sourceReviewed`는 원본 다운로드 버튼을 표시하는 UI 조건이다. 공개 전에는 빌드 출력의 실제 파일 목록을 확인한다. R2가 별도 승인되면 공개 파생본을 기존 미디어 ADR 초안의 저장소 어댑터와 해시 경로에 연결하고, Git이 논리 ID·리비전·권리·절 매핑을 소유한다. 비공개 원본과 자격 증명은 공개 버킷·MDX에 넣지 않는다. 비용은 실제 저장량과 읽기·쓰기 요청을 기준으로 비교한다. [Cloudflare 공개 버킷](https://developers.cloudflare.com/r2/buckets/public-buckets/) · [R2 요금 기준](https://developers.cloudflare.com/r2/pricing/)
5. **읽기 비용.** 기본 페이지에는 크기가 예약된 정적 자산과 HTML을 제공한다. 현재 절 중심으로 로드하고, 목록에는 작은 썸네일을 사용한다. PDF.js는 로컬 가져오기부터 검토한다. 확대에서 벡터 충실도가 실제로 필요한 경우에만 PDF 페이지 렌더러를 해당 보기에서 요청 시 로드하는 대안을 시험한다. 개별 확대, 본문 앵커, 자료 원본 링크와 기존 검색·SEO를 유지한다.

## 7. Harness Design

- **진입점 하나.** 현재 `CLAUDE.md`의 `@AGENTS.md`를 사용한다. Claude Code의 직접 `AGENTS.md` 로딩은 버전·설정에 따라 달라지므로 현재 import가 호환 경로다. 팀 공유 문맥은 저장소 문서에 둔다. 개인 자동 메모리에는 공개 정책이나 검증 기준을 맡기지 않는다. [Codex AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md) · [Claude Code 프로젝트 지침](https://code.claude.com/docs/en/memory)
- **작업 문맥.** 예를 들어 “Chat System의 ERD를 폰에서 읽기 쉽게 해줘”라고 받으면 에이전트는 컴포넌트 참조와 UI 규칙을 열고, 모바일의 읽기 과제를 명시하고, 현재 그림·대체 텍스트·기존 `WideFigure`를 확인한다. 변경 후 모바일과 데스크톱에서 그 관계를 찾을 수 있는지, 소스·URL·이미지 요청이 보존되는지를 확인하고 증거를 남긴다.
- **실행할 수 있는 제약.** 타입·렌더·출력 링크·draft 누출·로컬 이미지 해상도·페이지 overflow처럼 실패 이유를 설명할 수 있는 규칙은 기존 검사 가까이에 둔다. 의미가 있는 alt, 인용의 해석, 독자 과제 달성은 사람에게 보여줄 근거를 수집한다. 결함의 원인이나 명확한 처방이 없으면 경고 수준에서 살핀다.
- **읽기 변경의 인수인계.** 적용한 글·경로, 승인된 절 경계와 제목 ID, 모드가 전환되는 실제 읽기 영역, 본문 동등성·포커스·검색의 확인 결과를 한 작업 기록에 남긴다. 작성 원칙은 기존 글쓰기 가이드, 허용된 태그·레이아웃은 컴포넌트 참조, 모드 선언과 키보드 계약은 UI 운영 문서에 둔다. Section을 끊는 저자의 판단과 브라우저에서의 기계적 위치 검증을 구분한다. [기존 작성 가이드](../content/writing/README.md) · [컴포넌트 참조](../content/writing/components.md) · [인수인계](../ops/change-workflow.md)
- **몰입 보기의 인수인계.** 로컬 재현 조건, 네이티브/오버레이 결과와 실패 조건, 뷰포트 전환 전후 절 ID, 종료 뒤 읽기 위치와 초점, 위젯과 탐색의 제스처 충돌을 기록한다. 선택한 시안은 본문이 한 번만 렌더되는지와 함께 평가한다. 구현 완료 후 사용자가 채팅으로 남긴 결과는 후속 작업에 반영한다. [인수인계](../ops/change-workflow.md)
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

### Adaptive Reading 파일럿의 완료 기준

백서 리뷰의 동일한 원본을 데스크톱 가로와 데스크톱 세로, 모바일 세로에서 연다. 현재 Local Chromium 관찰은 §5의 기준선이다. 아래는 구현 후 검증할 수용 조건이며 전환 기능의 검증 결과는 아니다.

| 검증 | 수용 조건 |
| --- | --- |
| 단일 원본·내용 동등성 | 정적 HTML 하나에서 도입·H2/H3·정규화한 문단 텍스트·Figure/캡션·수식·코드·각주·출처·내부 링크 목록과 순서를 추출해 모드 간 대조한다. 중복 ID·중복 본문·콘텐츠 손실이 없고, JS 비활성화·스크립트 실패에서도 본문과 필요한 링크를 읽는다. |
| 디스플레이·확대·overflow | 1440×900 데스크톱, 800px 중간, 375px 모바일, 320 CSS px reflow, 넓고 낮은 창과 좁은 내부 영역을 시험한다. 200% 텍스트 확대와 1280px 창의 400% 확대를 수동으로 검증한다. 브라우저 크기나 방향을 바꿔도 본문이 잘리지 않으며 문서 자체에 의도치 않은 가로 스크롤이 없다. 국소 스크롤은 긴 코드·표·도식 등에서 키보드로 접근하고 나갈 수 있다. [WCAG Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) · [Text Spacing](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html) |
| 키보드·터치·모션·보조기기 | Tab/Shift+Tab으로 본문·링크·입력·전환·이전/다음에 도달하며 초점이 가려지거나 잠기지 않는다. Enter/Space는 컨트롤의 기본 동작을 따른다. 방향키는 페이지 컨트롤에 초점이 있을 때만 추가할 수 있고 텍스트 입력·코드/표 스크롤·페이지 다운을 가로채지 않는다. 드래그나 스와이프의 대안 링크가 있고, 마지막에서 다음 글로 튀거나 자동 재생되지 않는다. 모션 감소에서는 부드러운 이동을 끄고, 스크린 리더에서 제목 순서·절 이동과 상태 표시를 확인한다. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Focus Not Obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html) · [WAI 조작 지침](https://www.w3.org/WAI/tutorials/carousels/) |
| 앵커·모드 변경 | 빈 hash, 한국어 인코딩 hash, 하위 H3, 각주·반환 링크, 존재하지 않는 앵커, 앞/뒤 이력을 검사한다. 예시로 백서의 두 번째 절에 직접 링크하고 가로→세로→가로, 375→1440px를 반복한다. 대상 ID·정확한 절·선택 상태와 가능한 초점이 유지되고, 수동 이동으로 이력이 쌓이지 않는다. 인쇄와 브라우저 내 찾기에서 전체 절에 도달한다. |
| 호환·성능·발견성 | 가용한 로컬 Chromium·Firefox·Safari/WebKit에서 동일 목표를 확인하고, 실행한 브라우저와 입력 조건을 함께 기록한다. 일반 글의 번들에 새 읽기 모듈이나 D3/Three.js가 추가되지 않는다. 같은 브라우저·폰트·캐시·뷰포트로 동작 전후의 요청 바이트·LCP·CLS·모드 전환과 입력 지연을 기록한다. 측정 변동을 넘는 퇴행이나 최초 전환 중 읽기 위치 이동은 원인을 해결한 뒤 진행한다. Pagefind가 마지막 절까지 찾아 기존 앵커로 이동하는지, 피드·SEO·sitemap과 공개 필터, 기존 프레젠테이션 iframe·키보드가 유지되는지 확인한다. [Web Vitals](https://web.dev/articles/vitals) |
| 독자 과업 | 같은 텍스트를 가로/세로 순서를 바꿔 읽고 백서의 원래 요약 찾기, 2025–2026년에 달라진 한 가지 확인, 저자의 Context 해석 찾아 출처 보기, 중간에 모드를 바꿔 이어 읽기를 수행한다. 완료·이탈·잘못 찾은 절·빈 공간과 탐색 부담을 적는다. 저자의 선호와 관찰 결과를 구분하고, 과업 수행이 어려운 글은 세로 방식을 유지한다. |

### 몰입형 프레젠테이션의 로컬 검증

§8의 동일 본문과 앵커 검사는 몰입 보기를 포함한다. 같은 백서 리뷰에서 두 번째 절의 문단을 읽다가 몰입 모드로 들어가고, 다음 절·목차·진행 상태를 사용한 후 닫는다. 제스처 검증에는 KOSSDA 수식, Chat System ERD, 코드와 간단한 그래프 조작을 덧붙인다. Three.js를 실제 도입할 때 같은 시나리오에 카메라와 WebGL 실패 상태를 추가한다.

| 환경 | 확인할 시나리오 |
| --- | --- |
| 로컬 Chrome·Safari·Firefox | 가용한 브라우저에서 클릭·키보드 진입, 네이티브 경로, 요청 거절 시 오버레이 폴백, Escape·종료 버튼과 상태 복원을 확인한다. 브라우저 확대, 창 리사이즈, Tab/Shift+Tab을 검사한다. |
| 뷰포트 에뮬레이션·자동 검사 | 좁은 세로, 낮은 가로, 컨테이너 축소에서 같은 절 ID와 위젯 상태를 유지한다. API 없음·거절·성공 이벤트를 나누어 종료와 복원 경로를 확인한다. 합성 포인터 입력으로 스와이프·그래프 조작의 중복 처리 여부를 확인한다. |

- **진입·종료.** 들어가면 호출한 절 또는 Figure가 보인다. 요청 미지원·거절·중복 이벤트에서도 본문을 잃지 않고, 렌더된 읽기 루트와 위젯은 모드별로 추가 생성되지 않는다. 명시적 닫기, 전체 화면 종료 이벤트, 오버레이에서의 브라우저 뒤로 가기 후 입력 초점·기존 절과 앵커·읽기 위치·전환 전 목차 상태가 복원된다. 스크롤이나 이력의 변화는 실제 한 번의 종료에 대응한다.
- **뷰포트 전환·확대.** 세로에서 가로로 바뀌는 뷰포트와 낮아진 읽기 영역을 재현해 같은 절과 선택값을 유지하는지 확인한다. 브라우저 확대와 320 CSS px 상당의 리플로우에서 글·수식·코드와 종료·이전·다음·목차에 도달할 수 있다. [WCAG Orientation](https://www.w3.org/WAI/WCAG22/Understanding/orientation.html) · [WCAG Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)
- **제스처·포커스.** 페이지 스와이프는 한 절만 이동하고, 수직 스크롤·핀치·텍스트 선택·표와 코드의 가로 스크롤·그래프 드래그·카메라 조작은 절을 바꾸지 않는다. 취소된 포인터 입력은 조작을 확정하지 않는다. 버튼·키보드로 동일 이동이 가능하고, 제목·상태는 화면 읽기 프로그램에서 한 번씩 전달된다. 모션 감소에서 전환 효과를 끄고, 보기에 초점이 갇히거나 배경으로 새는지 확인한다. [WCAG Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) · [WAI Dialog Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
- **검증 증거.** 상태·앵커·소유 루트·단일 DOM·제스처의 판정은 자동화한다. 구현 완료 결과에는 로컬 브라우저와 자동 검사에서 재현한 결과를 적는다. 이후 사용자가 채팅에 공유한 검증 결과는 후속 수정의 근거로 삼는다.

### 프레젠테이션 가져오기와 저작 도구의 검증

| 범위 | 수용 조건과 기록할 증거 |
| --- | --- |
| 가져오기·갱신 | Paper Project에서 적은 수의 대표 페이지를 선정하고 30쪽 메타데이터, 선택 페이지·회전·치수·썸네일·출처를 확인한다. PDF에 페이지를 삽입·이동한 공개 가능한 사본으로 같은 해시 재시도, 잘못된 입력, 중단, 순서 변경, 이전 리비전 복구를 재현한다. 페이지 번호가 바뀌어도 `slideId`·앵커·기존 노트가 맞는 내용을 가리킨다. SVG·이미지는 기존 표본으로 경로·순서·검토 전 파일 제외를 확인한다. `deck:validate`와 빌드 후 공개 파일·기존 임베드를 확인한다. |
| 원본 재현과 반응형 읽기 | 같은 폭의 승인된 PDF 렌더와 게시 Figure를 비교해 한국어 줄바꿈, 열·정렬, 소수점·수식, 색과 잘림을 본다. §8의 가로·세로·몰입 전환을 적용하고, 좁은 폭에서도 독자가 4쪽의 요점과 출처를 HTML에서 찾은 뒤 원본을 확대할 수 있어야 한다. 코드·수식·그래프와 대안 설명의 DOM·검색·키보드 탐색을 검증한다. 기본 글에 가져오기 의존성이 섞이거나 초기에 전체 데크가 전송되는지 요청 목록과 바이트로 확인한다. |
| 제작 과업 비교 | 저자가 평소 쓰는 도구와 작업 순서를 기준으로 삼는다. 같은 승인 자료로 4쪽의 세 열·정렬·한국어 라벨·출처를 만들고, 별도 기술 절에서 수식·코드와 값이 바뀌는 그래프를 배치한다. 제목과 객체 위치를 고치고 페이지 순서를 바꿔 게시본까지 갱신한다. 같은 글꼴·자산을 사용해 저작/수정/게시 시간, 수동 단계와 오류·복구, 원본과 결과 화면, 재사용과 편집 편의, 라이선스·필요 기능을 기록한다. 저자가 기준 도구와 필수 품질을 정하고, A+MDX와 후보별로 실제 수행한 결과를 남긴다. |

전용 편집기 구현 승인에는 같은 과업에서 기존 도구에 준하는 디자인 품질·수정 편의가 입증되거나, 웹용 수식·코드·데이터 상호작용 저작에 명확한 추가 가치가 입증되어야 한다. B는 MDX 직접 저작 대비 반복 작업과 오류를 줄이고 §6의 왕복 계약을 지킬 때 범위를 정한다. C는 외부 도구와 가져오기 흐름으로 해결되지 않는 반복 정밀 작업이 확인되고, 조판·좌표·도형·게시 결과와 유지비를 저자가 수용할 때 검토한다. 이번 확인은 기존 파일과 검증기에 한정되어 제작 과업 비교 결과는 비어 있다.

## 9. Implementation Roadmap

| 순서 | 범위와 의존성 | 완료 조건 |
| --- | --- | --- |
| **P0 · 기준선과 범위 정리** | 현재 작업 트리의 공개 대상과 기존 변경의 소유자를 확인한다. 커밋/작업 트리 검증 차이를 보존하고, 진행할 구현 diff와 데이터 정리를 분리한다. 기존 UI 문서·예산 설명의 현행화를 함께 준비한다. | 기존 실패와 이후 변경의 실패를 구분할 수 있다. 대표 경로, 브라우저 조건, 실행 명령, 적용할 문서 위치가 기록된다. 커밋 아카이브에서의 정상 검사를 다시 비교할 수 있다. |
| **P1 · 읽기 시안과 공통 계약** | P0 표본으로 실제 폰트의 A/B, 제목·정렬, 백서 리뷰의 세로·가로·몰입 시안을 함께 본다. 같은 읽기 뷰에서 외부 슬라이드와 HTML 설명의 배치를 비교한다. 저자가 절 경계, 적용 대상을 선택한다. | 세 언어의 헤더·본문·목차, 적응형·몰입 모드의 적용 범위, 가져오기 파일럿 표본을 정한다. UI 문서에 기준을 반영한다. 일본어 태그 수정은 CSS·언어 제안·`hreflang`을 대조한다. |
| **P2 · 적응형 리뷰와 가져오기 파일럿** | P1 선택 후 로컬 프리뷰에서 백서 리뷰의 세로·가로·몰입 보기를 구현하고, 별도로 외부 데크 하나를 같은 읽기 구조에 연결한다. 동일 읽기 루트의 진입·종료·복원을 확인한다. Chat System ERD·KOSSDA 수식·CLIP/VLM 코드로 블록을 추가 검증한다. | §8의 단일 원본·두 배치·몰입·리플로우·키보드와 가져오기·재가져오기 조건을 검증한다. `blog:validate`, `deck:validate`, 빌드, 경로·SEO·링크·검색·예산의 신규 실패가 없고, 작성·참조 문서가 기능과 일치한다. |
| **P3 · 회귀 확인과 공개 적용** | P2의 로컬 브라우저와 자동 검사 기준을 통과한 뒤 공개 승인된 글과 데크 파생본만 게시 후보로 둔다. `academicReviews` 실데이터는 공개 승인 후 교차 검증한다. 학습 자료로 범위를 옮기면서 기존 경로와 데크 임베드 호환을 확인한다. | 네이티브/오버레이 분기·뷰포트 전환·읽기 복원과 데크 리비전·권리 검토 결과가 있다. 회귀를 기존 또는 작은 추가 검사로 포착하고 다른 도구 세션에서 근거를 이어받는다. |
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

기준 커밋에 위 변경만 적용한 복사본에서 `blog:validate`, `build`, `routes:validate`, `seo:validate`, `search:validate`, `links:validate`가 통과했다. 이전 빌드의 HTML 경로 302개와 언어별 색인 수가 유지됐다. 일본어 색인 18개는 `jp`에서 `ja`로 바뀌었다. 로컬 Chromium에서 세 언어 게시글의 문서 언어·검색 필터와 일본어 글꼴 우선순위를 점검했다. `/jp/search/?q=Frontier`에서 일본어 백서 리뷰가 검색됐다. `astro check`의 기존 오류 14개는 파일·위치·오류 코드가 모두 같았다. 제목·본문 폭과 적응형 읽기 시안은 저자 검토 대상이다.

## 10. Trade-offs & Open Decisions

| 사용자 결정 | 권고와 비용 | 에이전트가 결정할 수 있는 일 |
| --- | --- | --- |
| 본문 우선 목표와 시안 | 현행 정체성을 기준으로 제목 위계부터 정리하고, 실제 폰트 확보 뒤 언어별 폭 시안을 선택한다. 폭을 줄이면 시선 이동이 줄 가능성이 있고 페이지 길이가 늘어난다. 정렬을 바꾸면 사이드바가 있는 글에서도 시작점이 달라진다. | 대표 글·CSS 후보·브라우저 샘플링과 명백한 버그의 범위를 정하고 근거를 제시한다. |
| 가로 읽기 적용과 절 경계 | 공개 백서 리뷰 하나를 로컬 파일럿으로 선택한다. 현재 H2를 기본 경계로 사용하고, 도입·근거·해석을 나눌 필요가 있는 곳은 시안을 보고 판단한다. 초기에는 한 절씩 보이도록 하고, 긴 절 때문에 생기는 이동·여백 비용을 세로 모드와 비교한다. | 실제 읽기 프레임의 폭·높이·확대 상태에서 임계값 후보를 재현하고, 제목과 ID가 보존되는 구현 방식을 검증한다. |
| 몰입 진입의 기본과 탐색 버튼 배치 | 네이티브 지원만으로 모바일 확대를 판단하기 어렵다. 터치 입력에서 화면 맞춤 경로를 우선하고, 네이티브 진입은 기능 지원과 사용자 선택을 기준으로 한다. 같은 루트 오버레이는 위젯 상태를 보존하고, 포커스·스크롤·이력 관리 비용이 든다. | 브라우저 지원과 요청 결과를 구분해 기록하고, 잘리지 않는 종료·목차·진행 표시를 제시한다. 로컬 브라우저의 확대와 복원 결과로 기본 경로를 제시한다. |
| 첫 편집 대상과 수정 범위 | ERD 표현, Astra 제목 처리, 글 유형별 편집 메모를 소규모로 검토한다. 제목과 그림 역할의 변경은 저자의 선택을 먼저 받는다. 과거 수치나 글의 주장은 당시 맥락을 남긴다. | 비공개 초안을 공개 후보에서 제외하고, 주장·출처·예시의 개선점을 줄 단위로 작성한다. |
| 미디어·수식 투자 | 현재 경로에서 치수·상세 보기부터 해결한다. KaTeX 스타일 의존의 우선순위는 실제 글 빈도와 저자의 오프라인 읽기 필요로 정한다. 로컬 제공을 검토할 경우 자산·라이선스·CSP·버전 동기화 비용을 함께 본다. R2/에디터는 이미지 게시 비용과 저장소 성장의 근거를 따로 검토한 후 결정한다. | 동일 리소스의 변형·용량·디코딩·공간 예약 효과를 측정하고 기존 매핑과 비교한다. |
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
- **Adaptive Reading Architecture.** Astro 정적 콘텐츠·부분 상호작용, 웹 플랫폼 레이아웃, 프레젠테이션과 인터랙티브 글 사례를 검토했다. 구현 근거와 적용 한계는 §5에 있다. [Astro MDX](https://docs.astro.build/en/guides/integrations-guide/mdx/) · [Content Collections](https://docs.astro.build/en/guides/content-collections/) · [Scroll Snap](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll_snap) · [Container Queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries) · [reveal.js](https://revealjs.com/scroll-view/) · [Slidev](https://sli.dev/guide/) · [Distill](https://distill.pub/2020/communicating-with-interactive-articles/) · [D3](https://d3js.org/what-is-d3) · [Three.js](https://threejs.org/manual/) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- **Immersive Presentation.** 플랫폼 계약·호환 데이터·접근성 지침을 확인했다. 로컬 수용 조건은 §8에 있다. [Fullscreen Standard](https://fullscreen.spec.whatwg.org/) · [Fullscreen API](https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API) · [Screen Orientation](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Orientation_API) · [VisualViewport](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport) · [showModal](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal) · [Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) · [History API](https://developer.mozilla.org/en-US/docs/Web/API/History_API/Working_with_the_History_API) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- **Presentation Authoring · 2026-12-06.** 제품 문서의 저작·가져오기 범위와 라이선스 조건이다. 실제 제작 품질과 효율은 §8의 과업으로 검증한다. [Figma Slides Design Mode](https://help.figma.com/hc/en-us/articles/25423848723863) · [Export](https://help.figma.com/hc/en-us/articles/24848334599447) · [Components](https://help.figma.com/hc/en-us/articles/30630178611991) · [Tiptap Editor](https://tiptap.dev/docs/editor/getting-started/overview) · [Math](https://tiptap.dev/docs/editor/extensions/nodes/mathematics) · [Tiptap 라이선스와 요금](https://tiptap.dev/feature-comparison) · [BlockNote](https://www.blocknotejs.org/docs) · [BlockNote 라이선스](https://www.blocknotejs.org/pricing) · [tldraw Snap](https://tldraw.dev/sdk-features/snapping) · [tldraw 라이선스 키](https://tldraw.dev/sdk-features/license-key) · [PDF.js](https://mozilla.github.io/pdf.js/) · [Slidev 내보내기](https://sli.dev/guide/exporting)
