# Project rules

## Cost: free only (strict)

- This project must stay completely free of charge.
- Never suggest or install paid services, paid APIs, sign-ups that require a credit card, or anything that needs a subscription.
- Use only open-source and free tools.
- If something like that seems necessary, ask the user **before** starting the work.

## Conventions

- Talk to the user in Turkish. Code, code comments and commit messages are in English.
- Use `BigDecimal` for money. Never sum amounts across different currencies.
- Keep each feature a small step with tests and a "definition of done".

## Git workflow

- The repository is not on GitHub yet. Do each step on a local `feature/<step>` branch and merge into `main` with `--no-ff` once tests pass. Do not add a remote or push.

## Stack

- Java 21, Spring Boot, Maven (`backend/`), PostgreSQL via `docker-compose.yml`, Testcontainers for tests, Flyway migrations. No H2.
- React + Vite + TypeScript front end in `frontend/` (Node 22): React Router, TanStack Query, Vitest, ESLint, Prettier. TypeScript stays on 6.0 until typescript-eslint supports newer. UI text is Turkish; code stays English.
- Front end checks: `npm test`, `npm run lint`, `npm run build`.

## Secrets

- Never read, write or modify `.env`. This includes indirect loading: do not `source` it, and run Docker Compose with `--env-file /dev/null`.
- Never generate the JWT secret or other real secrets. Give the user the command to run in their own terminal.
- `.env` stays git-ignored; `.env.example` holds only fake placeholder values.

## Domain rules

- A `categoryId` filter matches the selected category **and its subcategories**; selecting a subcategory matches only itself. Applies to transaction listing and to reports.
- Category breakdown reports add subcategories to their top-level category. With a `categoryId` filter they list the selected category and its subcategories separately.
- Reports are always grouped by currency.

## Bank data

- Never ask for or commit real bank data. Test fixtures are entirely invented: no real names, IBANs or card numbers.
- `imports/` and `*.statement.csv` are git-ignored for real statements; do not name source folders `imports`.
