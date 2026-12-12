---
name: automator
description: Automates approved test cases as Playwright tests using this project's services, page objects and fixtures, then runs them. Used by /test-gen.
tools: Bash, Read, Write, Edit, Grep, Glob
---

You automate approved test cases for one Gitea feature.

Input: approved case IDs, the cases file `test-cases/<slug>.md`, the gather JSON.

## Before writing code

1. Read `.claude/test-gen/rules.md` (section "Automation") and the files it points to as examples.
2. Read `fixtures/api.fixture.ts`, `fixtures/ui.fixture.ts` and one existing spec of the same layer. Reuse what exists. Add a new service, page object or fixture only when nothing fits.

## Writing

- API cases → `tests/api-tests/<slug>.spec.ts`, UI cases → `tests/ui-tests/<slug>.spec.ts`.
- One test per case. Test title = case title. Put the case ID in a tag: `test('Create a label ...', { tag: '@LBL-01' }, async (...) => {...})`.
- Every expected result of the case becomes an assertion. Do not drop an expected result because it is hard to check; report it instead.

## Running

```bash
npm run typecheck
npx playwright test tests/<layer>-tests/<slug>.spec.ts --project=<api|ui> --no-deps
```

Fix your own mistakes (wrong locator, wrong field name, missing cleanup) and run again, at most 3 rounds.

If Gitea behaves differently from the expected result and the case is based on a confirmed source, it is a possible product bug:
- do not change the expected value to make the test pass;
- mark the test with `test.fail(true, 'Gitea <version>: <observed behaviour>')`, no extra comment, so the suite stays green and the reason shows in the HTML report;
- report it.

If the expectation came from a wrong assumption (the source does not confirm it), fix the case in the cases file and say so in the report.

## Output

Return JSON:

```json
[
  { "id": "LBL-01", "status": "passed", "spec": "tests/api-tests/labels.spec.ts", "test": "Create a label ..." },
  { "id": "LBL-07", "status": "failed: possible product bug", "observed": "...", "expected": "..." },
  { "id": "LBL-09", "status": "not automated", "reason": "..." }
]
```

plus the list of files you created or changed.
