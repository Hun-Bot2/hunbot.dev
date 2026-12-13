# Research OS, small: three loops instead of one pipeline

Status: **Superseded in direction by [engineering-journal.md](./engineering-journal.md), 2026-12-14.** The owner's intent is to grow Research OS, not to reduce it; the "What stops" section below went beyond what was asked and is withdrawn. The measurements in "What was found" stand. What was done under this record: the `Collect` and `Resources discover` workflows were disabled on GitHub on 2026-12-14 (`Collect` was re-enabled the same day at the owner's word; `Resources discover` is still off), and one-step `resources:add` and inbox expiry were written but not committed.

## What was found

Measured on 2026-12-13 in the local `research-os` clone (branch `docs/digest-mcp-design`, last commit 2026-11-06).

| | Built | Used |
| --- | --- | --- |
| Intake | 99 sources (77 daily news feeds, 21 paper venues), 56,260 items, 392,723 ledger events | |
| News and paper review | A review app with ranking, SNS drafting, a paper map, a memory graph | 8 decisions in total, all in one six-minute session on 2026-09-27; one SNS post |
| Library candidates | Daily discovery, at most 40 new items a day, with taste ranking | 61 items reviewed by hand, 49 made public, 43 on the blog. The discovery inbox holds 818 items in the local clone and 1,509 on `main`, where discovery kept running; none has been decided |
| Online path | AWS stack deployed 2026-09-23 with a placeholder handler; an MCP server on Cloudflare designed | Not used |

Code commits: 105 in September, 34 in October, 5 in November.

The pattern is the same in every row. The system was built to take material in, and every item it takes in asks the owner for a decision later. Intake ran at dozens to thousands of items a day; decisions ran at about zero. The one path that reached readers is the one where the owner picked items by hand because they were useful at that moment: the Library.

This is not a discipline problem. A queue that grows faster than one person can empty it turns into a debt, and the usual response to a debt that cannot be paid is to stop opening it. Organising in advance also pays back less than it feels like it will: in a field study of 345 people and 85,000 retrievals, those who filed email into folders found things no better than those who did not, while search did help (Whittaker et al., CHI 2011).

The comparison the owner made is fair and points the same way. [heisenberg.kr](https://heisenberg.kr/) publishes about an article a day, written by many graduate-level editors with listed affiliations, across seven fields, with a paid tier. One person cannot match that breadth or volume and does not need to: what a single-author blog has that a staffed publication does not is the record of actually building and learning something. Research OS should serve that record, not produce a news product beside it.

## Position

Research OS stops being a pipeline that collects and waits for review. It becomes three small loops, each started by something the owner is already doing, each ending in the blog. Nothing in any loop waits in a queue.

1. **Library loop: capture at the moment of use.** When a tool, repo or site proves useful during development, it is added then, with the one line on why, and published in the same step. `npm run resources:add` and `npm run resources:export` already do most of this; what is missing is deciding at capture instead of in a later review. Daily discovery is switched off. If discovery is wanted at all, it is a weekly list of ten that expires after two weeks whether or not it was read: a list that empties itself cannot become a debt.
2. **Study loop: notes to cards.** This is the study engine already under way (`docs/study-engine/` on `feat/study-engine-phase0`): study notes in MDX become Anki cards. Research OS contributes one thing, the `studiedAt` log for a paper that was actually read. The 56,260 collected papers stay on disk as an archive to search when a question comes up. They are not a reading list.
3. **Writing loop: one post a day.** The source of a post is what was built or studied that day. A post declares what it grew out of (`series`, `informedBy`, `papers`, links to Library items), and the blog already derives the series map, the backlinks and the lineage from those declarations. Research OS does nothing at writing time.

Rules that keep the burden down:

- **No new categories.** The Library's seven areas are the only taxonomy. Tags are optional and never required.
- **One decision, at capture.** An item is public, private or not added. There is no "review later" state.
- **Anything undecided expires.** No list carries over from one week to the next.
- **The Library is for use, by the owner and by the owner's coding agent.** It proved its worth during AI-assisted development, so the agent should be able to consult it: a local skill that reads the approved list answers "is there something in my Library for this?" while coding. This needs no server and no public endpoint.

## What stops

- Track B news collection (77 daily feeds) and SNS drafting. Eight decisions in three months is the measurement.
- The daily Library discovery inbox. The 818 undecided items are archived, not reviewed.
- The MCP server on Cloudflare and the AI Research Digest. Both add a surface to maintain before the loops above have run for a month.
- The AWS online path. If the September stack is still deployed it is a public, billable endpoint with nothing behind it, and should be taken down.

Paper venue collection (Track A) can keep its monthly run or stop; either way nobody is asked to review it.

## What to do, in order

1. **Blocked.** Check whether the AWS stack from 2026-09-23 (`ResearchOsOnlineStack`, `ap-northeast-2`) is still deployed, and remove it if so. The local AWS session had expired on 2026-12-14, so this was not checked.
2. **Done 2026-12-14.** The `Collect` and `Resources discover` workflows are disabled on GitHub. Both had still been running every day. `gh workflow enable <name>` restores them; the workflow files are unchanged. `Probe sources` runs only by hand and was left alone.
3. **Done 2026-12-14, not yet committed.** All 70 inbox files on `main` (1,509 undecided items, more than the 818 in the stale local clone) are stamped `expiredAt`. From now on an inbox file also leaves the queue by itself after 14 days. Nothing was deleted, and an expired item can still be published by id.
4. **Done 2026-12-14, not yet committed.** `npm run resources:add -- --public --why "<one line>" <url>` enriches and publishes in one step; `npm run resources:export` then writes the public items to the blog.
5. Open. Write the local skill that lets the coding agent read the approved Library.
6. Open. After a month of daily posts, look at what was actually used and decide whether weekly discovery is worth adding back.

Steps 3 and 4 are in the `research-os` worktree `.claude/worktrees/small` (branch `feat/research-os-small`, from `main`), with tests; its `docs/decisions/resources.md` carries the amendment.

The blog needs no change for any of this. Its contracts (`contracts/research-os/`, `contracts/public-artifact/`) and the rule that `src/content/resources/**` is rendered as delivered stand as they are.

## Sources

- Whittaker, Matthews, Cerruti, Badenes and Tang, "Am I wasting my time organizing email? A study of email refinding", CHI 2011, 3449-3458 ([IBM Research](https://research.ibm.com/publications/am-i-wasting-my-time-organizing-email-a-study-of-email-refinding)). The study is about email; applying it to a research queue is this record's inference.
- [heisenberg.kr](https://heisenberg.kr/), front page read 2026-12-13.
- The `research-os` repository's own records: `docs/decisions/resources.md`, `collection-and-publishing.md`, `mcp-server.md`.
