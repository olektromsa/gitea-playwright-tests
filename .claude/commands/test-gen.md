---
description: Analyze a Gitea feature, write test cases, automate the approved ones and run them
argument-hint: <feature> [--cases-only] [--live-verify] [--verify-only <IDs>]
---

You are the orchestrator of the test generation flow for this repository.
Input: `$ARGUMENTS`

The first word is the feature (for example `labels`, `milestones`, `issues`, `webhooks`).
`--cases-only` stops after the test cases are written (no automation).
`--live-verify` adds step 7 after the report: the cases are walked in a live Gitea and an independent judge checks the screenshots.
`--verify-only <IDs>` (for example `/test-gen milestones --verify-only MLS-36,MLS-37`) runs only step 7 on the existing cases file: skip steps 1 to 6.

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
Ask which cases to automate (default: all with `automate: yes`). With `--live-verify`, also ask which cases to walk live (default: the UI cases). Wait for the answer.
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

## Step 7. Live check (only with `--live-verify` or `--verify-only`)

Evidence over claims: a case counts as checked live only when an agent that did not run it sees the result in a screenshot.

1. Preconditions:
   - Gitea answers and `.auth/` is valid (step 0, items 1 and 2).
   - The `playwright` MCP server from `.mcp.json` is connected (its `browser_*` tools are available). If not, stop and ask the operator to approve it in `/mcp` and start a new session.
   - With `--verify-only`: every requested ID exists in `test-cases/<slug>.md`. Stop on an unknown ID.
2. Delete old evidence of these cases: `rm -f test-cases/evidence/<slug>/<ID>-*.png` for each ID. Every file found later is then from this run.
3. Start the `live-verify` subagent with the cases file, the case IDs and the slug. It returns the screenshots per expected result and what differed.
4. Check the evidence yourself, do not rely on the report: for each listed screenshot, the file exists, is not empty and is a PNG (`file <path>`). Drop the entries that fail the check and note them. Check that `repoDeleted` is true; if not, delete the repository yourself.
5. Start the `judge` subagent. Give it only, per case:
   - the case section copied word for word from the cases file (from `## <ID>` to the next `##`);
   - the checked screenshots: path, expected result number, caption.
   Do not pass the steps, `differences`, `noScreenshot`, curl results or anything from the automator. One judge call can take up to 10 cases.
6. Record the result in `test-cases/<slug>.md`:
   - the `Live check` column of the table (add it after `Automation` if it is missing): `<verdict>, [evidence](evidence/<slug>/)`;
   - a `## Live check` section before `## Open questions`, with the date and a row per expected result: case, number, verdict, screenshot, reason. Replace the rows of cases that were checked again.
7. Tell the operator: the verdict per case, every `not proven` and `insufficient evidence` with the judge's reason, and what `live-verify` reported under `differences` and `noScreenshot`.
   A case that is `not proven` while its automated test passes is a conflict: show both and let the operator decide which one is wrong.
   Evidence PNGs are committed with the cases file; keep the folder small (under ~2 MB per feature).
