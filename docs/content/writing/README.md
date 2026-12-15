# 블로그 글 작성

## 새 글 쓰기

Node 24에서 `npm run post:new -- ko study/my-post`를 실행하면 빈 MDX 파일과 미리보기 경로를 얻는다. 원하는 위치에 Markdown이나 MDX 파일을 직접 만들어도 된다. `npm run dev`로 실행하고 `/__drafts/`에서 글을 연다. frontmatter 없이도 본문 레이아웃을 확인할 수 있다.

### 로그: 짧은 작업 기록

글 한 편이 안 되는 날에는 로그를 남긴다. `npm run log:new -- "제목"`은 `src/content/blog/ko/log/<연도>/<월-일>.md`를 초안으로 만들고, 해본 것 · 막힌 것 · 정한 것 세 제목을 넣어 둔다. 필요 없는 제목은 지운다. 로그도 글과 같은 경로, RSS, 검색에 들어가며 목록에서는 커버 없이 `LOG`로 표시된다. 발행하려면 `description`을 채우고 `draft: true`를 지운다.

- `kind: 'log'`: 로그임을 선언한다. 생략하면 일반 글이다.
- `stage: notes | growing | settled`: 글의 상태(메모 / 다듬는 중 / 정리됨). 선택 사항이며 어떤 글에나 쓸 수 있다. 선언한 글만 목록과 글 머리에 표시된다.
- 고친 기록: 발행한 뒤 본문을 고쳐 커밋했다면 `npm run revisions:update`를 실행하고 `src/data/post-revisions.json`을 함께 커밋한다. 글 머리에 고친 날과 바뀐 줄 수가 나온다. 배경은 [engineering-journal](../../decisions/engineering-journal.md).

글의 내용을 먼저 적는다. 비교, 넓은 그림, 폴더 트리가 필요한 구간에서 [MDX 태그](components.md)를 사용한다. 블로그 라우트가 제목, 본문 폭, 시리즈 연결, 오른쪽 읽기 영역을 구성한다.

### 논문 리뷰: 슬라이드 중심

논문 리뷰는 이미 만든 발표 자료를 글로 옮긴 것이다. 슬라이드가 순서를 정하고, 각 슬라이드 옆에 발표에서 할 말을 쓴다.

```bash
# 1. 발표 PDF를 public/decks/<deck-id>/에 두고 src/data/decks.ts에 항목을 추가한 뒤
npm run deck:slides -- <deck-id>      # PDF를 슬라이드 이미지로 만든다 (poppler의 pdftoppm 필요)
# 2. 출력된 세 필드(type, pdfPageCount, slides)를 decks.ts의 해당 항목에 넣는다
npm run review:new -- ko <slug> --deck <deck-id>
```

`review:new`는 `src/content/blog/<lang>/paper-review/<slug>.mdx`를 초안으로 만든다. 절의 순서는 선수 지식, 문제, 수학적 기초, 방법, 증거, 한계, 방어 질문이다. `--deck`을 주면 모든 슬라이드가 순서대로 들어가고, PDF에 글자가 있으면 그 글자가 `alt`가 된다. 슬라이드를 맞는 절 아래로 옮기고 태그 사이에 설명을 쓴다. `--deck` 없이도 쓸 수 있다.

- 선수 지식은 `Prerequisites` 안의 링크 목록이다. 블로그 글, 읽을거리, 라이브러리 자료 페이지(`/ko/library/item/<id>/`)를 가리키면 그 페이지에 이 리뷰가 표시된다.
- 다루는 논문은 `papers: [<id>]`에 적는다. 카드가 없으면 research-os에서 `npm run paper:publish -- <DOI·arXiv id> --id <id>`로 만든다. 공부 기록도 함께 남고, 논문 페이지의 카드가 이 리뷰로 이어진다.
- Figma Slides에서는 PDF로 내보낸 뒤 같은 절차를 따른다. 이미지를 직접 내보냈다면 `slides/001.jpg`처럼 번호를 붙여 두고 2번부터 진행한다.
- 슬라이드 이미지는 그대로 공개된다. 커밋 전에 한 번 훑어본다. 다른 논문의 그림은 라이선스가 허용할 때만 싣고 출처를 적는다.

## 출처부터 정리하기

`npm run dev`로 실행한 뒤 [초안 목록](/__drafts/)에서 **논문·출처 링크 작성**을 연다. DOI나 URL을 한 줄에 하나씩 붙여넣고, 관련 블로그 글은 제목으로 검색해 추가한다. **MDX 만들기**를 누르고 결과를 검토한 뒤 글 앞에 붙여넣는다. Codex나 Claude로 글을 이어 쓸 때는 이 링크 목록과 자료별로 인용할 내용을 함께 넘긴다.

제목 없는 DOI만 Crossref에 조회한다. 조회할 수 없으면 원래 링크를 사용하고 확인할 줄을 표시한다. 일반 URL은 도메인을 표시하며 `제목 | URL` 형식으로 이름을 지정할 수 있다. 작성 도구는 개발 서버에서만 열리고 파일 저장은 편집기에서 한다.

## 표지와 시리즈 지정

- 이미지가 있으면 `heroImage: /images/my-cover.webp`를 사용한다. 상세 페이지, 목록과 내부 읽기 노드가 해당 이미지를 우선한다.
- 기하학 썸네일은 글의 frontmatter에서 `editorial.motif`로 선택한다. 글 목록과 이어 읽기 노드에 표시된다. 둘 다 지정하지 않은 글은 목록에서 공통 기본 이미지를 사용한다.
- 시리즈는 기존 `series` 이름과 `seriesOrder`를 사용한다. 이어 읽기에는 같은 언어의 공개 회차를 순서대로 표시하며, 회차가 화면 밖에 이어지면 그래프를 잡아 좌우로 이동할 수 있다. `editorial.relatedPosts`는 시리즈 밖의 관련 글을 명시할 때 사용한다.
- 외부 자료는 `editorial.references` 또는 본문 출처 링크에 적는다. 링크를 선택한 근거는 본문이나 설명에 남긴다.

지원 값과 예시는 [컴포넌트 및 메타데이터](components.md)에서 확인할 수 있다.

## 공개 전 확인

`title`, `description`, `pubDate`를 작성하고 글, 링크, 이미지, 시리즈 순서를 검토한다. 그다음 공개할 시점에 `draft: true`를 해제한다. `npm run post:audit`로 표지와 시리즈 상태를 확인하고, `npm run blog:validate`와 `npm run build`를 실행한다. [콘텐츠 검토 흐름](../workflow.md)에 번역과 비공개 자료 기준이 있다.
