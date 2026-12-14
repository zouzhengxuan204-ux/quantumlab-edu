# Continuing QuantumLab

Preserve legacy.html and keep packages/engine independent of React. Maintain q0 as the rightmost bit. Require independent matrix checks for new gates or channels. Document parameter conventions, physical assumptions and unsupported cases. Do not store or export key material.

Use forward-only migrations in supabase/migrations. Target only local quantumlab-pro. Never reset existing data or change unrelated projects. Recheck role and peer isolation whenever classroom SQL changes. Keep the guest build functional.

Run npm test, npm run build, python -m pytest test_reference.py and node browser.mjs as applicable. Follow docs/TEST_REPORT.md for the additional browser, auth and live suites. Review desktop and phone screenshots, keyboard interactions, all three languages and mobile overflow. Record new evidence, unresolved checks and changes in docs before handoff. Never claim production readiness from local tests.
