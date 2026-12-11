# Gitea - Playwright UI & API Test Automation

[![E2E tests](https://github.com/Agrimouse-lorex/gitea-playwright-tests/actions/workflows/e2e.yml/badge.svg)](https://github.com/Agrimouse-lorex/gitea-playwright-tests/actions/workflows/e2e.yml) · [Latest Playwright report](https://agrimouse-lorex.github.io/gitea-playwright-tests/)

End-to-end UI and API test suite for [Gitea](https://about.gitea.com/) (self-hosted Git service), written in **Playwright + TypeScript** and fully containerized with **Docker Compose**: a fresh Gitea instance and the test runner start with one command, and the whole suite runs on every push in GitHub Actions.

## Tech stack

- **Playwright Test** (TypeScript, strict mode) - UI and API testing
- **Docker / Docker Compose** - disposable Gitea instance (pinned to `28.4.0`, pulled from the official `docker.gitea.com` registry) + test runner
- **GitHub Actions** - type check → tests in Docker Compose → HTML report published to GitHub Pages
- **Allure** reporter (results generated alongside the HTML report)

## Architecture

```
api/
  DTO/          typed request/response models (users, repositories)
  factory/      test-data factories producing unique users and repositories
  services/     API service layer: BaseService → UserService, RepositoryService
pom/
  pages/        Page Object Model: SignIn, Register, Main (dashboard), CreateRepository, Repository, ApplicationsSettings
  modules/      reusable components: Header, UserSettingsMenu
fixtures/
  api.fixture.ts  services with/without auth + self-cleaning tempUser / tempRepo fixtures
  ui.fixture.ts   page objects on top of the API fixtures
tests/
  setup/        installs Gitea via the wizard, registers the admin user, saves session + API token
  api-tests/    users, user blocking, avatar, repositories
  ui-tests/     sign in, registration, repository creation
test-data/      admin user definition, auth storage helpers
```

Key patterns:

- **Setup project as a dependency** - `api` and `ui` projects depend on `setup`, which installs Gitea through the UI wizard, registers the first (admin) user, stores the browser session (`storageState`) and generates a Personal Access Token through the UI.
- **Independent tests** - every test creates its own data through factories / fixtures and cleans it up, so tests run in parallel and in any order (verified with `--repeat-each`).
- **Service / DTO / Factory layer** for API tests - tests call typed services, not raw endpoints.
- **Hybrid UI + API checks** - UI tests create data through the UI and verify the persisted state through the API (e.g. a repository created as private is `private: true` in the API).
- **Stable locators** - roles, labels and form ids; no XPath or auto-generated ids.

## What is covered

| Area | Tests |
|---|---|
| Setup | Gitea first-run installation, admin registration, session + token generation |
| API - Users | current user is admin, create / list / delete users, duplicate username (409), invalid email (422), anonymous access (401) |
| API - Blocking | block → verify → listed → unblock → not blocked; never-blocked user |
| API - Avatar | upload and delete avatar |
| API - Repositories | create (private), get, list, update (rename / description / visibility), delete, duplicate name (409), not found (404), anonymous create (401) |
| UI - Sign in | by username, by email, wrong password, required fields, links to recovery and registration |
| UI - Registration | successful sign-up, taken username, password mismatch, link to sign in |
| UI - Repositories | dashboard → new repo, empty repo, private + description (verified via API), initialized repo with .gitignore / license / labels, SHA-256 object format, required name, duplicate name |

**39 tests, 0 skipped.**

## Running the tests

### One command (Docker Compose)

```bash
docker compose up --build --abort-on-container-exit --exit-code-from tests
docker compose down -v
```

Starts Gitea, then runs all projects (`setup` → `api` + `ui`) against `http://gitea:3000`. The HTML report is written to `./playwright-report`.

### Locally against a fresh Gitea

```bash
npm ci
npx playwright install chromium
cp .env.example .env     # BASE_WEB_URL=http://localhost:3000
npm test                 # setup + api + ui
npm run test:api         # setup + api only
npm run report           # open the HTML report
```

The setup project expects a **fresh** Gitea (showing the installation wizard).

## CI

`.github/workflows/e2e.yml` runs on every push to `main`, on pull requests and manually:

1. `typecheck` - `tsc` in strict mode
2. `run-tests` - Docker Compose stack, Playwright HTML report uploaded as an artifact
3. `deploy-report` - report published to [GitHub Pages](https://agrimouse-lorex.github.io/gitea-playwright-tests/) (main branch only)

## Test data

All users and e-mails are synthetic (`*@example.com`); credentials are only valid for the disposable Gitea container. Session state and the API token are generated at runtime into `.auth/` (git-ignored).
