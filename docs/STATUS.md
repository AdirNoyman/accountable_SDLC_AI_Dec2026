# Status

## Run it

Prerequisites: Node 24 or later, and [uv](https://docs.astral.sh/uv/) (Python 3.12 is fetched by uv).

- One-time setup: `npm install` (installs the frontend and runs `uv sync` for the backend).
- Daily start: `npm run dev`, then open http://localhost:5173. A new database is filled with sample data on first start.
- Reset to the sample data: `npm run seed` (replaces everything in `data/accountable.db`).
- All tests: `npm test` (pytest, then Vitest, then Playwright on installed Google Chrome). The tests use their own database in the system temp folder and never touch `data/accountable.db`.
- Single layers: `npm run test:backend`, `npm run test:frontend`, `npm run test:e2e`.

## Done

- Intent, spec, mockups and plan (see `docs/intent.md`, `docs/spec.md`, `docs/plan.md`).
- Phase 0, scaffolding: root `package.json` with a `frontend` workspace, `pyproject.toml`, Node-based runner scripts in `scripts/`. A missing `uv` prints a clear message.
- Phase 1, backend: SQLite and SQLAlchemy Core tables, service layer with all rules (stage probabilities, Won/Lost date, stage-change entries, move and renumber, cascades and delete impact, contact and organization consistency), routes, dashboard, seed. 74 pytest tests.
- Phase 2, shell: brand theme (`theme.css` is the only file with hex values), bundled fonts, icon rail, router, typed API client, toasts, skeletons, empty states.
- Phase 3, tables: Organizations, Contacts (status filter) and Deals with search, sorting, side-panel forms (React Hook Form and Zod) and delete dialogs that state the counts.
- Phase 4, record pages: organization, contact and deal pages with linked tables and timelines (log, edit, delete, mark follow-up done).
- Phase 5, pipeline: dnd-kit board with optimistic moves, rollback and toast on failure, Add deal in a column, keyboard dragging.
- Phase 6, dashboard: follow-up cards, four figures, revenue line chart, deals-won bars, open value by stage, funnel, recent activity.
- Phase 7, end-to-end: 40 Playwright tests, one spec file per success criterion plus extras (layout, concerns 4 to 6, links, scale). 92 Vitest tests.
- `npm test` passed from a copy of the repo with no `node_modules` or `.venv` (`npm install` then `npm test`).

## Decisions taken in this build

- Follow-ups: the dashboard shows five cards, and "Show all N follow-ups" expands the list in place (no new route), as the plan decided.
- A contact's timeline merges, in the browser, the contact's own activities with the activities of deals they are the main contact on (read-only, labelled with the deal). The API is as specified.
- When a deal's stage changes through the edit form, a probability or close date sent unchanged is replaced by the new stage's value; one the user changed in the same save is kept.
- `POST /api/dev/reset` exists only when `ACCOUNTABLE_ENABLE_RESET=1`. The Playwright servers switch it on; `npm run dev` does not.
- Vite binds to 127.0.0.1 so the test servers are reachable the same way on every machine.

## Not checked, or known limits

- SC 9, the manual pass: not done by a person. What exists is automated: every e2e spec fails on any console error, page error or request to anything but the local app, and screenshots of every screen are written to `e2e/screenshots/` (git-ignored) for review by eye. Someone still needs to click through every section and action in Chrome and compare each screen with `docs/mockups/c-follow-ups-first.html`.
- Safari, Firefox and Edge: not run. Playwright's Firefox and WebKit builds are not installed on this machine, so not even an automated smoke run was made.
- Windows and Linux: not run. Scripts avoid shell syntax and go through Node, but this is untested there.
- Keyboard dragging works (Space to pick up, arrows, Space to drop, Escape to cancel), but moving into the next column can take two presses of the right arrow.
- Contrast: white text on Raspberry is 3.62:1 and on Cerulean 3.96:1. The brand fixes those pairs, so the overdue cards, Late pills and the New stage pill are below 4.5:1 for small text. The darkened Sea Green, Marigold and Raspberry text tokens do meet 4.5:1 (tested).
- Records are returned in full and filtered in the browser; the scale test (500 organizations, 2,000 contacts, 1,000 deals) passes, with no pagination.

## Next

- Manual pass in Chrome, then Safari and Firefox, and fix what it finds.
- Review the Raspberry and Cerulean contrast question with the brand owner.
