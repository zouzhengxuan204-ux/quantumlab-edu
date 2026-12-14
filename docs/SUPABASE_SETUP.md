# Local classroom setup

Use the project directory containing supabase/config.jsonc. This stack uses project ID quantumlab-pro, API 56321, PostgreSQL 56322, Studio 56323 and Mailpit 56324 on loopback. Verify these belong to this project before use. Keep the existing Docker data. Do not run a database reset.

```powershell
npm.cmd ci
.\node_modules\.bin\supabase.cmd start
.\node_modules\.bin\supabase.cmd migration up --local
. .\local.ps1
npm.cmd run dev
```

If this project is already running, skip start. The CLI needs access to Docker Desktop. If CLI status is unavailable, set VITE_SUPABASE_URL to http://127.0.0.1:56321 and VITE_SUPABASE_PUBLISHABLE_KEY to the local project's public publishable or legacy anon key in the same PowerShell environment for both build and server. Never use a service role. Use the local API URL only. To launch an existing configured build with matching server variables use npm.cmd start. Guest mode needs no Supabase.

Open [the classroom](http://127.0.0.1:3100/#/Classroom), register and follow the verification link in [Mailpit](http://127.0.0.1:56324). Use different browser profiles for teacher and student. For a teacher, an authorized local administrator can use the verified auth UUID from Studio in this SQL.

```sql
insert into public.lecturers (id) values ('<verified-auth-user-uuid>') on conflict do nothing;
```

Refresh after assignment. Ordinary users have no self-promotion path. Use trusted test messages and synthetic identities. Classroom runs locally. The QR link points back to loopback, so it is suitable only on the same machine in this configuration.
