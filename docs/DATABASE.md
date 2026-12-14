# Database

Use [local setup](SUPABASE_SETUP.md). Apply all migrations in order. 001 establishes user-owned tables, 002 replaces direct classroom writes with a course-scoped authenticated RPC and adds live state, 003 adds Academy owner policies, dependency checks and course lookup indexes, 004 extends the RPC for multi-item quizzes and retry history. The old join_course route is superseded. Existing historical submissions predating 004 cannot be reconstructed.

The synthetic policy-test.sql fixture is only for the 001 baseline in a disposable empty PostgreSQL environment. Current access tests use real isolated local Supabase via authcheck.mjs, recovery.mjs and school-test.mjs.
