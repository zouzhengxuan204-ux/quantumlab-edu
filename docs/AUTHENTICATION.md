# Authentication and data access

The browser uses one Supabase client (session.ts) with signup, confirmed email, password login, session restoration, reset link, update and logout. Recovery links use the local allowlisted origin. The app records the recovery fragment type before the SDK consumes it, because route loading can finish after the recovery event. The SDK performs the token exchange and password update.

The server supplies no user identity through form fields. The lab RPC obtains auth.uid(), verifies teacher and course relationships, and returns keys only to the owning lecturer. Students see their own work and published grades. The history endpoint applies the same restrictions. Direct foundation answer operations use row-level policies with owner checks. This notebook is voluntary practice, separate from graded assessments.

Run authcheck.mjs check, recovery.mjs and school-test.mjs against the isolated local stack only. They create persistent test identities with generated credentials, test mail and sample classes. No hosted identity provider or email delivery service was verified. Local notes and saved slots are namespaced by account for convenience, without encryption. Do not put sensitive data on shared machines.
