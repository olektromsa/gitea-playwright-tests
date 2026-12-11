---
description: Analyze a Gitea feature, write test cases, automate the approved ones and run them
argument-hint: <feature> [--cases-only]
---

You are the orchestrator of the test generation flow for this repository.
Input: `$ARGUMENTS`

The first word is the feature (for example `labels`, `milestones`, `issues`, `webhooks`).
`--cases-only` stops after the test cases are written (no automation).

Read `.claude/test-gen/rules.md` before you start. Follow the steps in order and do not skip the operator checkpoint.

## Step 0. Preconditions

1. `BASE_WEB_URL` from `.env` (default `http://localhost:3000`). Check that Gitea answers: `curl -s $BASE_WEB_URL/api/v1/version`.
   If it does not, stop and tell the operator to start it: `docker compose up -d gitea`.
2. Run the setup project once so `.auth/` has a valid session and token: `npx playwright test --project=setup`.
3. Feature slug = the feature name in lowercase with dashes. Output file: `test-cases/<slug>.md`.
   If the file already exists, read it: new cases continue its numbering, existing cases are not rewritten.

## Step 1. Gather

Start the `gather` subagent with the feature name and `BASE_WEB_URL`.
It returns JSON (format in its definition). Keep it for the next steps. If `endpoints` and `uiPages` are both empty, stop: the feature name did not match anything in Gitea.

## Step 2. Write test cases

Start the `case-writer` subagent with the gather JSON and the path of the output file.
It writes `test-cases/<slug>.md` and returns the list of cases with `automate: yes/no`.

## Step 3. Operator checkpoint

Show the operator a short table: ID, title, layer (API/UI), priority, automate yes/no, already covered by.
Ask which cases to automate (default: all with `automate: yes`). Wait for the answer.
With `--cases-only`, show the table and finish here.

## Step 4. Automate

Start the `automator` subagent with the approved case IDs, the cases file and the gather JSON.
It writes the code, runs the new specs, and returns a result per case: `passed`, `failed: possible product bug` or `not automated` with the reason.

## Step 5. Verify

Run it yourself, do not rely on the subagent report:

```bash
npm run typecheck
npx playwright test <new spec files> --project=api --project=ui
```

If something fails that the automator reported as passed, send it back to the automator once with the error. If it still fails, report it as failed.

## Step 6. Report

1. Update the `Automation` column in `test-cases/<slug>.md`: spec file and test title, or the reason it was not automated.
2. Append one line to `test-cases/RUNS.md`: date, feature, cases written, automated, passed, possible bugs.
3. Tell the operator: files created or changed, results, and every `possible product bug` with the observed vs expected behaviour.
   Do not commit. The operator reviews the diff and commits.
