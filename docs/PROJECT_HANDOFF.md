# Finora (family-finance-tracker) — project handoff

**Last updated: 24 December 2026.** Start here. The detailed 388-line record (architecture, routes, auth, AI flow, table list, history) is [FAMILY_FINANCE_TRACKER_HANDOFF.md](FAMILY_FINANCE_TRACKER_HANDOFF.md); it is accurate to 22 Oct 2026 and this file supersedes it where they differ.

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

## 2. Deployment state (verified 24 Dec 2026)

| Surface | Live revision | Notes |
|---|---|---|
| Netlify frontend (production) | Source at [`40f048b`](https://github.com/Nithish-kumar-git/family-finance-tracker/commit/40f048b), deploy `6b2cf01078e95daf724e2359`, published **24 Dec 2026** [V] | Uploaded build, so Netlify shows no commit. The live JavaScript bundle is identical to a local build of that commit. Auto-publishing is **locked**: publish each release by hand. |
| Vercel backend (production) | `25598c6` when checked [V] | Builds automatically on every push to `main`, including documentation-only commits. |
| Supabase | **`ACTIVE_HEALTHY`**, resumed 24 Dec 2026 [V] | `/health` reports the database as connected. |

The previous frontend release, `7d4a0b9` (24 Dec 2026, deploy `6b2cdc1b3812e8b04b43443f`), is the Netlify rollback target.

### If the database pauses again

Supabase pauses **Free-plan projects with low database activity over 7 days**. Finora's public demo runs in the browser and the personal workspace never connects to the database, so another pause is likely. It does not affect the public demo. A paused project can be resumed for **90 days**; follow the owner's private checklist when doing so.

## 3. Work completed

- Oct 2026: demo-first rebuild ([PR #1](https://github.com/Nithish-kumar-git/family-finance-tracker/pull/1)), Finora branding, Netlify publish of `5d60cc3`.
- 16 Dec 2026: date-independent test + react-router/Vite security upgrades ([PR #2](https://github.com/Nithish-kumar-git/family-finance-tracker/pull/2), `3f39245`).
- 21–22 Dec 2026:
  - `rag_demo` dependencies brought in line with the standalone RAG repo (pypdf 6.21.4, FastAPI 0.133.0, Starlette 1.3.1).
  - `backend` pins the same FastAPI and Starlette pair, because the test suite does not pass on the newest unpinned releases.
  - Patched `glob` and `minimatch` through npm `overrides` (build-time only; the PWA precache list is unchanged).
  - Added the CI workflow, moved 15 old fix notes and one old patch into `docs/history/`, and added this handoff.
- 24 Dec 2026: resumed the Supabase project and published the current frontend to Netlify. The assistant now introduces itself as Finora's assistant, uses all the demo data and falls back to a second Gemini model when the first is busy.

## 4. Tests (22 Dec 2026, local; frontend, build and backend rerun 24 Dec)

| Suite | Command | Result |
|---|---|---|
| Frontend | `cd familyfinancetracker && npm test` | 191/191 pass |
| Frontend build | `npm run build` | OK (PWA precache 11 entries) |
| Backend | `python -m pytest -q backend/tests` | 101 passed (24 Dec) |
| rag_demo | `python rag_demo/run_tests.py` | 77 OK |
| `npm audit` | frontend | 0 vulnerabilities |
| `pip-audit` | backend, rag_demo | clean |

## 5. Outstanding work

| Priority | Task | Approval |
|---|---|---|
| 1 | Routine database maintenance, tracked in the owner's private status record. | Owner |
| 2 | Decide whether to drop `rag_demo/` in favour of the standalone repo. | Owner |
| 3 | Two Netlify sites with no repo link (`comforting-moonbeam-15e3ce`, `cute-youtiao-a57110`, June 2026): identify or delete. | Owner |
| 4 | A second Netlify site, `aquamarine-pixie-5ac3cb`, also builds this repository on every pull request. If it is not needed, unlink or delete it. | Owner |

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

[PR #1](https://github.com/Nithish-kumar-git/family-finance-tracker/pull/1) · [PR #2](https://github.com/Nithish-kumar-git/family-finance-tracker/pull/2) · [live demo](https://scintillating-donut-a597ff.netlify.app/) · [changelog](../CHANGELOG.md) · ecosystem overview: the owner's private `MASTER_PROJECT_STATUS.md`
