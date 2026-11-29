# Finance Tracker

Personal finance tracker: Spring Boot REST API with a React front end (in progress).

## Requirements

- JDK 21
- Node 22.22.2 or newer (front end)
- Docker (PostgreSQL for development, Testcontainers for tests)

## Front end

```bash
cd frontend
npm ci
npm run dev      # http://localhost:5173, forwards /api to the backend on port 8080
npm test
npm run lint
npm run build
```

The interface is available in Turkish (default) and English. Screens so far: login and registration, an overview (balance and this month's figures, monthly and
category charts, recent transactions, one currency at a time), accounts (balance,
archive, delete), categories (expense and income tabs, subcategories, colours) and transactions
(table, filters kept in the address so a link can be shared, sorting, paging, add/edit/delete) recurring transactions (pause, edit, run now) and a statement import wizard (drag and drop, preview with skipped and rejected rows,
undo; sample files with made-up data in `frontend/public/samples/`).

## Setup

The backend needs a `JWT_SECRET` of at least 32 bytes. Generate one into `.env` (git-ignored),
from the repository root:

```bash
printf '\nJWT_SECRET=%s\n' "$(openssl rand -base64 48)" >> .env
chmod 600 .env
```

The database settings have local defaults. To change them, add the variables listed in
`.env.example` to `.env`. PostgreSQL applies the password only when its volume is first created.

## Run

```bash
docker compose up -d db
set -a; source .env; set +a
cd backend && ./mvnw spring-boot:run
curl http://localhost:8080/actuator/health
```

## Demo data

A year of invented data for a demo user: accounts in TRY and USD, over 150 transactions and a few
recurring rules. It runs only with the `demo` profile (never together with `prod` or `production`).
Use a separate database so it never mixes with your own data:

```bash
set -a; source .env; set +a                 # for JWT_SECRET
export POSTGRES_PORT=5433                   # after .env, so it wins
docker compose -p finance-demo up -d db

read -rs "DEMO_PASSWORD?Choose a demo password (8+ characters): "; echo
export DEMO_PASSWORD
cd backend && SPRING_PROFILES_ACTIVE=demo ./mvnw spring-boot:run
```

Sign in as `demo@example.com` with that password. Stop your normal backend first (both use port 8080).
Seeding is skipped if the demo user already exists. An older demo keeps its old data until you
throw it away. To do that:
`docker compose -p finance-demo down -v`. The `read` line is for zsh; in bash use
`read -rsp "Demo password: " DEMO_PASSWORD`.

## Authentication

- `POST /api/v1/auth/register` with `email`, `password` (8+ characters), `displayName`, and optional `locale` (`en` default, or `tr`) for the default categories
- `POST /api/v1/auth/login` returns an access token valid for one hour
- Send it as `Authorization: Bearer <token>`; `GET /api/v1/auth/me` returns the current user

In Swagger UI use the "Authorize" button to set the token.

## Accounts

`GET|POST /api/v1/accounts`, `GET|PUT|DELETE /api/v1/accounts/{id}`. Users only see their own accounts.
The currency (ISO 4217) is fixed at creation. Amounts are returned as strings with two decimals.
`GET /api/v1/accounts/{id}/balance` returns opening balance + income - expenses (all dates).

## Categories

`GET|POST /api/v1/categories` (`?type=INCOME|EXPENSE`), `GET|PUT|DELETE /api/v1/categories/{id}`.
One level of subcategories is allowed, with the same type as the parent. The type is fixed at creation.

## Transactions

`POST /api/v1/transactions`, `GET|PUT|DELETE /api/v1/transactions/{id}`. The amount is positive with
at most two decimals; `type` (`INCOME`/`EXPENSE`) gives the direction and must match the category.

`GET /api/v1/transactions` lists them, newest first. Optional filters (combined with AND): `from`, `to`
(inclusive, `yyyy-MM-dd`), `accountId`, `categoryId` (including its subcategories), `type`,
`recurringRuleId` (what a recurring rule created; another user's rule matches nothing), and
`q` (searches description and note, case-insensitive, Turkish-aware). Paging: `page`, `size`
(default 20, max 100), `sort=date|amount|createdAt,asc|desc`.

An account with transactions cannot be deleted (409, `code: ACCOUNT_HAS_TRANSACTIONS`); archive it
with `PUT /api/v1/accounts/{id}` instead. Archived accounts accept no new transactions
(409, `code: ACCOUNT_ARCHIVED`).

## Reports

All are grouped by currency; amounts of different currencies are never added.

- `GET /api/v1/reports/summary?from&to` - income, expense, net
- `GET /api/v1/reports/monthly?year` - the same for each of the twelve months
- `GET /api/v1/reports/by-category?from&to&type` - totals and shares (`type` defaults to `EXPENSE`).
  Subcategories are added to their parent; with `categoryId` the category and its subcategories are
  listed separately.

Each accepts `accountId`, `currency` and `categoryId` (including subcategories). The summary also takes
`type`, `q` and `recurringRuleId`, with the same meaning as in the transaction listing.

## Bank statement formats (CSV)

Profiles are defined in `backend/src/main/resources/import-profiles.yml`.

| Profile | Delimiter | Date | Amount |
|---|---|---|---|
| `generic-tr` | `;` | `dd.MM.yyyy` | `1.234,56` |
| `generic-en` | `,` | `yyyy-MM-dd` | `1,234.56` |

A statement needs date and description columns plus either a signed amount column (negative =
expense) or separate debit and credit columns. Excel files are not supported; save them as CSV.
Set `invert-sign: true` in a profile for statements (often credit cards) that write spending as
positive amounts.

Import (multipart fields `file`, `accountId`, `profile`; at most 2 MB and 5000 rows):

1. `POST /api/v1/imports/preview` - rows, errors and which rows are already imported
2. `POST /api/v1/imports/commit` with the same file - imports the new rows

`GET /api/v1/imports/profiles`, `GET /api/v1/imports`, and `DELETE /api/v1/imports/{id}` to undo one.
Importing a file twice adds nothing; identical lines within a file are all kept.
Rejected files and rows carry a stable `code` (for example `NO_HEADER_ROW`, `INVALID_DATE`).
Keep real statements in `imports/` (git-ignored).

## Recurring transactions

`GET|POST /api/v1/recurring`, `GET|PUT|DELETE /api/v1/recurring/{id}`. `frequency` is `DAILY`, `WEEKLY`,
`MONTHLY` or `YEARLY`, every `interval` units (1-365), from `startDate` to an optional `endDate`.
Dates are anchored to the start date: monthly from 31 January gives the last day of February, then
31 March. Resuming a paused rule skips the occurrences that fell into the pause.
Due transactions are created at startup and then hourly while the application runs, including
missed ones; `POST /api/v1/recurring/{id}/run` does it immediately. "Today" is decided by
`app.time-zone` (default `Europe/Istanbul`, override with `APP_TIME_ZONE`). Dates that fall due while
the account is archived are skipped.

## Known limitations

- A transaction entered by hand is not recognised as a duplicate of the same line imported later.
- Deleting an imported transaction and importing the file again brings it back.
- Editing an imported transaction does not make the file add it again.
- Undoing an import deletes all of its transactions, including ones edited since.
- Imported transactions have no category.
- Recurring transactions are only created while the application is running (it catches up at start).
- Amounts are limited to two decimals, and there is no currency conversion or transfer between accounts.
- Login attempts are not rate limited; add that before exposing the application to the internet.
- The front end keeps the access token in `localStorage`, so a script injected into the page (XSS)
  could read it. There is no refresh token: the session ends after one hour.

## Test

```bash
cd backend && ./mvnw verify   # requires a running Docker daemon
```

## API documentation

With the backend running: Swagger UI at http://localhost:8080/swagger-ui.html,
OpenAPI document at http://localhost:8080/v3/api-docs.

Errors are returned as problem details (`application/problem+json`).
