# Changelog

Notable changes, newest first.

## December 2026

- **24 Dec** Returning visitors get the current release straight away, and the demo month is always filled in.
- **24 Dec** The assistant introduces itself as Finora's assistant, knows the whole demo household, and falls back to a second Gemini model when the first is busy.
- **24 Dec** Database resumed and the current frontend published.
- **22 Dec** CI added, build-time advisories cleared, old fix notes moved to `docs/history/` ([#3](https://github.com/Nithish-kumar-git/family-finance-tracker/pull/3)).
- **16 Dec** Router and Vite security upgrades, and a test that no longer depends on the date ([#2](https://github.com/Nithish-kumar-git/family-finance-tracker/pull/2)).

## October 2026

- Rebuilt around a public demo with a fictional household, and named Finora ([#1](https://github.com/Nithish-kumar-git/family-finance-tracker/pull/1)).
- Demo assistant connected to Gemini with its own synthetic data.
- Backend access limited to verified household accounts, with request limits and safer deletes.
- Personal records kept in a separate, device-local workspace.

## June 2026

- First version: React frontend, FastAPI backend, editable assets and expense history.
