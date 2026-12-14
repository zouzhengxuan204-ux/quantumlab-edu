# Execution evidence · 14 December 2026

|Check|Final result|
|---|---|
|npm test|22 passed across three Vitest files, up from 16 baseline. Includes complex simulation, channel invariants, invalid inputs and runtime crypto round trips with modified inputs.|
|npm run build|Passed strict TypeScript and Vite. Large chunks and React Router client directive warnings remain.|
|python -m pytest -q test_reference.py|3 passed. 60 seeded vector comparisons, one Aer GHZ check, 60 channel matrices.|
|node authcheck.mjs check|Four local Mailpit confirmations, sign-in, refresh, role boundaries, grade publication, private answer isolation, quiz key isolation, partial credit, invalid answers, retries and history passed.|
|node recovery.mjs|UI signup, confirmation link, logout, password recovery mail, update and new password login passed.|
|node school-test.mjs|Four independent persisted contexts with two lecturers and two students. Course, enrollment, private feedback, two-question quiz 50 then 100, prior attempt, room join, advance, reload, vote, reveal, pause, resume, leave, end and saved private progress passed.|
|node browser.mjs|1440×960, 390×844, 820×1100. Gate, undo, redo, restore, Academy, BB84, benchmark passed. Last 1,000-shot pairs in that order were 524/476, 502/498 and 482/518.|
|node interactions.mjs|Panel collapse, keyboard expansion, rotation path indicator, worker totals for all four channels, collapse, lattice movement, altered ML-DSA input, advanced example and guest reload passed.|
|node coverage.mjs|96 common entries for each of en, zh-CN, ms. 16 distinct model names, responsive SVG labels, formula error check, 17 gate selections per language. Six major routes at 360, 390, 768, 1366 and 1920 px, 90 width checks passed.|
|node --import tsx profile.mjs|[Observations and tradeoffs](PERFORMANCE_REPORT.md).|

## Failed attempts and exclusions

Initial native Aer import failed with Windows DLL initialization error. A single OpenMP and OpenBLAS thread resolved it. The initial interaction test searched for a text-only theme button. Its accessible name includes the icon, and the corrected test passed. A genuine recovery form failure after the verification redirect led to capturing the recovery type before asynchronous route mounting. Reverification succeeded. Browser tests used Chromium via Playwright with a workspace browser directory. Firefox and WebKit were absent. A real local Supabase service was reached through HTTP and PostgreSQL. The sandbox did not have Docker pipe access for CLI status. No hosted or production verification.

## Reproduction

Install package-lock dependencies and the versions in [scientific validation](SCIENTIFIC_VALIDATION.md) plus pytest. For the API tests configure the local classroom as described in [setup](SUPABASE_SETUP.md). The role test uses the named local Docker container, or psql.exe with QL_TEST_DB_PASSWORD supplied to the test process only. Never expose this variable to Vite. The browser scripts default to Edge except profile.mjs which expects Playwright Chromium. Set PLAYWRIGHT_BROWSERS_PATH to a Playwright browser installation directory for Chromium throughout. Create ../work for temporary profiler screenshots. When a configured server is running set QL_RUNNING=1 to avoid starting another.

```powershell
$env:OMP_NUM_THREADS='1'
$env:OPENBLAS_NUM_THREADS='1'
npm.cmd test
python -m pytest -q test_reference.py
$env:QL_RUNNING='1'
node browser.mjs
node interactions.mjs
node authcheck.mjs check
node recovery.mjs
node school-test.mjs
node coverage.mjs
node --import tsx profile.mjs
```

These account tests write synthetic users, messages and courses only to the isolated local project. They intentionally do not purge existing data.
