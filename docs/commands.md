# 명령어 모음

자주 쓰는 명령을 하는 일 기준으로 모았다. 모두 저장소 루트에서 Node 24로 실행한다(`nvm use`). 각 명령의 배경과 세부 절차는 링크한 문서에 있다. 전체 목록은 `package.json`의 `scripts`가 기준이다.

## 글쓰기

| 하려는 일 | 명령 | 결과 |
| --- | --- | --- |
| 새 글 시작 | `npm run post:new -- ko study/my-post` | 빈 MDX와 미리보기 경로 |
| 짧은 작업 기록 | `npm run log:new -- "제목"` | `ko/log/<연도>/<월-일>.md` 초안 (해본 것 · 막힌 것 · 정한 것) |
| 논문 리뷰 시작 | `npm run review:new -- ko <slug> --deck <deck-id>` | `ko/paper-review/<slug>.mdx` 초안. 절 순서와 슬라이드가 들어 있다. `--deck`은 생략할 수 있다 |
| 발표 PDF를 슬라이드 이미지로 | `npm run deck:slides -- <deck-id>` | PDF 옆 `slides/001.jpg…`. 출력된 세 필드를 `src/data/decks.ts`에 넣는다. `pdftoppm`(poppler) 필요 |
| 공개할 슬라이드만 골라 미리보기 | `npm run deck:preview -- <pdf> <page-map.json> [이전 manifest]` | 고른 쪽만 임시 폴더에 렌더링하고 manifest를 만든다. 저장소에는 쓰지 않는다 |
| 논문·출처 링크 정리 | `npm run dev` 후 `/__drafts/sources/` | DOI·URL과 관련 글을 넣으면 글 앞에 붙일 MDX를 만든다 |
| 라이브러리 자료에 내 메모 | `npm run note:new -- <item-id>` | 그 자료의 메모 초안 |
| 미리보기 | `npm run dev` 후 `/__drafts/` | 초안 목록과 글별 미리보기 |
| 고친 기록 갱신 | `npm run revisions:update` | `src/data/post-revisions.json`. 발행한 글을 고쳐 커밋한 뒤 실행하고 함께 커밋한다 |
| 표지·시리즈 점검 | `npm run post:audit` | 표지와 시리즈 이름·순서 차이 |
| 주간 운영 보고 미리보기 | `npm run report:preview` | 합성 데이터로 메일 제목과 본문을 터미널에 표시 ([보고 설계](plans/2026-12-05-blog-reporting-agent.md)) |

절차: [글 작성](content/writing/README.md) · 태그와 필드: [작성 참조](content/writing/components.md) · 발표 자료: [PresentationEmbed](features/presentation-embed.md)

## 공개 전 확인

| 바꾼 것 | 명령 |
| --- | --- |
| 글의 메타데이터나 본문 | `npm run blog:validate` 그리고 `npm run build` |
| 콘텐츠 전반(글, 리뷰, 라이브러리, 발표 자료) | `npm run content:validate` |
| 경로, 메타데이터, 링크 | `npm run build` 후 `npm run routes:validate`, `npm run seo:validate`, `npm run links:validate` |
| 화면 구성 | `npm run ui:validate`, `npm run homepage:validate`, `npm run blog:listing:validate`, `npm run library-page:validate` |
| 검색 | `npm run search:validate` (빌드 후) |
| 이미지와 정적 파일 | `npm run perf:budget` |
| API, 조회수, CSP | `npm run product:validate`, `npm run views:validate`, `npm run csp:validate` |
| 테스트가 있는 도우미 | `npm test` |

`npm run preview`는 Vercel 어댑터에서 동작하지 않는다. 빌드 결과를 직접 보려면 `dist/client`를 정적 서버로 띄운다(`python3 -m http.server 4321 --directory dist/client`). 이때 조회수 API는 응답하지 않는다.

## Research OS (별도 저장소)

`research-os` 저장소에서 실행한다. 블로그는 그 결과 파일만 받는다.

| 하려는 일 | 명령 |
| --- | --- |
| 쓸모 있는 링크를 바로 공개 자료로 | `npm run resources:add -- --public --why "쓸모 한 줄" <url>` |
| 비공개로만 남기기 | `npm run resources:add -- --private <url>` |
| 공개 자료를 블로그로 내보내기 | `npm run resources:export` (`-- --dry-run`으로 미리 확인) |
| 오래된 받은 편지함 비우기 | `npm run resources:expire` |
| 읽은 논문 기록만 | `npm run study -- <itemId>` |
| 공부한 논문을 블로그 논문 페이지에 | `npm run paper:publish -- <itemId·DOI·arXiv id·주소> --id <slug> [--topics a,b] [--dry-run]` (공부 기록도 남는다. 리뷰 글에는 `papers: [<slug>]`) |
| 영상 왕복 시험용 합성 클립 만들기 | `npm run edit:clips` |
| 영상 초안 타임라인 만들기 (Final Cut Pro용 FCPXML) | `npm run edit:draft -- --out draft.fcpxml [--title "…"] <클립…>` (자세히: research-os `OWNER-GUIDE.md` §3.10) |
| Final Cut Pro에서 고친 부분 기록 | `npm run edit:diff -- <초안.fcpxml> <내보낸.fcpxml(d)> [--note "왜 고쳤는지"]` (기록은 커밋되지 않는 `data/edit-roundtrip/`) |
| 저장소 점검 | `npm run check` |

매일 수집(`Collect`)은 GitHub Actions에서 돈다. 자료 자동 발굴(`Resources discover`)은 꺼 둔 상태다. 배경: [research-os-small](decisions/research-os-small.md), [engineering-journal](decisions/engineering-journal.md).

## 번역기 (별도 저장소)

`local-llm-translator` 저장소의 README에 있는 명령이다. 2026-12-14 작업에서는 실행하지 않았고, 블로그와의 연결 방식은 로드맵 4단계에서 바뀔 예정이다.

| 하려는 일 | 명령 |
| --- | --- |
| 번역이 필요한 글 확인(쓰기 없음) | `./venv/bin/python scripts/translate_changed.py --langs en jp` |
| 한 편만 실제 번역 | `./venv/bin/python scripts/translate_changed.py --langs en --local --only <파일 이름> --limit 1 --execute` |
| 기존 번역 평가 | `./venv/bin/python scripts/evaluate_translations.py --langs en jp` |

`--execute`를 주면 블로그의 `en/`·`jp/` 파일을 직접 쓴다. 번역 결과는 공개 전에 직접 검토한다.
