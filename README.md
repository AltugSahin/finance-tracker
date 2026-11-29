# Finance Tracker

[![CI](https://github.com/AltugSahin/finance-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/AltugSahin/finance-tracker/actions/workflows/ci.yml)

A personal finance tracker: keep accounts in several currencies, record income and expenses, import
bank statements and see where the money goes. A Spring Boot REST API with a React front end, built
entirely with free and open-source tools.

## Features

- Registration and login; every user sees only their own data
- Accounts (cash, bank, credit card, savings) with calculated balances and archiving
- Income and expense categories with one level of subcategories and colours
- Transactions with search, filters kept in the address, sorting, paging and totals of what is shown
- Overview with this month's figures, monthly and category charts, one currency at a time
- Bank statement (CSV) import with preview, duplicate detection and undo
- Recurring transactions that are created when they fall due
- Turkish and English interface; light, dark and system theme; usable on phones and with a keyboard
- Demo data for trying it out

## Technology

| Part | Tools |
|---|---|
| Backend | Java 21, Spring Boot 4, Spring Security, Spring Data JPA (Hibernate), Maven |
| Database | PostgreSQL 17, Flyway migrations |
| Front end | React 19, TypeScript, Vite, React Router, TanStack Query, react-i18next, Recharts, Motion, Lucide icons |
| API documentation | springdoc-openapi (Swagger UI) |
| Tests | JUnit, Testcontainers, Vitest, Testing Library, ESLint, Prettier |

## Screenshots

The interface in Turkish, filled with the invented demo data. Click an image to see it in full size.

<p align="center">
<a href="docs/screenshots/overview.png"><img src="docs/screenshots/overview.png" width="100%" alt="Overview page with total balance, this month’s income, expense and net figures, a bar chart of monthly income and expenses and a donut chart of expenses by category"></a>
<br>
Overview: this month's figures and charts, one currency at a time
</p>

<table>
<tr>
<td width="50%" valign="top">
<a href="docs/screenshots/transactions.png"><img src="docs/screenshots/transactions.png" width="100%" alt="Transaction list with a search and filter bar, income and expense totals shown separately for TRY and USD, and rows with date, description, category, account and amount"></a>
<p align="center">Transactions: filters, totals per currency and the list</p>
</td>
<td width="50%" valign="top">
<a href="docs/screenshots/transactions-dark.png"><img src="docs/screenshots/transactions-dark.png" width="100%" alt="The transaction list in the dark theme, with income in green and expenses in red on a dark background"></a>
<p align="center">The same screen in the dark theme</p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="docs/screenshots/accounts.png"><img src="docs/screenshots/accounts.png" width="100%" alt="Three account cards, a dollar savings account, cash and a current account, each with its currency, balance and edit, archive and delete buttons"></a>
<p align="center">Accounts and their balances</p>
</td>
<td width="50%" valign="top">
<a href="docs/screenshots/categories.png"><img src="docs/screenshots/categories.png" width="100%" alt="Expense categories with their colours, each with buttons to add a subcategory, edit and delete, and tabs for expense and income"></a>
<p align="center">Expense and income categories</p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="docs/screenshots/recurring.png"><img src="docs/screenshots/recurring.png" width="100%" alt="Cards for monthly recurring rules such as salary, rent and internet, showing amount, account, category, next date and a button to run the rule now"></a>
<p align="center">Recurring transactions</p>
</td>
<td width="50%" valign="top">
<a href="docs/screenshots/import.png"><img src="docs/screenshots/import.png" width="100%" alt="First step of the CSV import: a drop area for the file, account and file format choices, and a preview button"></a>
<p align="center">Importing a bank statement</p>
</td>
</tr>
</table>

## Quick start

These steps start the application with a year of invented demo data, in a database of its own.

**Requirements:** JDK 21, Node 22.22.2 or newer, and Docker (running).

### 1. Get the code

```bash
git clone https://github.com/AltugSahin/finance-tracker.git
cd finance-tracker
```

### 2. Create the signing secret (once)

The backend needs a `JWT_SECRET` of at least 32 bytes. This writes a random one into `.env`, which is
git-ignored:

```bash
printf '\nJWT_SECRET=%s\n' "$(openssl rand -base64 48)" >> .env
chmod 600 .env
```

### 3. Start the database and the backend with demo data

```bash
set -a; source .env; set +a                 # for JWT_SECRET
export POSTGRES_PORT=5433                   # after .env, so it wins
docker compose -p finance-demo up -d db

read -rs "DEMO_PASSWORD?Choose a demo password (8+ characters): "; echo
export DEMO_PASSWORD
cd backend && SPRING_PROFILES_ACTIVE=demo ./mvnw spring-boot:run
```

The `read` line is for zsh; in bash use `read -rsp "Demo password: " DEMO_PASSWORD`.
The log says `Demo data created for demo@example.com` when it is ready.

### 4. Start the front end (in a second terminal)

```bash
cd frontend
npm ci
npm run dev      # http://localhost:5173, forwards /api to the backend on port 8080
```

### 5. Sign in

Open http://localhost:5173 and sign in as `demo@example.com` with the password you chose. You get
accounts in TRY and USD, over 150 transactions and a few recurring rules.

The demo runs only with the `demo` profile, never together with `prod` or `production`. Seeding is
skipped if the demo user already exists, so an older demo keeps its old data. To throw it away:
`docker compose -p finance-demo down -v`.

### Using it with your own data

Stop the demo backend (both use port 8080), open a new terminal so that the demo settings are gone,
and run:

```bash
docker compose up -d db
set -a; source .env; set +a
cd backend && ./mvnw spring-boot:run
curl http://localhost:8080/actuator/health   # from another terminal
```

Then register in the front end. The database settings have local defaults; to change them, add the
variables listed in `.env.example` to `.env`. PostgreSQL applies the password only when its volume is
first created.

### Tests and checks

```bash
cd backend && ./mvnw verify                      # needs a running Docker daemon
cd frontend && npm test && npm run lint && npm run build
```

GitHub Actions runs the same checks for every pull request and every push to `main`
(`.github/workflows/ci.yml`).

## API documentation

With the backend running: Swagger UI at http://localhost:8080/swagger-ui.html, OpenAPI document at
http://localhost:8080/v3/api-docs. All paths start with `/api/v1`, and errors are returned as problem
details (`application/problem+json`).

### Authentication

- `POST /api/v1/auth/register` with `email`, `password` (8+ characters), `displayName`, and optional `locale` (`en` default, or `tr`) for the default categories
- `POST /api/v1/auth/login` returns an access token valid for one hour
- Send it as `Authorization: Bearer <token>`; `GET /api/v1/auth/me` returns the current user

In Swagger UI use the "Authorize" button to set the token.

### Accounts

`GET|POST /api/v1/accounts`, `GET|PUT|DELETE /api/v1/accounts/{id}`. Users only see their own accounts.
The currency (ISO 4217) is fixed at creation. Amounts are returned as strings with two decimals.
`GET /api/v1/accounts/{id}/balance` returns opening balance + income - expenses (all dates).

### Categories

`GET|POST /api/v1/categories` (`?type=INCOME|EXPENSE`), `GET|PUT|DELETE /api/v1/categories/{id}`.
One level of subcategories is allowed, with the same type as the parent. The type is fixed at creation.

### Transactions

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

### Reports

All are grouped by currency; amounts of different currencies are never added.

- `GET /api/v1/reports/summary?from&to` - income, expense, net
- `GET /api/v1/reports/monthly?year` - the same for each of the twelve months
- `GET /api/v1/reports/by-category?from&to&type` - totals and shares (`type` defaults to `EXPENSE`).
  Subcategories are added to their parent; with `categoryId` the category and its subcategories are
  listed separately.

Each accepts `accountId`, `currency` and `categoryId` (including subcategories). The summary also takes
`type`, `q` and `recurringRuleId`, with the same meaning as in the transaction listing.

### Bank statement formats (CSV)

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

### Recurring transactions

`GET|POST /api/v1/recurring`, `GET|PUT|DELETE /api/v1/recurring/{id}`. `frequency` is `DAILY`, `WEEKLY`,
`MONTHLY` or `YEARLY`, every `interval` units (1-365), from `startDate` to an optional `endDate`.
Dates are anchored to the start date: monthly from 31 January gives the last day of February, then
31 March. Resuming a paused rule skips the occurrences that fell into the pause.
Due transactions are created at startup and then hourly while the application runs, including
missed ones; `POST /api/v1/recurring/{id}/run` does it immediately. "Today" is decided by
`app.time-zone` (default `Europe/Istanbul`, override with `APP_TIME_ZONE`). Dates that fall due while
the account is archived are skipped.

## Architecture and design decisions

`backend/` is organised by feature (`account`, `transaction`, `report`, `importer`, `recurring`, …),
each with its controller, service and repository. `frontend/src/features/` mirrors this. Flyway owns
the database schema; Hibernate only validates it.

- **Currencies are kept apart.** The currency belongs to the account. Reports and totals are grouped
  by currency, and amounts of different currencies are never added; there is no conversion.
- **Money is `BigDecimal`.** Stored as `NUMERIC(19,4)` and sent as strings, so that no value passes
  through floating point. An amount is positive; the transaction type gives its direction. Balances
  are calculated, not stored.
- **Errors are problem details.** Cases a client must tell apart carry a stable `code`; the front end
  maps codes and statuses to its own translated texts instead of showing server messages.
- **Authentication is stateless.** Passwords are hashed with BCrypt; a login returns an HS256 JWT
  that is valid for one hour. Every query is restricted to the user in the token.
- **CSV import has two steps.** A preview shows what would happen, then a commit of the same file
  imports the new rows. Each row gets a hash, so importing a file twice adds nothing, and an import
  can be undone as a whole. Bank formats are configuration, not code.
- **Recurring rules are safe to run repeatedly.** A generator runs at startup and hourly. A database
  constraint allows one transaction per rule and date, so nothing is created twice. Dates are
  anchored to the start date, which handles month ends.

## Known limitations

### Before exposing it to others

This is set up for local use. There is no production configuration or application image yet.

- The front end keeps the access token in `localStorage`, so a script injected into the page (XSS)
  could read it. There is no refresh token: the session ends after one hour.
- Swagger UI and the OpenAPI document are open without signing in. Turn them off in production
  (`springdoc.swagger-ui.enabled=false`, `springdoc.api-docs.enabled=false`).
- The default database password in `docker-compose.yml` is for local development only (the port is
  bound to `127.0.0.1`). Set your own anywhere else.
- Login attempts are not rate limited.

### Behaviour

- A transaction entered by hand is not recognised as a duplicate of the same line imported later.
- Deleting an imported transaction and importing the file again brings it back.
- Editing an imported transaction does not make the file add it again.
- Undoing an import deletes all of its transactions, including ones edited since.
- Imported transactions have no category.
- Recurring transactions are only created while the application is running (it catches up at start).
- Amounts are limited to two decimals, and there is no currency conversion or transfer between accounts.

## License

[MIT](LICENSE)
