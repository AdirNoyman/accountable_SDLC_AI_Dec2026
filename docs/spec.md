# Spec: the Accountable MVP

Requirements and design for the MVP described in `docs/intent.md`, on the stack in `docs/TECH_STACK.md`, styled per the brand skill. Each requirement has an ID (R-n) so tests and status can point to it.

## Concerns

Gaps and conflicts found while reading the intent. Each has the decision this spec takes, so building can start; change the spec if you disagree.

1. **Fonts need the internet by default.** The brand names Google Fonts, but the app must work offline. Decision: install the fonts as npm packages (`@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono`) and bundle them.
2. **Stage probabilities are not given.** Decision: New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.
3. **"How much value reaches each stage" is ambiguous**, and Lost deals have no record of how far they got. Decision: the funnel shows, for each of New, Qualified, Proposal, Negotiation and Won, the total value of deals now at that stage or later (Lost deals excluded). The first bar is therefore all open and won value, and the bars only shrink.
4. **Activities and the main contact.** The intent says an activity relates to "the contact or deal", and deleting either deletes its activities. If one activity pointed at both, deleting a contact would wipe a deal's history. Decision: an activity belongs to exactly one parent, a contact or a deal. A contact's timeline also shows, read-only and labelled with the deal name, the activities of deals where they are the main contact, so "everything that has happened with them" holds.
5. **Deleting a contact who is a deal's main contact is undefined.** Decision: the main contact on a deal is optional. Deleting the contact clears it on those deals (the deals stay), and the confirmation says how many deals are affected.
6. **A deal's contact and organization can disagree.** Decision: the deal form only offers contacts of the chosen organization. The backend rejects a deal whose contact is in another organization, and rejects moving a contact to another organization while they are the main contact of a deal there.
7. **Stage-change entries are a fourth activity type.** The intent lists three types. Decision: stage changes are stored as activities of an internal type `stage_change`. Users cannot create or edit them and cannot set a follow-up on them. They can be deleted, as any activity can.
8. **Six stages, five brand colors.** The brand gives five accent colors, and Raspberry is reserved for alerts such as late deals. Decision: New is Cerulean, Qualified is Marigold, Proposal is Coral, Negotiation is a Midnight tint, Won is Sea Green, Lost is Sea Mist grey. Confirmed.
9. **Sea Green and Marigold fail contrast as small text on white.** The brand says to darken them. Decision: text uses darkened tones (about `#057A5F` and `#8A5A00`), checked for 4.5:1 contrast. The bright values are for fills, charts and buttons only.
10. **Money "always with its currency".** Decision: whole US dollars, shown as `USD 48,000`; charts use `USD 48K` and say USD in the axis title. Values are stored as whole-dollar integers, so no cents.
11. **Only Chrome is tested automatically.** The intent targets Chrome, Safari, Firefox and Edge, but the stack's end-to-end tests run on installed Chrome only. Success criterion 9 covers real-browser use; a manual pass in Safari and Firefox is listed in the checks below.
12. **First run is not one command.** `npm run dev` needs `npm install` and `uv sync` done once, and needs Node and uv installed. Decision: `docs/STATUS.md` documents the one-time setup, and `npm install` triggers `uv sync` through a `postinstall` script, so the setup is two commands and the daily start is one.
13. **Sample data must stay alive.** Fixed dates would go stale. Decision: the seed script builds all dates relative to the day it runs, from a fixed random seed so the data is the same shape each time.
14. **Search is client-side.** At most about 2,000 rows and no pagination, so the API returns full lists and the tables filter and sort in the browser. This is fine at the stated scale and would change with the multi-user version.

## Requirements

### Records

- R-1 Organization: name (required), website, industry, notes.
- R-2 Contact: name (required), email, phone, job title, organization (required), status (lead, qualified, customer; default lead).
- R-3 Deal: name (required), organization (required), main contact (optional, must belong to the organization), stage (default New), value in whole USD (required, 0 or more), probability 0 to 100, close date (required; defaults to 30 days from today when adding).
- R-4 Activity: type (note, call, email), parent (contact or deal), description (required), date and time it happened (defaults to now), follow-up date (optional), follow-up done (default no).
- R-5 Stage probabilities as in concern 2. A deal takes the new stage's probability whenever its stage changes, by drag or by the edit form. A probability edited by hand is kept until the stage changes.
- R-6 When a deal moves to Won or Lost, its close date is set to today. The close date stays editable afterwards.
- R-7 Every stage change, including Won and Lost, creates an activity "Moved from X to Y" on the deal, dated now.
- R-8 A deal is late when it is open (not Won or Lost) and its close date is before today.

### Deletion

- R-9 Every delete asks first, in a dialog naming the record and what else goes with it.
- R-10 Deleting an organization deletes its contacts, its deals, and all their activities. The dialog gives the count of each, for example "3 contacts, 2 deals and 14 activities".
- R-11 Deleting a contact deletes its activities and clears it as main contact on deals (concern 5). Deleting a deal deletes its activities. Dialogs give the counts.

### Tables (Organizations, Contacts, Deals)

- R-12 Each table has a search box (matches any visible text column), sortable columns (click a heading to sort ascending, again for descending), an Add button, and Edit and Delete on each row.
- R-13 Add and Edit open in a side panel form with inline validation. Saving updates the table at once.
- R-14 Contacts has a status filter (All, Lead, Qualified, Customer) that works together with search.
- R-15 Columns. Organizations: name, industry, website, contacts count, open deals count. Contacts: name, organization, job title, email, phone, status. Deals: name, organization, contact, stage, value, probability, close date (late deals marked).
- R-16 Clicking a row name opens the record's page.

### Record pages

- R-17 Organization page: its details, a contacts table and a deals table (each linking through), with Edit and Delete.
- R-18 Contact page: details, a link to the organization, the deals they are the main contact on, and a timeline.
- R-19 Deal page: details (stage, value, probability, close date, late marker), links to the organization and contact, and a timeline.
- R-20 Timeline: newest first. Each entry shows type, description, when, and the follow-up with its done state. A "Log activity" form adds a note, call or email with an optional follow-up date. Entries can be edited and deleted (stage-change entries only deleted). A follow-up can be marked done from the timeline.

### Pipeline

- R-21 One column per stage in order: New, Qualified, Proposal, Negotiation, Won, Lost. Cards show deal name, organization, value, close date, and a Late badge when R-8 applies.
- R-22 Dragging a card to another column changes its stage (R-5, R-6, R-7). Dragging within a column or dropping at any position in another column places the card there, and the order persists after a refresh and restart.
- R-23 The board header shows the total value and expected revenue (value times probability) of open deals. Each column header shows its own total value and expected revenue. All update immediately on drop, before the server answers, and roll back with a message if the server rejects the change.
- R-24 Each column has an "Add deal" control that opens the deal form with the stage preset. The new deal goes to the bottom of that column.
- R-25 Dragging also works by keyboard.

### Dashboard

- R-26 Summary figures: open pipeline value, expected revenue, revenue won in the last 12 months, deals won in the last 12 months. The overdue follow-up count is stated in the greeting line and shown by the follow-up cards (R-31).
- R-27 Line chart: revenue won per month for the last 12 months, the current month last, empty months shown as zero. A deal counts in the month of its close date.
- R-28 Bar chart: number of deals won per month, same range.
- R-29 Pipeline visual: the funnel from concern 3, each bar labelled with its value and deal count. Beside it, a column chart of open value per open stage, with each stage's expected revenue shown on hover.
- R-30 Recent activity: the 10 latest activities and stage changes across everything, each linking to its contact or deal.
- R-31 Follow-ups: shown first on the dashboard as cards, up to five, with a link to the full list when there are more. Not-done follow-ups only, overdue first (oldest first), then upcoming by date. Overdue ones are marked in Raspberry. Each has a "Mark done" action and links to its parent. Marking done updates the tiles and list at once.
- R-32 Every dashboard figure is computed from the stored data and matches the tables.

### Data and running

- R-33 All changes persist in a SQLite file and survive refresh and restart.
- R-34 `npm run seed` replaces all data with the sample data. A new database is seeded automatically on first start.
- R-35 Sample data (concern 13): about 12 organizations over at least 6 industries; about 30 contacts at every status; about 25 deals at every stage, including wins and losses spread over the past 12 months, open deals due in the coming months, and 3 to 4 late deals; about 50 activities, with several follow-ups due soon and several overdue.
- R-36 No network requests to anything but the local backend while the app runs.
- R-37 The tests use their own database file, set through an environment variable, and never touch the user's data.

## Design

### Architecture

- `frontend/`: React, TypeScript, Vite. React Router for pages. TanStack Query for server data with optimistic updates on the pipeline. TanStack Table for the tables. dnd-kit for the board (it has keyboard support). Recharts for the line and bar charts; the funnel is custom SVG or Recharts' funnel. React Hook Form with Zod for forms. Vitest and Testing Library for unit tests.
- `backend/`: FastAPI, Pydantic models, SQLAlchemy Core (table definitions, no raw SQL, no ORM), SQLite file at `data/accountable.db` (git-ignored). Business rules (R-5 to R-7, R-10, R-11, ordering) live in a service layer, so the API routes stay thin and pytest can test the rules directly.
- Vite proxies `/api` to the backend in development. `npm run dev` starts both with one command.
- `e2e/`: Playwright Test on installed Chrome, starts both servers against a temporary database.

### Data model

| Table | Columns |
|-------|---------|
| organizations | id, name, website, industry, notes, created_at |
| contacts | id, name, email, phone, job_title, organization_id (not null), status, created_at |
| deals | id, name, organization_id (not null), contact_id (null), stage, value, probability, close_date (date), position, created_at |
| activities | id, type, contact_id (null), deal_id (null), description, occurred_at (datetime), follow_up_date (null), follow_up_done, created_at |

- Foreign keys are enforced. Cascades are done explicitly in the service layer inside one transaction, so the counts shown in the dialog are exactly what is deleted. Activities have a check that exactly one of contact_id and deal_id is set.
- `position` is an integer, unique within a stage by construction. A move sends the target stage and index; the service renumbers the source and target columns in one transaction.
- Dates are stored as ISO strings. "Today" is the server's local date.

### API

All JSON, under `/api`. Lists return everything, no pagination.

| Method and path | Purpose |
|-----------------|---------|
| GET, POST `/organizations` | List (with contact and open deal counts), create |
| GET, PATCH, DELETE `/organizations/{id}` | Read (with contacts and deals), update, delete with cascade |
| GET `/organizations/{id}/delete-impact` | Counts for the confirmation dialog |
| GET, POST `/contacts` | List (optional `status`), create |
| GET, PATCH, DELETE `/contacts/{id}`, GET `.../delete-impact` | As above; read includes deals |
| GET, POST `/deals` | List, create (stage given by Add deal in a column) |
| GET, PATCH, DELETE `/deals/{id}`, GET `.../delete-impact` | As above; PATCH with a new stage applies R-5 to R-7 |
| POST `/deals/{id}/move` | Body `{stage, index}`; reorders and applies stage rules; returns the updated deals of both columns |
| GET `/activities` | Filter by `contact_id` or `deal_id`; newest first; `recent=10` for the dashboard |
| POST, PATCH, DELETE `/activities`, `/activities/{id}` | Log, edit (including marking a follow-up done), delete |
| GET `/dashboard` | Tiles, monthly series, funnel, stage totals, recent activity, follow-ups |

Errors use FastAPI's standard shape, with a plain-English `detail` the UI can show.

### Screens and layout

Direction chosen: mockup C, `docs/mockups/c-follow-ups-first.html` (screenshots beside it). The mockup is the visual reference for layout, spacing and color use.

- Narrow white icon rail on the left (76 px) with the five sections, each an icon over a short label (Home, Orgs, People, Deals, Pipeline); the current one is filled Midnight. Content area on the `#F0F4F5` page background with white rounded panels, no outlines; separation comes from spacing and a very soft shadow. The Instrument Serif accent appears in the dashboard greeting line.
- Page header: title, then the primary action (Sea Green button, Midnight text).
- Tables: sticky header, row hover, numbers and money in JetBrains Mono, right-aligned. Status and stage shown as small colored pills. Row actions as icon buttons with labels for assistive tech.
- Forms and record edits in a right-hand drawer; delete in a centered dialog with a Raspberry confirm button and the counts spelled out.
- Pipeline: six white columns on the page background that fit a laptop screen at 1280 px wide, and scroll sideways below that. Open columns are wider than Won and Lost. Each column has a solid stage-colored header with the deal count, and a line under it with value and expected revenue (value only for Won and Lost). Cards are light grey on the white column; Won and Lost cards are compact. A dragged card lifts with a shadow and a Sea Green tinted slot shows the target position.
- Dashboard, top to bottom: a greeting with one serif line saying how many follow-ups are overdue; a row of up to five follow-up cards (overdue in Raspberry with white text, then upcoming in white), each with "Mark done"; a strip of four figures (open pipeline, expected revenue, revenue won, deals won); the line chart (Sea Green) and the bar chart (Marigold) side by side; open value by stage as a column chart next to the funnel as horizontal bars in stage colors; recent activity as a list with a colored dot per activity type.
- Empty states have one plain sentence and an action, for example "No contacts yet. Add the first one." Loading shows panel skeletons. Server errors show a toast with the `detail` text.

### Brand

- Fonts: Instrument Sans for headings and body, Instrument Serif for the tagline and empty-state accents only, JetBrains Mono for numbers, money, dates in tables and identifiers.
- Colors: Sea Green `#06D6A0` primary, Marigold `#FFC145`, Coral `#F78C6B`, Cerulean `#118AB2`, Raspberry `#EF476F` for late and overdue and for destructive actions, Midnight `#073B4C` as text ink, Sea Mist `#CDD8DB` for dividers and the Lost stage. Colors are CSS variables in one file; components never hard-code hex.
- No borders on a single edge of a panel, no single-line border across the top of a page, gradients only where a chart needs one (none planned).
- Copy: plain business English, short labels, no exclamation marks, money with currency.
- Light mode only, laptop and desktop widths (1280 px and up, usable at 1024 px).

## Build order

1. Backend: schema, service layer and rules, seed, pytest. Root `package.json` scripts.
2. Frontend shell: theme, fonts, layout, routing, API client.
3. Organizations, Contacts, Deals tables with forms and deletion.
4. Record pages and timelines with activity logging.
5. Pipeline board.
6. Dashboard.
7. Playwright end-to-end tests for each success criterion, then a manual pass in a real browser, console open, over every screen and action (success criterion 9), including Safari and Firefox.

## Test plan

- pytest: stage rules (R-5 to R-7), move ordering within and across columns, cascade counts and deletion (R-10, R-11), contact/organization validation (concern 6), dashboard figures against a small fixed dataset, seed idempotence.
- Vitest: money and date formatting, late-deal check, board total calculation, optimistic move reducer.
- Playwright: one spec per success criterion in `docs/intent.md`, including drag to another column, drag within a column then reload, late deal marker, follow-up on the dashboard, delete with counts, and a console-error check on every page.
