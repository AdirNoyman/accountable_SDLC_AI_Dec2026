# Plan: the Accountable MVP

How to build what `docs/spec.md` describes, against the success criteria (SC) in `docs/intent.md`. Requirement IDs (R-n) point into the spec. Nothing is built yet; the repo holds docs only.

## Files that change

All new unless noted.

### Root

- `package.json`: npm workspace (`frontend`), scripts `dev`, `test`, `seed`, `postinstall` (`uv sync`).
- `pyproject.toml`, `uv.lock`: FastAPI, SQLAlchemy, Pydantic, uvicorn, pytest, httpx.
- `.gitignore` (changed): add `data/`, `node_modules/`, `.venv/`, Playwright reports.
- `docs/STATUS.md` (changed): one-time setup, daily start, reset command, progress per phase.
- `README.md`: not touched (course guide).

### `backend/`

- `app/main.py`: FastAPI app, router registration, startup seeding of a new database.
- `app/db.py`: engine, `ACCOUNTABLE_DB` environment variable, foreign keys on.
- `app/tables.py`: SQLAlchemy Core table definitions, including the one-parent check on activities.
- `app/schemas.py`: Pydantic request and response models.
- `app/services/`: `organizations.py`, `contacts.py`, `deals.py` (stage rules, move and reorder), `activities.py`, `dashboard.py`. All business rules live here.
- `app/routes/`: thin routers, one per resource, plus `dashboard.py`.
- `app/seed.py`: relative-date sample data from a fixed random seed; also the `npm run seed` entry point.
- `tests/`: `conftest.py` (temporary database), `test_deal_rules.py`, `test_move.py`, `test_delete.py`, `test_validation.py`, `test_dashboard.py`, `test_seed.py`.

### `frontend/`

- `package.json`, `vite.config.ts` (proxy `/api`), `tsconfig.json`, `index.html`.
- `src/styles/theme.css`: brand colors as CSS variables, fonts, spacing, shadows. The only place hex values appear.
- `src/main.tsx`, `src/App.tsx`, `src/routes.tsx`: providers, router, layout.
- `src/api/`: typed client, TanStack Query hooks per resource, shared types.
- `src/lib/`: `format.ts` (money, dates), `stages.ts` (order, colors, probabilities), `late.ts`, `board.ts` (totals, optimistic move).
- `src/components/`: `Layout/IconRail`, `DataTable`, `Drawer`, `ConfirmDialog`, `Pill`, `Toast`, `Skeleton`, `EmptyState`, `Timeline`, `ActivityForm`, `FollowUpCard`.
- `src/features/organizations/`, `contacts/`, `deals/`: list page, record page, form (React Hook Form and Zod).
- `src/features/pipeline/`: `Board`, `Column`, `DealCard`, drag overlay, keyboard sensor.
- `src/features/dashboard/`: greeting, follow-ups, figures strip, line chart, bar chart, funnel, stage column chart, recent activity.
- `src/**/*.test.ts(x)`: Vitest files next to the code.

### `e2e/`

- `playwright.config.ts`: installed Chrome, starts both servers on a temporary database, resets between specs.
- `helpers.ts`: reset endpoint call, console-error collector.
- One spec per success criterion (see Proof).

## Order of work

Each phase ends with its tests green and a `docs/STATUS.md` update. A phase starts only when the one before it is done.

### Phase 0: Scaffolding

1. Root `package.json`, `pyproject.toml`, `.gitignore`, empty `backend/` and `frontend/` that start.
2. `npm install`, `npm run dev`, `npm test` run (with placeholder tests) on a clean checkout.

Done when: one command starts both servers and the frontend shows a blank page that reaches `/api/health`.

### Phase 1: Backend (spec build step 1)

1. Tables, database setup, test database fixture (R-33, R-37).
2. Services and rules, test first: stage probabilities and Won/Lost date (R-5, R-6), stage-change activity (R-7), move and renumber (R-22), contact and organization consistency (concern 6).
3. Delete impact and cascades (R-9 to R-11), contact clearing on deals (concern 5).
4. CRUD routes and activity routes, then `/dashboard` (R-26 to R-32).
5. Seed script and `npm run seed`, automatic seeding of a new database (R-34, R-35).

Done when: pytest passes and the API can be exercised by hand with `curl` against seeded data.

### Phase 2: Frontend shell (step 2)

1. Theme, bundled fonts, icon rail, routing, API client, toast, skeleton, empty state.
2. Format and stage helpers with Vitest.

Done when: the five sections are reachable from the rail with placeholder content and brand styling, offline.

### Phase 3: Tables, forms and deletion (step 3)

1. Shared `DataTable` (search, sort, empty state) and `Drawer` form pattern, built once on Organizations.
2. Contacts, with the status filter (R-14).
3. Deals, with late marker and organization-filtered contact picker.
4. `ConfirmDialog` wired to the delete-impact endpoints.

Done when: SC 2 and 3 (tables part) work by hand.

### Phase 4: Record pages and timelines (step 4)

1. Organization, contact and deal pages with linked tables.
2. Timeline, activity form, edit, delete, mark follow-up done, read-only deal activities on a contact's timeline (concern 4).

Done when: SC 3 and 5 work by hand.

### Phase 5: Pipeline (step 5)

1. Static board from data, column totals, Late badge.
2. dnd-kit drag with optimistic update, rollback and toast on failure.
3. Add deal in a column, keyboard dragging.

Done when: SC 4 works by hand, including a reload after a drag within a column.

### Phase 6: Dashboard (step 6)

1. Figures strip, follow-up cards with Mark done, greeting line.
2. Line chart, bar chart.
3. Funnel, stage column chart, recent activity.
4. Query invalidation so a won deal or a new follow-up changes the dashboard at once.

Done when: SC 6 and 7 hold on seeded data.

### Phase 7: End-to-end and manual pass (step 7)

1. Playwright specs, one per success criterion.
2. Manual pass in Chrome with the console open over every screen and action, then Safari and Firefox (SC 9).
3. Fix what it finds; update `docs/STATUS.md` with what was and was not checked.

Done when: `npm test` is green from a clean checkout and the manual checklist is complete.

## Risks

| Risk | Effect | Mitigation |
|------|--------|------------|
| Drag-and-drop ordering: optimistic state and server renumbering disagree | Card jumps or order is lost after refresh | One pure move function (`board.ts`) used by the client and mirrored by the service; test both with the same cases; always refetch after the move settles |
| Positions drift or collide after many moves | Wrong order in a column | Renumber source and target columns in one transaction on every move; test repeated moves |
| Dragging inside a column needs a precise drop index | Card lands one slot off | Compute the index from dnd-kit's `over` item and test same-column moves up and down, including the first and last slot |
| Cascade counts differ from what is deleted | Dialog says one thing, data does another | Count and delete in the same service module inside one transaction; test that the impact equals the deleted rows |
| "Today" differs between server and browser | Wrong late flag or month bucket near midnight | Server decides late and monthly buckets; the frontend only displays them |
| Dashboard figures drift from the tables | Fails SC 6 | Compute from the same queries and check against a fixed dataset in pytest and in Playwright |
| Seed data goes stale or is flaky | Empty-looking charts, flaky tests | Relative dates, fixed random seed; tests use their own small fixtures, not the seed, except in one seed test |
| Fonts or charts pull from the internet | Breaks the offline rule (R-36) | Fonts as npm packages; Playwright test fails on any non-local request |
| `postinstall` runs `uv sync` where uv is missing | Install fails with an unclear error | Document Node and uv as prerequisites in `docs/STATUS.md`; the script prints a clear message when `uv` is not found |
| Windows differences in npm scripts | Command fails on Windows | Use only cross-platform npm scripts (no shell-specific syntax, set env through the Node-based runner); verify the command list, but a Windows run is not possible here and will be reported as unchecked |
| Brand contrast on small text | Accessibility and brand failure | Darkened Sea Green and Marigold text tokens, checked at 4.5:1 |
| Safari and Firefox not automated | Browser-specific bugs slip | Manual pass in Phase 7; reported plainly if not done |
| Spec gap: R-31 promises "a link to the full list" of follow-ups, but no screen for it is designed | Dead link or an unplanned page | Decision taken in this plan: the link expands the list in place on the dashboard, with no new route. Change the spec or tell me if you want a separate page |
| Spec gap: a contact's timeline must show their deals' activities (concern 4) but `GET /activities` filters by one parent | Missing history on the contact page | Decision taken in this plan: the frontend merges the contact's activities with those of the deals already on the page, so the API stays as specified |
| Scope growth (pagination, extras) | Delay | The spec's out-of-scope list is the boundary; at 2,000 rows the client-side tables are tested with generated data once |
| Recharts bundle and animation noise in tests | Slow or flaky chart tests | Assert on the data and labels, not pixels; turn animation off under test |

## Proof

`npm test` runs all three layers and fails on any failure. The manual pass in Phase 7 is required on top (SC 9).

### Unit tests: backend (pytest, own database file)

- Stage change sets the stage's probability; a hand-set probability is kept until the stage changes (R-5).
- Moving to Won or Lost sets the close date to today and it stays editable (R-6).
- Each stage change creates "Moved from X to Y" on the deal, including Won and Lost; stage-change entries cannot be created or edited by users and cannot have a follow-up (R-7, concern 7).
- Late is true only for open deals with a close date before today (R-8).
- Move across columns and within a column: order after the move, both columns renumbered, first and last slots, repeated moves (R-22).
- Delete impact counts equal the rows removed for organizations, contacts and deals (R-9 to R-11).
- Deleting an organization removes its contacts, deals and all their activities; deleting a contact clears it on deals and keeps them; deleting a deal removes its activities.
- Rejects a deal whose contact is in another organization, and moving a contact away while they are a deal's main contact (concern 6).
- An activity with both or neither parent is rejected.
- Required fields and ranges: names, value 0 or more, probability 0 to 100, valid enums.
- Defaults: contact status lead, deal stage New, deal close date 30 days from today when none is given, activity time now, follow-up done no (R-2, R-3, R-4).
- Stage change through PATCH (the edit form) applies the same rules as a move (R-5 to R-7).
- A deal created in a stage goes to the bottom of that column; positions in each stage stay contiguous and unique (R-24, data model).
- List and read endpoints: organizations list has contact and open-deal counts; organization read includes contacts and deals; contact read includes deals; contacts `status` filter; activities filter by `contact_id` or `deal_id`, newest first, and `recent=10` (R-15, R-17 to R-19, API table).
- Errors return a plain-English `detail` string for not found, validation and rule violations (API errors).
- The move response contains the updated deals of both columns.
- Dashboard on a fixed dataset: tiles, 12 monthly buckets with empty months at zero, funnel cumulative from each stage onward with Lost excluded, per-stage totals and expected revenue, 10 latest activities, follow-ups ordered overdue first then upcoming, done follow-ups excluded (R-26 to R-32).
- Seed: runs twice with the same shape, meets the minimum counts of R-35, and `npm run seed` replaces existing data; a new database is seeded on first start (R-34).
- Test database is separate from `data/accountable.db` (R-37).

### Unit tests: frontend (Vitest and Testing Library)

- Money formatting (`USD 48,000`, chart `USD 48K`) and date formatting.
- Late-deal check and Late badge rendering.
- Board totals: value and expected revenue per column and for open deals only.
- Optimistic move: same-column and cross-column, rollback on failure.
- Stage and status pills use the right color tokens.
- `DataTable`: search across visible columns, sort ascending then descending, empty state.
- Contact status filter combined with search.
- Deal form offers only the chosen organization's contacts; Zod validation messages.
- Confirm dialog shows the counts it is given.
- Timeline orders newest first and shows stage entries without an edit action.
- Contact timeline merges the contact's own activities with read-only entries from deals where they are the main contact, labelled with the deal name (concern 4).
- Table column sets match R-15; the first-column name links to the record page (R-16).
- Loading shows skeletons, an empty list shows one sentence and an action, and a server error shows a toast with the `detail` text.
- Brand checks: text color tokens meet 4.5:1 on white, including the darkened Sea Green and Marigold (concern 9); no hex value appears in `src/` outside `theme.css`; no exclamation marks in UI copy.
- Funnel input is cumulative (deals at that stage or later, Lost excluded) and chart labels read `USD 48K` with USD in the axis title (concerns 3 and 10).

### End-to-end tests (Playwright on Chrome, temporary database)

One spec per success criterion, each also asserting no console errors and no non-local requests:

1. SC 1: fresh start lands on the dashboard; every section shows sample data.
2. SC 2: add, search, sort, edit and delete an organization, a contact and a deal; reload and see the change persist; restart the backend and see it persist; delete asks first; the reset command restores the sample data.
3. SC 3: filter contacts by status; follow links between organization, contact and deal pages.
4. SC 4: drag a card to another column (stage and probability change, deals list agrees); drag within a column and drop high and low, reload and see the order kept; totals change at once; add a deal in a column and see its stage; a late deal is marked on the board and in the table; keyboard drag.
5. SC 5: log a note, call and email with a follow-up on a contact and on a deal; they appear newest first; a stage change appears in the timeline and in recent activity; a follow-up shows on the dashboard and leaves it when marked done.
6. SC 6: dashboard figures equal values computed from the tables; marking a deal Won raises revenue and deals won in the current month; a new follow-up appears.
7. SC 7: dashboard shows the line chart, bar chart, funnel and stage chart; screenshots of every screen kept for review by eye.
8. SC 8: deleting an organization shows the counts first, then removes contacts, deals and activities; moving a deal to Won sets today's date and the dashboard uses it.
9. SC 9: a checklist run by a person, not a test (see below).

Extra specs for spec items the success criteria do not cover on their own:

- Layout: at 1280 px the six pipeline columns fit without sideways scroll; at 1024 px the board scrolls sideways and the other screens stay usable; the icon rail is 76 px wide.
- Contact page shows deal activities read-only with the deal name (concern 4); deleting a contact leaves its deals with no main contact and the dialog counts them (concern 5).
- The deal form only offers contacts of the chosen organization (concern 6).
- Recent activity and follow-up cards link to their contact or deal (R-30, R-31); more than five follow-ups shows the link to the rest (R-31).
- Scale: with generated data at the intent's limits (500 organizations, 2,000 contacts, 1,000 deals), search, sort and the board stay responsive, no pagination (concern 14).
- Stage-change entries have no edit action but can be deleted (concern 7).

### Coverage by spec item

Every requirement and concern in `docs/spec.md`, with the phase that builds it and where it is proved. B is pytest, F is Vitest, E is Playwright, M is the manual pass.

| Spec item | Phase | Proof |
|-----------|-------|-------|
| R-1 to R-4 records and defaults | 1, 3 | B validation and defaults, F form validation, E SC 2 |
| R-5 to R-8 stage rules, late | 1 | B stage, Won/Lost, stage entry, late; F late check; E SC 4, 8 |
| R-9 to R-11 deletion | 1, 3 | B impact and cascades; F dialog counts; E SC 2, 8 and the contact-delete spec |
| R-12 to R-16 tables | 3 | F DataTable, columns, filter; E SC 2, 3 |
| R-17 to R-20 pages and timeline | 4 | F timeline, merge; E SC 3, 5 |
| R-21 to R-25 pipeline | 5 | B move, append; F board totals, optimistic move; E SC 4, keyboard drag |
| R-26 to R-32 dashboard | 1, 6 | B dashboard fixture; F funnel input; E SC 6, 7 and link specs |
| R-33 to R-37 data and running | 0, 1 | B seed, test database; E restart persistence, no non-local requests |
| Data model and API table | 1 | B constraints, list and read endpoints, errors |
| Architecture, one-command start | 0 | Clean-checkout run of `npm install`, `npm run dev`, `npm test` (concern 12) |
| Screens, layout, brand | 2 to 6 | F brand checks; E layout spec; M against the mockup |
| Concerns 1, 11 | 2, 7 | E non-local requests; M Safari and Firefox |
| Concerns 2, 3, 4, 5, 6, 7 | 1 | B tests above |
| Concerns 8, 9, 10 | 2 | F pills, contrast, money format |
| Concern 13 | 1 | B seed |
| Concern 14 | 3, 7 | E scale spec |

### Manual pass (SC 9)

Chrome with the console open: every section and every action in `docs/intent.md`, each screen checked by eye against `docs/mockups/c-follow-ups-first.html` and the brand. Then the same smoke pass in Safari and Firefox. Results, including anything not checked (Edge, Windows, Linux), go into `docs/STATUS.md`.
