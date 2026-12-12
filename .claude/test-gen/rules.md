# Test generation rules

Used by `/test-gen` and its subagents. Short on purpose: if a rule is missing, follow what the existing code does.

## Test cases

- One case checks one behaviour. Title says what happens, not "Verify that...": "Create a label with a duplicate name is rejected".
- Steps are concrete: endpoint or page, exact input values. Expected results are observable: status code, field values, text on the page, URL.
- Priority:
  - **High**: main positive flow, data is saved correctly, permissions.
  - **Medium**: validation, negative cases with a clear error, edit and delete.
  - **Low**: rare combinations, cosmetic text.
- Layer: prefer **API** for data and validation rules. Use **UI** for what the user does in the browser (forms, navigation, messages) and keep 1-3 UI cases per feature for the main flows.

## Coverage

For every feature check that there are cases for:
- create / read / update / delete (what the feature supports);
- required fields and each documented validation rule (empty, too long, wrong format);
- duplicates, when the feature has unique names;
- not found (404) and no auth (401);
- what changes elsewhere after the action (for example the label appears on an issue).

Do not write cases for Gitea internals that a user or API client cannot observe.

## Automation

Follow the existing code. Examples:
- API: `tests/api-tests/repositories.spec.ts`, `api/services/RepositoryService.ts`
- UI: `tests/ui-tests/repository.spec.ts`, `pom/pages/CreateRepositoryPage.ts`
- Fixtures: `fixtures/api.fixture.ts` (`tempRepo`, `tempUser`), `fixtures/ui.fixture.ts`

Rules:
- Services return the raw `APIResponse`. Assertions live in the tests.
- Each test creates its own data (factories, `tempRepo`/`tempUser` fixtures or a new fixture) and removes it. No test depends on another test or on the order.
- Unique names through `uniqueSuffix()`.
- Locators: `getByRole`, `getByLabel`, `getByText`, form ids. No XPath, no CSS chains, no auto-generated ids.
- No `waitForTimeout`, no `console.log`, no `test.skip` without a reason.
- Save the response in a variable, then assert. No nested `await` in one line.
- Test titles start with a capital letter. Comments only where the code cannot explain the reason: no file-level summaries, no comments that repeat a fixture or method name, a parameter name instead of a comment about what an argument means (`idOrTitle`). Expected failures carry their reason in `test.fail(true, '...')`, not in a comment.
- UI tests that need a signed-in user: `test.use({ storageState: STORAGE_STATE })`.
