# Finora (family-finance-tracker) — project handoff

**Last updated: 21 December 2026.** Start here. The detailed 388-line record (architecture, routes, auth, AI flow, table list, history) is [FAMILY_FINANCE_TRACKER_HANDOFF.md](FAMILY_FINANCE_TRACKER_HANDOFF.md); it is accurate to 22 Oct 2026 and this file supersedes it where they differ.

Labels: **[V]** verified on the date shown, **[H]** recorded earlier, **[?]** unknown, **[I]** inference. No secrets in this file.

## 1. Summary

Personal-finance PWA with a public synthetic-household demo and a separate device-local personal workspace (PIN). Gemini assistant (demo uses fixed synthetic context only).

| Layer | Technology / location |
|---|---|
| Frontend | React 18 + Vite 6 PWA, Zustand, Recharts, react-router 7 — `familyfinancetracker/` |
| Backend | FastAPI + SQLAlchemy — `backend/` (routers: ai, demo_ai, assets, auth, employment, expenses, milestones, reports, reset, settings) |
| Database | Supabase Postgres 17 `familyfinancetracker` (ap-south-1), 13 tables (see detailed handoff §12) |
| AI | `google-genai` (Gemini) |
| RAG copy | `rag_demo/` — copy of the standalone [evidence-grounded-rag](https://github.com/Nithish-kumar-git/evidence-grounded-rag) demo (Python code identical; the standalone repo is canonical) |
| Hosting | Netlify `scintillating-donut-a597ff` (frontend, manual publishing), Vercel `family-finance-tracker` (backend, production branch `main`) |
| CI | none (tests run locally) |

## 2. Deployment state (verified 21 Dec 2026)

| Surface | Live revision | Notes |
|---|---|---|
| Netlify frontend (production) | [`5d60cc3`](https://github.com/Nithish-kumar-git/family-finance-tracker/commit/5d60cc33219576260e3ccc4742428f68e6f1b456), deploy `6ad8221b2fc74aafb1111c3d`, published **21 Oct 2026**, manual deploy, **locked** (auto-publishing paused) [V] | |
| Vercel backend (production) | [`3f39245`](https://github.com/Nithish-kumar-git/family-finance-tracker/commit/3f3924530e40f43a27edc6b0d76788f8608e3343) (PR #2 merge), 16 Dec 2026 [V] | Builds automatically on every push to `main`. |
| Supabase | **`INACTIVE` (paused)** [V]; was `ACTIVE_HEALTHY` on 22 Oct [H] | Backend personal endpoints cannot reach the DB. |

### Are the 16 December upgrades deployed?

- **Backend: yes** (Vercel production = `3f39245`).
- **Frontend: no.** The live Netlify build is `5d60cc3` (21 Oct). Between it and `main` the frontend changed only in `package.json`/lockfile (react-router-dom 7.18.4 → 7.18.8, Vite 6.4.3 → 6.4.6), one test and `UI_THEME.md`. So the live site still ships **react-router-dom 7.18.4**, which has the high-severity advisories fixed in PR #2. Publishing a new Netlify build needs the owner's approval.
- **Version match:** frontend and backend differ in commit but not in API contract — no backend route or schema change was made between `5d60cc3` and `3f39245` (only docs, a test and frontend dependencies). The mismatch is a security-patch gap, not a functional one.

### Why Supabase is paused

Supabase automatically pauses **Free-plan projects with low database activity over 7 days** (Supabase docs, "Project Pausing"). Finora's public demo runs entirely in the browser and the personal workspace never connects to the database (no Supabase session is issued by the PIN frontend), so the database receives almost no traffic and was paused some time between 22 Oct and 16 Dec 2026 [I]. Nothing in the repo or hosting history shows a deliberate pause.

### Can it be resumed safely?

- **Restore window:** a paused Free project can be resumed from the dashboard for **90 days after the pause**; after that only a backup download remains. The pause date is not exposed by the API. The earliest possible pause (~29 Oct) gives an earliest deadline around **27 Jan 2027** — check the dashboard banner for the real date.
- **Data:** resuming restores data and configuration as they were.
- **Security consequence:** the last catalog record (Oct 2026) says the 13 application tables had **RLS disabled and broad `anon`/`authenticated` grants**, and the Data API toggle is **unverified**. If the Data API is enabled, resuming would re-expose those tables to anyone holding the public anon key. `security/lockdown_data_api.sql` (unapplied proposal) would close this but must be validated against the backend role first.
- **It will pause again** after ~7 idle days unless upgraded to Pro or kept active.

**Recommendation (needs owner approval):** resume only inside a short maintenance window that (1) checks the Data API toggle and turns it off if unused, (2) runs `SELECT current_user` through the deployed backend connection, (3) applies or revises the lockdown, (4) takes a backup. If the personal database is not needed, download a backup before the 90-day deadline and leave it paused.

## 3. Work completed

- Oct 2026: demo-first rebuild ([PR #1](https://github.com/Nithish-kumar-git/family-finance-tracker/pull/1)), Finora branding, Netlify publish of `5d60cc3`.
- 16 Dec 2026: date-independent test + react-router/Vite security upgrades ([PR #2](https://github.com/Nithish-kumar-git/family-finance-tracker/pull/2), `3f39245`).
- 21 Dec 2026, branch `audit-fixes/2026-12-16` (not yet on `main`):
  - `rag_demo`: pypdf 6.20.1 → 6.21.4 (12 CVEs); fastapi/starlette 0.116.1/0.47.2 → 0.133.0/1.3.1 (12 starlette advisories), the pair already used by the standalone RAG repo.
  - `backend`: **pinned `fastapi==0.133.0`, `starlette==1.3.1`.** With the previously unpinned latest versions (fastapi 0.168.3 / starlette 1.11.2) 11 of 95 backend tests fail — rate limiting returns 200 instead of 429 and protected responses lose `Cache-Control: no-store`. The next Vercel build of `main` without this pin could ship that regression.
  - This handoff.

## 4. Tests (21 Dec 2026, local)

| Suite | Command | Result |
|---|---|---|
| Frontend | `cd familyfinancetracker && npm test` | 189/189 pass |
| Frontend build | `npm run build` | OK (PWA precache 11 entries) |
| Backend | `python -m pytest -q backend/tests` | 95 passed with pins (11 fail without) |
| rag_demo | `python rag_demo/run_tests.py` | 77 OK |
| `npm audit` | frontend | 3 moderate (build-time `glob`/`minimatch` under `vite-plugin-pwa` → `workbox-build`); fix needs vite-plugin-pwa 2.x (major) — deferred |
| `pip-audit` | backend, rag_demo | clean |

## 5. Outstanding work

| Priority | Task | Approval |
|---|---|---|
| 1 | Merge `audit-fixes/2026-12-16` into `main` (deploys the pinned backend to Vercel). | Owner |
| 2 | Publish a fresh Netlify build from `main` (ships react-router 7.18.8). | Owner (Netlify is locked) |
| 3 | Supabase: resume-with-lockdown window, or download backup before the 90-day deadline. | Owner |
| 4 | Add a CI workflow (frontend tests/build, backend pytest, audits). | — |
| 5 | Move the 16 root-level fix notes (`BUGFIX_*`, `*_FIX*`, `DIAGNOSTIC_*`, `UI_*`, `persistence_fix.patch`) into `docs/history/`. | — |
| 6 | Decide whether to drop `rag_demo/` in favour of the standalone repo. | Owner |
| 7 | vite-plugin-pwa 2.x upgrade to clear the 3 moderate build-time advisories. | — |
| 8 | Two Netlify sites with no repo link (`comforting-moonbeam-15e3ce`, `cute-youtiao-a57110`, June 2026) — identify or delete. | Owner |

## 6. Development

```bash
cd familyfinancetracker && npm ci && npm run dev    # frontend, http://localhost:5173
python -m venv .venv && .venv/Scripts/activate      # or source .venv/bin/activate
pip install -r backend/requirements.txt pytest
python -m pytest -q backend/tests
```

Environment variable **names** (values live in Vercel/Netlify, never in git): `SUPABASE_DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `FAMILY_EMAIL_PROFILES`, Gemini key — see detailed handoff §13. Never run `backend/seed.py` or reset scripts against production.

## 7. Known limitations and risks

- PIN lock is a browser convenience, not security; personal data is device-local.
- Database permissions (RLS/grants/backend role) unverified — see §2.
- No CI; deployments are manual (Netlify) or implicit on push to `main` (Vercel).

## 8. Links

[PR #1](https://github.com/Nithish-kumar-git/family-finance-tracker/pull/1) · [PR #2](https://github.com/Nithish-kumar-git/family-finance-tracker/pull/2) · [live demo](https://scintillating-donut-a597ff.netlify.app/) · [MASTER_PROJECT_STATUS](https://github.com/Nithish-kumar-git/Nithish-kumar-git/blob/main/docs/MASTER_PROJECT_STATUS.md)
