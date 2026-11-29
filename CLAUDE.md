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

- The repository is on GitHub: `origin` = https://github.com/AltugSahin/finance-tracker
- Do each step on a local `feature/<name>` branch and merge into `main` with `--no-ff` once tests pass.
- Push only when the user explicitly asks.
- No force push, no history rewriting, no branch deletion.
- Do not add another remote.

## Stack

- Java 21, Spring Boot, Maven (`backend/`), PostgreSQL via `docker-compose.yml`, Testcontainers for tests, Flyway migrations. No H2.
- React + Vite + TypeScript front end in `frontend/` (Node 22): React Router, TanStack Query, Vitest, ESLint, Prettier. TypeScript stays on 6.0 until typescript-eslint supports newer. Code stays English.
- Icons: `lucide-react` (approved). Decorative icons are `aria-hidden`; icon-only actions use `IconButton` with an `aria-label`.
- Interface languages: Turkish (default) and English through `react-i18next`. Every user-facing text goes in `frontend/src/i18n/{tr,en}.ts`; never hard-code it or show two languages at once. Keep message keys, not translated strings, in state. Server error texts are not shown; map status or `code` to a key.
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

## Design and motion rules

Tokens live in `frontend/src/styles/tokens.css`; components use the tokens, never raw values.

### Look

- Fonts are self-hosted (`@fontsource-variable`): Inter for body text, Space Grotesk for headings and figures. No external font requests.
- Light: background `#F5F6F8`, card `#FFFFFF`, line `#E7E9EE`, text `#12151C`, muted `#5B6372`, accent `#4B4ED8`, income `#0F7B55`, expense `#C73A2A`.
- Dark: background `#0D1015`, card `#151A22`, line `#232A35`, text `#E9ECF2`, muted `#9AA3B2`, accent `#8E91FF`, income `#3DD39B`, expense `#FF7A68`.
- Text on accent is white in light and `#0D1015` in dark. Form fields use `--color-field-border` (at least 3:1); `--color-line` is for separators only.
- Theme switch offers system (default), light and dark.
- Cards: 16px radius, 20px padding. Touch targets: at least 44px.
- Amounts: tabular figures, right aligned, signed with `+` / `−`.
- Layout: left menu plus content; stacked on phones.

### Motion

- Durations: micro 150ms (range 120–180), panel and dialog 220ms (200–260), page 280ms (250–320), theme colour change 200ms, bar stagger 60ms, count-up at most 600ms.
- Easing: enter `cubic-bezier(0.2, 0.8, 0.2, 1)`, exit `cubic-bezier(0.4, 0, 1, 1)`.
- Prefer animating `transform` and `opacity`, for performance. This is a principle, not a hard limit: small single elements (card shadow on hover, button background) may transition `box-shadow` or `background-color` directly. No layout-shifting animation.
- Approved exception: the donut chart fills with `stroke-dashoffset`.
- `prefers-reduced-motion`: all motion is off or instant. This is mandatory.
- Micro: buttons scale to 0.98 when pressed; cards lift 2px with a shadow on hover; menu items fade their background; focus rings are clearly visible.
- Loading shows skeletons. Empty states show a small illustration and guiding text.
- Route changes: fade plus 8px slide, using View Transitions where supported, CSS otherwise.
- Dashboard: KPI figures count up, bars rise from the bottom, the donut fills while rotating. First load only, never again when the month changes.
- Lists: new transactions enter softly from above, deleted ones shrink away. Dialogs and toasts scale and fade in.
- Libraries: CSS and View Transitions first. `motion` is installed (approved) and used only for list enter/exit animations; it must respect reduced motion. Ask before using it elsewhere or adding other animation libraries.
- Charts use Recharts (approved), loaded only with the overview page. Its own animations stay off; entrance motion is CSS. Colours come from the CSS variables.
- Figures from different currencies are never combined; the overview shows one currency at a time.
