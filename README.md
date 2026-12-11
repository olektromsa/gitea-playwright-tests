# Gitea — Playwright UI & API Test Automation

[![E2E tests](https://github.com/Agrimouse-lorex/gitea-playwright-tests/actions/workflows/e2e.yml/badge.svg)](https://github.com/Agrimouse-lorex/gitea-playwright-tests/actions/workflows/e2e.yml) · [Latest Playwright report](https://agrimouse-lorex.github.io/gitea-playwright-tests/)

End-to-end and API test suite for [Gitea](https://about.gitea.com/) (self-hosted Git service), written in **Playwright + TypeScript** and fully containerized with **Docker Compose**, so the application under test and the tests start with one command.

## Tech stack

- **Playwright Test** (TypeScript) — UI and API testing
- **Docker / Docker Compose** — Gitea instance + test runner in isolated containers
- **GitHub Actions** — CI pipeline (Docker Compose run, Playwright report uploaded as an artifact and published to GitHub Pages)
- **Allure** reporter

## Architecture

```
api/
  DTO/          request/response models (users, repositories)
  factory/      test-data factories (unique users, repos)
  services/     API service layer: MainService, RepositoryService
pom/
  pages/        Page Object Model: SignIn, Register, Main, CreateRepository, Organization, ApplicationsSettings
  modules/      reusable components: Header, UserSettingsMenu
fixtures/       custom Playwright fixtures (page objects, viewports, authenticated state) merged via mergeTests
tests/
  setup/        Gitea installation, user registration, API token (PAT) generation, storage state
  ui-tests/     sign-in, registration, repository creation, auth fixture
  api-tests/    users (create / block / unblock), avatar upload/delete, repositories (create / get / patch)
test-data/      test users, saved storage states
```

Key patterns:

- **Page Object Model** with shared `BasePage` and reusable UI modules
- **Service / DTO / Factory** layer for API tests — tests call services, not raw endpoints
- **Custom fixtures** for page objects, viewport sizes and pre-authenticated sessions (`storageState`)
- **Setup project** that installs Gitea, registers a user and generates a Personal Access Token used by the API tests

## What is covered

| Area | Examples |
|---|---|
| Setup | Gitea first-run installation, user registration, PAT generation, saving auth state |
| UI — Auth | Sign in by username / email, empty fields validation, wrong credentials, redirects to Register / Forgot password |
| UI — Registration | Valid registration, already-registered user error |
| UI — Repositories | Create repository form: owner, visibility, description, templates, labels, .gitignore, license, object format; full create + delete flow |
| API — Users | Get users, create user, block / unblock, list blocked users, upload / delete avatar |
| API — Repositories | Create, get, list, change repository properties |

## Running the tests

### One command (Docker Compose)

```bash
docker compose up --build --abort-on-container-exit --exit-code-from tests
docker compose down -v
```

Starts Gitea, then runs the `setup` and `api` Playwright projects against `http://gitea:3000`. The HTML report is written to `./playwright-report`.

### Locally against a running Gitea

```bash
npm ci
npx playwright install
cp .env.example .env          # BASE_WEB_URL=http://localhost:3000
npx playwright test --project=setup
npx playwright test --project=api
```

## CI

`.github/workflows/e2e.yml` runs the Docker Compose stack on GitHub Actions (manual trigger), uploads the Playwright report as an artifact and deploys it to [GitHub Pages](https://agrimouse-lorex.github.io/gitea-playwright-tests/). Gitea is pinned to `28.4.0` so upstream UI changes do not break the suite.

## Test data

All users and e-mails are synthetic (`qa_user@example.com`); credentials are only valid for the disposable local Gitea container.
