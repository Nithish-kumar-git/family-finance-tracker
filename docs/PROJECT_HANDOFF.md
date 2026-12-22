# Finora (family-finance-tracker) — project handoff

**Last updated: 22 December 2026.** Start here. The detailed 388-line record (architecture, routes, auth, AI flow, table list, history) is [FAMILY_FINANCE_TRACKER_HANDOFF.md](FAMILY_FINANCE_TRACKER_HANDOFF.md); it is accurate to 22 Oct 2026 and this file supersedes it where they differ.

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
| CI | GitHub Actions `ci.yml`: frontend tests, build and audit; backend and `rag_demo` tests and audits |

## 2. Deployment state (verified 21 Dec 2026)

| Surface | Live revision | Notes |
|---|---|---|
| Netlify frontend (production) | [`5d60cc3`](https://github.com/Nithish-kumar-git/family-finance-tracker/commit/5d60cc33219576260e3ccc4742428f68e6f1b456), deploy `6ad8221b2fc74aafb1111c3d`, published **21 Oct 2026**, manual deploy, **locked** (auto-publishing paused) [V] | |
| Vercel backend (production) | [`3f39245`](https://github.com/Nithish-kumar-git/family-finance-tracker/commit/3f3924530e40f43a27edc6b0d76788f8608e3343) (PR #2 merge), 16 Dec 2026 [V] | Builds automatically on every push to `main`. |
| Supabase | **`INACTIVE` (paused)** [V]; was `ACTIVE_HEALTHY` on 22 Oct [H] | Backend personal endpoints cannot reach the DB. |

### Are the 16 December upgrades deployed?

- **Backend: yes** (Vercel production = `3f39245`).
- **Frontend: no.** The live Netlify build is `5d60cc3` (21 Oct) and automatic publishing is paused. `main` has newer dependencies only; publish a new build from `main` when approved.
- **Version match:** no backend route or schema change was made between the two revisions, so the published frontend and backend are compatible.

### Why Supabase is paused

Supabase automatically pauses **Free-plan projects with low database activity over 7 days** (Supabase docs, "Project Pausing"). Finora's public demo runs entirely in the browser and the personal workspace never connects to the database (no Supabase session is issued by the PIN frontend), so the database receives almost no traffic and was paused some time between 22 Oct and 16 Dec 2026 [I]. Nothing in the repo or hosting history shows a deliberate pause.

### Resuming it

- **Restore window:** a paused Free project can be resumed from the dashboard for **90 days after the pause**; after that only a backup download remains. The earliest possible deadline is around **27 Jan 2027**; the dashboard banner shows the real date.
- The public demo does not need the database.
- The restore checklist is in the owner's private status record. Follow it before resuming; the project pauses again after about 7 idle days on the Free plan.

## 3. Work completed

- Oct 2026: demo-first rebuild ([PR #1](https://github.com/Nithish-kumar-git/family-finance-tracker/pull/1)), Finora branding, Netlify publish of `5d60cc3`.
- 16 Dec 2026: date-independent test + react-router/Vite security upgrades ([PR #2](https://github.com/Nithish-kumar-git/family-finance-tracker/pull/2), `3f39245`).
- 21–22 Dec 2026:
  - `rag_demo` dependencies brought in line with the standalone RAG repo (pypdf 6.21.4, FastAPI 0.133.0, Starlette 1.3.1).
  - `backend` pins the same FastAPI and Starlette pair, because the test suite does not pass on the newest unpinned releases.
  - Patched `glob` and `minimatch` through npm `overrides` (build-time only; the PWA precache list is unchanged).
  - Added the CI workflow, moved 15 old fix notes and one old patch into `docs/history/`, and added this handoff.

## 4. Tests (22 Dec 2026, local)

| Suite | Command | Result |
|---|---|---|
| Frontend | `cd familyfinancetracker && npm test` | 189/189 pass |
| Frontend build | `npm run build` | OK (PWA precache 11 entries) |
| Backend | `python -m pytest -q backend/tests` | 95 passed |
| rag_demo | `python rag_demo/run_tests.py` | 77 OK |
| `npm audit` | frontend | 0 vulnerabilities |
| `pip-audit` | backend, rag_demo | clean |

## 5. Outstanding work

| Priority | Task | Approval |
|---|---|---|
| 1 | Publish a fresh Netlify build from `main`. | Owner (Netlify is locked) |
| 2 | Supabase: resume using the private checklist, or download a backup, before the 90-day deadline. | Owner |
| 3 | Decide whether to drop `rag_demo/` in favour of the standalone repo. | Owner |
| 4 | Two Netlify sites with no repo link (`comforting-moonbeam-15e3ce`, `cute-youtiao-a57110`, June 2026): identify or delete. | Owner |
| 5 | A second Netlify site, `aquamarine-pixie-5ac3cb`, also builds this repository on every pull request. If it is not needed, unlink or delete it. | Owner |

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
- Deployments are manual (Netlify) or implicit on push to `main` (Vercel).

## 8. Links

[PR #1](https://github.com/Nithish-kumar-git/family-finance-tracker/pull/1) · [PR #2](https://github.com/Nithish-kumar-git/family-finance-tracker/pull/2) · [live demo](https://scintillating-donut-a597ff.netlify.app/) · ecosystem overview: the owner's private `MASTER_PROJECT_STATUS.md`
