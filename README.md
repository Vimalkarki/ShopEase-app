# ShopEase

A small online store used as a QA practice project. The app has **no npm dependencies** (Node built-ins only), and the test framework lives in `qa/`.

## Run the app

Requires **Node 22.13 or newer** (uses the built-in `node:sqlite`).

```bash
node server.js          # http://localhost:3000
```

Environment variables: `PORT` (default 3000), `APP_ENV` (`local`, `ci`, `qa`, `staging`, `production`), `ENABLE_TEST_API` (overrides the default).
Test endpoints (`/api/test/*`) are **on** for `local`, `ci`, `qa` and **off** everywhere else (they return 404).

### API (Sprint 0)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/version` | Name, version, environment |
| GET | `/api/products` | Product list (30 seeded products) |
| POST | `/api/test/reset` | Restore the database to the seed state (test environments only) |
| POST | `/api/test/users` | Create a user: `{email, password, role?, locked?}` (test environments only) |

Seed accounts: `customer@shopease.test` / `Customer1pass`, `admin@shopease.test` / `Admin1234pass`, `locked@shopease.test` / `Locked1234pass` (already locked).

## Run the tests

```bash
cd qa
cp .env.example .env
npm install
npx playwright install chromium
npm run test:smoke        # bddgen + smoke tests (starts the app automatically when TEST_ENV=local)
npm test                  # everything, Chromium
npm run test:all-browsers # Chromium, Firefox, WebKit, Pixel 7, iPhone 14
npm run report:playwright # Playwright HTML report (debugging)
npm run report:allure     # Allure report (needs Java installed)
```

## Layout

```
qa/
├── features/   Gherkin scenarios (business flows)
├── steps/      step definitions (no locators)
├── pages/      page objects (all locators live here)
├── fixtures/   custom fixtures: api, catalogPage, newUser
├── helpers/    api client, data factory
├── data/       expected texts and constants
├── config/     environment selection (TEST_ENV)
└── tests/      plain Playwright tests: api/, smoke/
```
