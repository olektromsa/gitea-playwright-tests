# AI-assisted test generation (`/test-gen`)

A Claude Code slash command that takes a Gitea feature name and goes from "what does this feature do" to running Playwright tests, with a human checkpoint in the middle.

```
/test-gen labels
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
   └─ 6. Report                   Automation column in the cases file, line in RUNS.md
```

## Files

| File | Role |
|---|---|
| `.claude/commands/test-gen.md` | Orchestrator: steps, checkpoint, verification |
| `.claude/agents/gather.md` | Collects facts only; unconfirmed things go to `openQuestions` |
| `.claude/agents/case-writer.md` | Writes cases from confirmed facts, keeps numbering, marks existing coverage |
| `.claude/agents/automator.md` | Writes and runs the tests, reports possible product bugs |
| `.claude/test-gen/rules.md` | Rules for cases, coverage and code style shared by all steps |
| `test-cases/<feature>.md` | Generated cases with links to the tests that automate them |
| `test-cases/RUNS.md` | One line per run |

## Design decisions

- **Facts before cases.** `gather` checks the swagger contract against the running instance. Cases may only expect behaviour a source confirms; anything unclear becomes an open question for a human.
- **A contract mismatch is a finding, not a test to "fix".** When Gitea behaves differently from its documented contract, the test keeps the documented expectation and is marked `test.fail()` with the observed behaviour. The suite stays green, and the difference stays visible in the code and the report. If Gitea fixes it, Playwright reports the test as "unexpectedly passed".
- **Human in the loop.** Nothing is automated before the operator approves the case list, and nothing is committed by the agent.
- **The orchestrator does not trust subagent reports.** It runs typecheck and the new specs itself before reporting.
- **One code style.** The automator reuses the existing services, page objects and fixtures and follows `rules.md`, so generated code looks like the rest of the project.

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

## Running it

Requirements: [Claude Code](https://docs.claude.com/en/docs/claude-code), Node 22, a running Gitea.

```bash
docker compose up -d gitea
npm ci && npx playwright install chromium
cp .env.example .env
claude
> /test-gen milestones
```

Review the diff and the cases file, then commit.
