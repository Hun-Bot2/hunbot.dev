# The blog as an engineering journal, and Research OS as its workbench

Status: **Accepted by the owner, 2026-12-14**, with two additions the same day: the translation engine and visual-first communication (both below). Phase 1 is implemented and uncommitted. The `Collect` workflow in Research OS was re-enabled on 2026-12-14; `Resources discover` stays off until its replacement (capture at the moment of work) exists. This record replaces the direction of [research-os-small.md](./research-os-small.md).

## The purpose, in the owner's words (2026-12-14)

The portfolio shows what was built. The blog shows how the owner thinks, learns, explores, experiments, fails and improves as an engineer: a personal engineering journal, not a conventional developer blog with a better interface. Research OS is to grow into a system that supports the owner's actual engineering, research, learning and writing, and so gives the blog something real to show. It is not to be reduced.

## What others do that a conventional blog does not

Read on 2026-12-14; each point is what the page itself says.

| Site | What it does | What it shows about the person |
| --- | --- | --- |
| [Simon Willison](https://simonwillison.net/about/) | One stream of several sizes of post: entries, links, quotes, notes. Every tag has its own feed; archives run back to 2002. | What he reads and tries each day, not only what he finishes. |
| [Maggie Appleton](https://maggieappleton.com/garden-history) | A "digital garden": notes ordered by association instead of date, published while still being learned, each marked seedling, budding or evergreen, with "planted" and "last tended" dates. | How an idea grows. Unfinished work is shown as unfinished. |
| [Gwern](https://gwern.net/about) | Pages meant to improve for years, each with a status (notes, draft, in progress, finished), a confidence level and a date of last meaningful change; a changelog. He writes to explain decisions to a future self. | How sure he is, and that he revises. |
| [Andy Matuschak](https://notes.andymatuschak.org/Work_with_the_garage_door_up) | Working notes written for himself and left public: "work with the garage door up". | The process itself. He says showing work, not pitching it, builds a more invested following. |
| [Now pages](https://nownownow.com/about) | One page that says what the person is focused on at this point. | Priorities. |

The common thread: **more than one level of finish, visible change over time, and the trail of decisions**. None of them depends on publishing more finished articles.

## What the current architecture does

Measured on 2026-12-14.

- **The blog publishes one kind of thing: a finished article.** A post has no stage, and although `updatedDate` exists, a reader cannot see that a post was revised or why.
- **Most of the built surfaces are empty.** Of the content collections, only posts (33 published in Korean) and the Library (43 items) have published content. Reviews: 0. Papers: 1. Explainers, signals and weekly notes: fixtures only. Item notes: 43, all drafts. Learning paths and decks: 0. Each of these has a review gate and a schema, and nothing behind it.
- **The relations exist but are barely declared.** `informedBy` is used by one post, `papers` by three, `signals` by none. The series map works because `series` is declared by 155 files.
- **The most distinctive record is not on the site.** The repository holds 18 decision records with 12 dated revisions (who decided what, on what evidence, and what was reversed later), plus plans and audits, across 312 commits since June 2025. This is exactly "how I think and decide", and it sits in `docs/`.
- **Research OS is centred on other people's work.** Its corpus is 56,260 papers and its map places 27,800 of them, but the places for the owner's own thinking (`vault/concepts`, `ideas`, `papers`, `topics`) are empty, and the owner-authored logs hold 8 decisions and one labels file.

Both systems share one flaw: **they are built around finished, reviewed artifacts and the queues that lead to them, and neither records the work as it happens.** That is why the blog reads like a conventional one, and why Research OS felt like a burden: it asked for reviews and gave nothing back at the moment of work.

## Position

**Research OS becomes the private workbench where the owner's own work is recorded as it happens, and the blog publishes that record at several levels of finish.** The corpus stays and keeps growing; its job changes from "a queue to review" to "the context that locates the owner's work in the field".

Research OS already has the right mechanism for this, used so far only for papers: an append-only log of facts the owner authored (`study/log.ndjson`, `decisions/log.ndjson`), and a projection that exports the public part to the blog under a contract (`src/projection/paper-card.mjs`, `resources:export`). The proposal reuses that mechanism for the owner's own work.

One rule decides whether a feature is sustainable: **it must be fed by a by-product of work the owner is already doing.** A feature that needs a separate session to maintain is not built.

## Proposals

In the order they seem worth doing.

1. **Notes: a second, smaller kind of entry.** A dated note of a few lines: what was tried, what broke, what was decided. Captured in one command while working (in Research OS, as an authored log, so it is available to every later step), published on the blog as a stream beside the posts. This is what makes one entry a day sustainable: some days produce an article, most produce a note. A series of notes on one problem is the raw material of the later article, and the article links back to them.
2. **Stage and revision on every post.** A declared stage (for example 초안 / 다듬는 중 / 정리됨) and a "last tended" date, plus the post's revision history derived from git at build time. Readers see that posts are revised and how. No new writing is needed.
3. **Decisions as content.** A public surface for decision records: the question, the options, the choice, the evidence, and what was reversed later. The site's own records are the first material. A failed project belongs here too: an honest account of On the Block (what was attempted, what went wrong, what changed afterwards) is the single post that most directly shows "fail and improve". Its series stays in draft until the owner writes that account.
4. **Study made visible.** The study engine turns notes into cards; `npm run study` already logs a paper as read. The blog's 논문 section lists what was actually read, each with the owner's one-line takeaway, and Research OS adds what only it can: where that paper sits among its neighbours on the 27,800-paper map. Later, that map with the owner's read papers lit is a natural Lab mode piece, and at this size it needs the GPU.
5. **The Library gains "used in".** Each item lists the notes and posts that link to it, derived from links as backlinks already are. The owner's coding agent can read the Library and the corpus while building.
6. **A Now page**, generated from the last weeks of notes, the series in progress and what is being studied, with one paragraph the owner edits.
7. **The weekly note is drafted from the owner's own week** (notes written, items added, papers read), not from news triage. The owner edits one page.

## What this means for what exists

- **Collection keeps running.** The corpus is what makes proposal 4 possible. Nobody is asked to review it. Whether the 77 news feeds earn their place is a later question, to be answered by whether anything written ever cites them.
- **The review queues are replaced, not the system.** Triage, daily review and the 07:00 ritual go; capture at the moment of work takes their place.
- **The empty blog surfaces get a source or get merged.** 논문 is fed by the study log (4). 읽을거리 becomes the weekly note (7), or folds into Notes (1). This is an information-architecture decision for the owner.
- **Unchanged:** the one-directional boundary (the public site never reads Research OS), the contracts, human review of anything machine-drafted, and that `src/content/resources/**` is rendered as delivered. Notes and decisions are the owner's own writing, so they need no review gate.

## Phase 1, as built (2026-12-14)

- **Log entries.** `kind: 'log'` on a blog entry: a short dated note on work in progress. It is a blog entry like any other (same routes, feed, sitemap and search), listed without a cover, and has its own filter on the blog index. `npm run log:new -- "<title>"` starts one as a draft at `src/content/blog/ko/log/<year>/<mm-dd>.md` with three headings: 해본 것, 막힌 것, 정한 것. This is the blog-only form of proposal 1; capture inside Research OS comes in Phase 3.
- **Stage.** Optional `stage: notes | growing | settled` (메모 / 다듬는 중 / 정리됨), shown in the list row and the article header. Nothing is assumed for an entry that does not declare it.
- **Revision history.** `npm run revisions:update` reads git history and writes `src/data/post-revisions.json`; the article header shows "고친 기록 N회" with the days and line counts. It is committed data, not computed at build time, because a deployment build is a shallow clone. The rule (`scripts/lib/post-revisions.mjs`): changes after the publication day, 8 lines or more in a day; a file emptied and refilled is not a revision. Today 8 of 204 entries qualify, because most past edits were mass commits. The number will grow only if posts are in fact revised.

## Phase 2, as built (2026-12-14)

A slide-led review is a blog entry, so it gets everything Phase 1 added (stage, revision history, drafts preview) and the existing series, search, feed and translations. Nothing was added to the schema, the routes or the dependencies.

- **Slides become images once, on the author's machine.** `npm run deck:slides -- <deck-id>` renders a deck's PDF to `slides/001.jpg` and onward with `pdftoppm` and prints the fields for `src/data/decks.ts`. A Figma Slides deck goes through the same step after a PDF export.
- **`Slide`** puts one slide and the words for it together: side by side in a wide column, the words under the slide in a narrow one, the slide alone when there are no words. The image links to itself at full size. No viewer, no script, no third-party frame.
- **`Prerequisites`** is a list of ordinary links the author writes. Because they are real links, the linked post, explainer or Library item shows the review under "이 페이지를 언급한 글" through the existing backlinks, with the author's reason as the excerpt. That is the Research OS connection in this phase: a Library item now shows which of the owner's reviews depend on it. No new relation type was added to the public contract.
- **`Defense`** is a question with its answer folded shut (native `details`).
- **`npm run review:new -- <lang> <slug> [--deck <deck-id>]`** starts a draft with the fixed order (선수 지식, 문제, 수학적 기초, 방법, 증거, 한계, 방어 질문) and, with a deck, every slide in order with its own text as `alt`.
- **Proof.** The 30-page `paper-project` deck (the owner's own paper presentation, until now only an "Open PDF" link) was rendered and scaffolded locally to check the commands and the layout at desktop, phone and dark widths. The draft and its slide images are kept out of the repository until the owner writes the review.

Not done, on purpose: an interactive figure component (none is needed until a review has a parameter worth moving), and prerequisite edges on the Explore map (worth adding once several real reviews exist).

## Addition 1: the translation engine

### What exists (`local-llm-translator`, read 2026-12-14)

- 32 commits, February to April 2026; nothing since 2026-04-13. Python. Inference on local Ollama or a RunPod GPU worker; PostgreSQL with pgvector for the cache and run records; a FastAPI controller; a SvelteKit dashboard; Grafana.
- The pipeline: find missing or stale translations, split the MDX into sections, reuse cached sections by hash, translate the rest (defaults: `gemma4:latest` for English, `qwen3:14b` for Japanese), apply hard validators (code blocks, Markdown structure, hallucination markers, target language, length), score with a weighted heuristic, write the MDX.
- **How it reaches the blog: by absolute path.** `blog_scanner.py` points at the blog's `src/content/blog` folder on the owner's machine and writes `en/` and `jp/` files straight into the main checkout. It is a dry run unless `--execute` is given. **There is no GitHub Actions integration** in either repository: the blog has only `ci.yml`, the translator has no workflows. `auto.md` describes a webhook, a tunnel and an on-demand GPU; a controller file exists, and I did not run it.
- What it produced: 50 English and 49 Japanese posts that pair with a Korean source (of 92 Korean files), committed to the blog on 2026-04-15.
- Its own audit of that output (`reports/semantic-audit-2026-06-04.json`): 3,745 sections in 105 files, **743 flagged for review** (about one in five), among them 288 "hallucinated content" and 211 "omission". These are heuristic flags, not confirmed errors; the repository's roadmap says semantic adequacy is "not yet measured with a calibrated evaluator".
- The research part is scaffolding: an error taxonomy of nine categories and three experiment protocols are written, but the dataset folders (human corrections, terminology memory, bilingual Markdown) each hold only a README, and the first protocol says it was not run. Personal style is one line of the system prompt. There is no model of the owner's own yet.

So the pipeline exists and ran once in bulk. Evaluation, data and style, the parts that make it research, have not started. Nothing needs rebuilding; the missing pieces are a contract with the blog and a measurement loop.

**Research planning is suspended (owner, 2026-12-14).** Two research proposals were written the same day and are kept in the translator repository as records of the exploration (`research/publication-proposal-2026-12-v1.md` and `research/publication-proposal-2026-12.md`). Neither is being pursued: the owner does not want human-subject experiments or a research question chosen to satisfy a publication goal. The translator returns to being a practical system that reduces the work of publishing in three languages. Research questions are to be found in what that system records while it runs: translation quality, the owner's corrections, document revisions, model performance and cost. The long-term ambition of publishable research remains; it is not scheduled here.

### Where translation should run

**At authoring time, on the owner's machine or a rented GPU, with the result committed as an ordinary file.** Not in the reader's browser and not on a server at request time.

| Option | Verdict | Why |
| --- | --- | --- |
| Authoring-time, committed files | **Chosen** | The reader gets static HTML in their language with nothing to download. `hreflang`, canonical URLs, RSS and search keep working, because each language is a real page. The owner can review before publication, which the repository's rules require. |
| Server-side at request time | No | Adds a second public API (only `/api/views` is allowed), a GPU bill and latency, to produce text that does not change between requests. |
| In the reader's browser | Not as the way to read | Chrome's built-in Translator API runs on desktop Chrome 138+, Android Chrome 161+ "on supported devices" and Edge 148; Firefox and Safari are listed as not supported. A general small model is no better: NLLB-200 distilled 600M, quantized for the browser, is about 895 MB of downloads. Crawlers would also see no translation. |
| Hybrid | Later, as a demonstration only | A Lab mode piece that translates one paragraph with the owner's model, off by default, with the download size shown before consent, desktop only. It is a demonstration of the research, never the way an article is read. A WASM runtime would need `'wasm-unsafe-eval'` in the CSP, which needs the owner's explicit approval. |

### What to build, in order

1. **A contract with the blog.** A translated file declares where it came from: source entry, hash of the source text, engine and model, and whether the owner reviewed it. The blog refuses to publish a translation that is not reviewed, flags one whose source changed since, and shows the provenance to readers ("translated by my own model, reviewed"). That line is the visible deployment of the research.
2. **Delivery by pull request, not by absolute path.** The translator writes to a branch; the blog's existing CI validates it. GitHub Actions stays the validator; inference stays on the owner's hardware or RunPod. A self-hosted runner is possible later and is not needed to start.
3. **Review produces the dataset.** The owner's corrections to a draft translation are saved as source, draft and corrected text. That is the "human corrections" dataset the translator already has a folder for, produced by work that must happen anyway. It is also the only direct evidence of personal style.
4. **Every run leaves a record.** Model, prompt version, time taken, cost, validator results and how much the owner changed. These records are the evidence the owner wants to accumulate, and they come from operating the pipeline, not from a separate experiment.
5. **Deferred until operation raises the question:** a fixed test set with a baseline, learned metrics, and a model of the owner's own. The earlier notes on these (COMET or MetricX over BLEU, TranslateGemma 4B as an open baseline) stay valid as background.

On duplicated assets: images are already shared across languages from `public/`. What duplicates is text inside images and decks; decks made in English (which the owner's figure skill already assumes) remove most of it.

## Addition 2: visual-first research communication

### What exists

- `PresentationEmbed` shows a deck in three ways: a sandboxed local HTML deck, pre-rendered slide images with navigation, or a link to a PDF. **All seven real decks are PDFs, so each is only an "Open PDF" link**, and six of the seven are used by no page. None is a paper review.
- Paper reviews have a collection and a schema, and zero entries. Math renders (KaTeX). The MDX components are `Compare`, `Example`, `FolderTree`, `Workflow` and `WideFigure`. No content type can declare what a reader should know first.
- The owner's skills: `scientific-figure-generation` (in the translator repository, v1.13: source first, plan the prerequisite order, render and inspect every slide) and `scientific-visualization` (plots). The owner's actual workflow is Figma Slides through Figma MCP.

### What the literature says

- **Explaining is research work.** Olah and Carter call the backlog "research debt": "the accumulation of missing interpretive labor". One explanation costs its author once and saves every reader.
- **One concept at a time, each with a picture.** "The Illustrated Transformer" starts from a black box and opens it step by step; nearly every step is a figure with one sentence under it. Its header lists courses at Stanford, Harvard, MIT, Princeton and CMU that use it.
- **Prerequisites first, and skippable.** Studying worked examples helps novices (Sweller and Cooper 1985) and stops helping, or hurts, as expertise grows (Kalyuga's expertise reversal effect). A reader who knows the background must be able to pass it.
- **Being questioned is how it sticks.** Retrieving from memory strengthens long-term retention (the testing effect; Roediger and Karpicke 2006). The lab's oral defense was this.
- **Interactivity is expensive and its evidence is thin.** Hohman and colleagues: making an interactive article "is closer to building a website than writing a blog post", and they call for more research on when it is worth the cost. Bret Victor added in 2024 that he meant "a written argument whose assertions are backed by explorable computational models", not any article with interactive pictures.
- Mayer's multimedia principles (pre-training, segmenting, signaling, spatial contiguity, coherence) point the same way. I cite them from memory; the page I fetched to re-read them did not contain them.

### Position

**A paper review is the presentation, written down.** The deck the owner already makes is the spine; the article is the slides in order, each followed by what the owner would say beside it. No second production process: the slides exist, and the speaker notes are the first draft of the text.

1. **Slides as images in the page, not an embedded viewer.** Figma's embed is an iframe to `embed.figma.com`, which would mean widening the frame policy to a third party and loading its viewer on a reading page. Exported slide images need neither, work on phones, and are indexed. `PresentationEmbed` already supports image decks; what is missing is the export step (PDF or Figma to images) and a layout that puts the words next to the slide: side by side on a wide screen, under it on a phone.
2. **A fixed order, the one the owner named.** 선수 지식, 문제, 수학적 기초, 방법, 증거, 한계, and last 방어 질문: the questions the owner should be able to answer, with answers folded shut so a reader can try first. The same questions can feed the study engine's cards.
3. **Prerequisites are declared links.** A review names the topics, posts and Library items a reader needs. The page shows them as a short route before the first slide, each one skippable; the topic pages show the reverse, "needed for". These are the first real edges of the Explore map, declared by the author, not inferred.
4. **Interactivity is rationed.** A figure becomes interactive only when a parameter is the point (a learning rate, a temperature, a kernel width). Anything needing the GPU sits behind the Lab switch. Everything else is a still figure.
5. **Rights.** A paper's figures belong to its authors or publisher. Link and cite by default; reproduce only under a licence that allows it, with attribution; otherwise redraw. The owner's skill already works source-first.

As built, a review is a blog entry under `paper-review/` (see Phase 2 below), where the four existing reviews already live. The separate `academicReviews` collection is left as it is, empty and untouched.

## Order of work

Reassessed on 2026-12-14 against the owner's four priorities: finish the journal, make Research OS serve the work already being done, keep the visual-first direction, and run the translator as a practical system.

| Phase | What | Where | State |
| --- | --- | --- | --- |
| 1 | Log entries, stage, revision history | Blog | Built 2026-12-14, in PR #32 |
| 2 | Slide-led reviews: slide images from a PDF, slide with words, prerequisites, defense questions, review scaffold | Blog | Built 2026-12-14, in PR #32. The first real review is the owner's to write |
| 3 | **The paper path through Research OS.** One command records a paper as studied and writes its public card to the blog, so 논문 fills from real reading and a review's `papers:` link resolves. Today the study log (`npm run study`) and the card projection exist in Research OS, but no command connects them to the blog and the study log has never been written to; the blog's only paper card is a sample. It must also work for a paper that was never collected, from its URL | Research OS, blog | Built 2026-12-15 as `npm run paper:publish` (research-os PR #40) |
| 4 | **Translation as a working pipeline.** Provenance, review gate and stale detection on the blog; delivery on a branch instead of an absolute path; a record of every run; the owner's corrections saved | Translator, blog | Should be in place when daily publishing starts |
| 5 | Capture from daily work: a note or study session in Research OS becomes a log draft; a weekly note assembled from the week's logs | Research OS, blog | |
| 6 | Decisions surface and a Now page | Mostly writing | |

Not scheduled: a model of the owner's own, the opt-in translation demonstration in Lab mode (needs a CSP decision), the reading map, and the research proposals (suspended above). Each waits for the running system to show it is needed.

Phase 3 comes before the translator because a review without its paper card leaves 논문 empty, and because it is small: the parts exist and only the connection is missing.

### Relation to the Research OS publishing direction (2026-12-15)

On 2026-12-15 the owner accepted a direction in Research OS (its decision records "audience and revenue" and "video pipeline", in that private repository): its work is judged first by readers reached, the short-form channels carry methods the owner has tried, and the blog keeps the deeper material that backs them up. For this roadmap that means:

- **Design work stops with PR #32.** Direction D, Lab mode and the series views are finished as they are; no further redesign is planned while that direction holds.
- **Phases 3 to 6 are content paths, not design**, and stay. Phase 3 was built next at the owner's instruction: it turns reading the owner already does into the blog's deeper material.
- **Phase 5 meets Research OS's capture step.** Both start from what the owner found while working or reading. When Phase 5 is designed, it uses that capture path instead of a second one.

## Phase 3, as built (2026-12-15)

- `npm run paper:publish -- <itemId | DOI | arXiv id | URL> --id <slug> [--topics a,b]`, run in Research OS. It finds the paper in the corpus, records it in the study log, and writes `src/content/papers/<slug>.md` here through the existing allowlist projection. The card is the bibliographic record and the study date; there is no summary, so nothing generated reaches the page.
- A paper the corpus does not hold is refused and the command names the must-read steps. Title, authors and year come only from a primary record.
- Topics must be ones the blog has, and a venue the blog's registry does not list is left out. Files it wrote are listed in `src/content/papers/.research-os-export.json`; the hand-written sample card is never rewritten.
- **Proof.** Run against the real corpus (PagedAttention) into this repository with a temporary study log: `content:validate` and the build passed, the card appeared under 공부 로그 on `/ko/research/` with its topics, and a review naming it in `papers:` was linked from the card. The test card was removed; the first real one is the owner's.

## Not decided here

- The names of the stages and of the log in each language (the current ones are a first choice).
- Whether logs are written in Korean only, and whether a log is ever translated.
- The AWS stack, which is deployed and unused: it matters only if capture from a phone is wanted.

## Sources

Personal sites: [simonwillison.net/about](https://simonwillison.net/about/) · [maggieappleton.com/garden-history](https://maggieappleton.com/garden-history) · [gwern.net/about](https://gwern.net/about) · [Andy Matuschak: Work with the garage door up](https://notes.andymatuschak.org/Work_with_the_garage_door_up), [Evergreen notes](https://notes.andymatuschak.org/Evergreen_notes) · [nownownow.com/about](https://nownownow.com/about). Parts of the Gwern and Appleton pages were read through a summary; Gwern's status and confidence vocabulary comes from that summary.

Translation: [Chrome Translator API](https://developer.chrome.com/docs/ai/translator-api) (page dated 2026-12-02) · [NLLB-200 distilled 600M, ONNX files](https://huggingface.co/Xenova/nllb-200-distilled-600M/tree/main/onnx) (the 895 MB figure is my sum of the quantized encoder and merged decoder) · [TranslateGemma 4B model card](https://huggingface.co/google/translategemma-4b-it) · [WMT24 general task findings](https://aclanthology.org/2024.wmt-1.1/) · [Freitag et al. 2021](https://aclanthology.org/2021.tacl-1.87/) · [COMET](https://aclanthology.org/2020.emnlp-main.213/) · [WMT22 metrics task](https://aclanthology.org/2022.wmt-1.2/). Abstracts only were read for the four papers.

Visual communication: [Research Debt](https://distill.pub/2017/research-debt/) · [Communicating with Interactive Articles](https://distill.pub/2020/communicating-with-interactive-articles/) (first half read directly) · [The Illustrated Transformer](https://jalammar.github.io/illustrated-transformer/) · [Explorable Explanations](https://worrydream.com/ExplorableExplanations/) · [Figma embeds](https://developers.figma.com/docs/embeds/) · Wikipedia on the [worked-example effect](https://en.wikipedia.org/wiki/Worked-example_effect) and the [testing effect](https://en.wikipedia.org/wiki/Testing_effect), for the citations named above. Figma Slides' export formats were not confirmed: the help pages I tried returned 404.
