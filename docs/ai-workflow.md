# AI-assisted test generation (`/test-gen`)

A Claude Code slash command that takes a Gitea feature name and goes from "what does this feature do" to running Playwright tests, with a human checkpoint in the middle. An optional second stage walks the cases in a live Gitea and lets an independent judge decide from screenshots whether each expected result is really there.

```
/test-gen labels
/test-gen milestones --live-verify                  # full flow + live check
/test-gen milestones --verify-only MLS-36,MLS-37    # live check of existing cases only
```

## Flow

```
/test-gen <feature>
   │
   ├─ 0. Preconditions: Gitea is up, setup project ran (.auth/ has session + token)
   │
   ├─ 1. gather (subagent)        swagger.v1.json + live API + UI pages + existing tests
   │                              → JSON: endpoints, UI pages, rules, coverage, open questions
   │
   ├─ 2. case-writer (subagent)   JSON + rules.md → test-cases/<feature>.md
   │
   ├─ 3. Operator checkpoint      table of cases, operator picks what to automate
   │
   ├─ 4. automator (subagent)     cases → services / page objects / specs, runs them
   │                              possible product bugs → test.fail(), never a weaker assertion
   │
   ├─ 5. Verify                   orchestrator re-runs typecheck and the new specs itself
   │
   ├─ 6. Report                   Automation column in the cases file, line in RUNS.md
   │
   └─ 7. Live check (optional: --live-verify, or alone with --verify-only <IDs>)
        │
        ├─ live-verify (subagent)  walks each case in the browser through Playwright MCP,
        │                          own test repo, one screenshot per expected result
        │                          → test-cases/evidence/<feature>/<ID>-<n>.png + captions
        │
        ├─ evidence check          orchestrator checks that every PNG exists and is valid
        │
        ├─ judge (subagent)        sees only the case text + screenshots + captions
        │                          → proven / not proven / insufficient evidence per result
        │
        └─ record                  Live check column + Live check section in the cases file
```

## Files

| File | Role |
|---|---|
| `.claude/commands/test-gen.md` | Orchestrator: steps, checkpoint, verification |
| `.claude/agents/gather.md` | Collects facts only; unconfirmed things go to `openQuestions` |
| `.claude/agents/case-writer.md` | Writes cases from confirmed facts, keeps numbering, marks existing coverage |
| `.claude/agents/automator.md` | Writes and runs the tests, reports possible product bugs |
| `.claude/agents/live-verify.md` | Walks cases in the live Gitea through Playwright MCP, saves screenshots, never decides pass/fail |
| `.claude/agents/judge.md` | Decides per expected result from the case text and screenshots only; its only tool is Read |
| `.claude/test-gen/rules.md` | Rules for cases, coverage and code style shared by all steps |
| `.mcp.json` | Public Playwright MCP server (`@playwright/mcp`, pinned version), no secrets |
| `.claude/test-gen/playwright-mcp.json` | MCP browser settings: headless, isolated, `en-US`, signed in from `.auth/qa_user.json` |
| `test-cases/<feature>.md` | Generated cases with links to the tests that automate them and the live check verdicts |
| `test-cases/evidence/<feature>/` | Screenshots from the live check |
| `test-cases/RUNS.md` | One line per run |

## Design decisions

- **Facts before cases.** `gather` checks the swagger contract against the running instance. Cases may only expect behaviour a source confirms; anything unclear becomes an open question for a human.
- **A contract mismatch is a finding, not a test to "fix".** When Gitea behaves differently from its documented contract, the test keeps the documented expectation and is marked `test.fail()` with the observed behaviour. The suite stays green, and the difference stays visible in the code and the report. If Gitea fixes it, Playwright reports the test as "unexpectedly passed".
- **Human in the loop.** Nothing is automated before the operator approves the case list, and nothing is committed by the agent.
- **The orchestrator does not trust subagent reports.** It runs typecheck and the new specs itself before reporting.
- **One code style.** The automator reuses the existing services, page objects and fixtures and follows `rules.md`, so generated code looks like the rest of the project.
- **Evidence over claims.** A green test proves what its assertions check, and an agent's "done" proves nothing. The live check produces something a person can open: a screenshot per expected result, kept next to the case.
- **The one who runs is not the one who judges.** `live-verify` collects evidence and is told not to decide anything. `judge` gets only the case text and the screenshots, not the walkthrough, the automator report or the test code, and its only tool is Read. It cannot be talked into a verdict by the other agent's reasoning; captions only tell it where to look.
- **"Insufficient evidence" is a valid answer.** A PATCH status code cannot be seen in a browser, so the judge says so instead of trusting curl output it never saw. Evidence must be rendered by Gitea itself: `live-verify` may not run scripts in the page or build its own pages.
- **The orchestrator checks the files.** Old screenshots of the cases are deleted before the run, and every screenshot in the report must exist and be a PNG before the judge sees it.

## Example run: labels (Gitea 28.4.0)

| Step | Result |
|---|---|
| gather | 11 API operations, 2 UI pages, 18 confirmed rules, 7 open questions |
| case-writer | 22 cases: 20 API, 2 UI ([test-cases/labels.md](../test-cases/labels.md)) |
| automator | 22 automated: `tests/api-tests/labels.spec.ts`, `tests/ui-tests/labels.spec.ts`, new `LabelService`, `IssueService`, `LabelsPage`, `tempIssue` fixture |
| verify | typecheck OK, full suite green on a fresh Gitea, stable on repeat |

Possible product bugs found (API vs documented contract / web form):

| Case | Expected | Observed on 28.4.0 |
|---|---|---|
| LBL-07 | 51-character label name is rejected (web form limit is 50) | API returns 201 and stores it |
| LBL-09 | PATCH with an empty name is rejected | API returns 200 and saves an empty name |
| LBL-11 | DELETE of a missing label returns 404 (swagger) | API returns 204 |

## Second run: milestones

38 cases (35 API, 3 UI). At the checkpoint the operator excluded 4 low-value cases that only recorded current behaviour, asked to check only the date part of `due_on` so the test does not depend on the server time zone, and asked to keep the permission assertions strict. Result: 34 automated, including the first permission tests in the project (read-only collaborator and non-collaborator get 403), and 5 possible product bugs:

| Case | Expected | Observed on 28.4.0 |
|---|---|---|
| MLS-08 | Empty or missing title is rejected | 201, milestone with an empty title |
| MLS-09 | 51-character title is rejected (web form limit is 50) | 201 |
| MLS-12 | Unknown `state` on create is rejected | 201, open milestone |
| MLS-18 | Unknown `state` on edit is rejected | 200, ignored |
| MLS-35 | Editing an issue to a missing milestone is a 4xx | 500 `milestone does not exist` |

## Live check trial: milestones

Step 7 on six milestone cases: the three UI cases and three API cases with a visible effect. `live-verify` created a public repository `lv-milestones-<suffix>`, walked the cases in a headless Chrome through Playwright MCP, saved 17 screenshots (920 KB, [test-cases/evidence/milestones/](../test-cases/evidence/milestones/)) and deleted the repository. The orchestrator checked that all 17 files exist and are PNGs before the judge saw them.

| Case | Expected results | Proven | Insufficient evidence | Not proven | Case verdict |
|---|---|---|---|---|---|
| MLS-36 Create through the form (UI) | 4 | 3 | 1 | 0 | insufficient evidence |
| MLS-37 Edit through the form (UI) | 3 | 3 | 0 | 0 | proven |
| MLS-38 Delete from the list (UI) | 3 | 2 | 1 | 0 | insufficient evidence |
| MLS-16 Close a milestone (API) | 2 | 1 | 1 | 0 | insufficient evidence |
| MLS-29 Issue assigned to a milestone (API) | 2 | 1 | 1 | 0 | insufficient evidence |
| MLS-35 Missing milestone on issue edit (API) | 2 | 1 | 1 | 0 | insufficient evidence |

Nothing was `not proven`: every behaviour the judge could see matched the case. What the judge refused to accept, and why:

- **Status codes** (MLS-16 PATCH 200, MLS-29 POST 201, MLS-35 PATCH 500, MLS-38 GET 404). The browser shows the body, not the status, and a later GET of the resource is not the response of the PATCH or POST. `live-verify` reported the statuses it saw with curl, but the judge never gets that report, by design.
- **What only the caption claimed** (MLS-36: the title links to `/milestone/{id}`). The caption gave the URL from the page snapshot; the picture did not show it, so the judge did not count it.
- **Which URL a JSON page belongs to.** A headless screenshot has no address bar. For MLS-38 the body `{"message":"not found"}` alone could belong to any URL.

The automated tests for these cases pass (MLS-35 as an expected `test.fail()`), so there was no conflict between the tests and the evidence. The trial shows where screenshots work well (flash messages, lists with counters, field values) and where an API status needs another kind of evidence, for example a saved HAR or response log reviewed the same way.

How the trial ran: this Claude Code session started before `.mcp.json` existed, so its `mcp__playwright__*` tools were not loaded. `live-verify` ran as a general-purpose subagent with `.claude/agents/live-verify.md` as its instructions and called the same Playwright MCP server (same version and config) over its HTTP transport. `judge` ran as the real `judge` agent type, with Read as its only tool. In a new session both run as defined, through `/test-gen milestones --verify-only <IDs>`.

## Running it

Requirements: [Claude Code](https://docs.claude.com/en/docs/claude-code), Node 22, a running Gitea.

```bash
docker compose up -d gitea
npm ci && npx playwright install chromium
cp .env.example .env
claude
> /test-gen milestones
```

For the live check, Claude Code asks once to approve the `playwright` server from `.mcp.json` (or approve it in `/mcp`). The first start downloads `@playwright/mcp` with npx; it uses the installed Google Chrome.

Review the diff and the cases file, then commit.
