# Architecture

npm workspaces. React Router lazy-loads Studio, Labs and Classroom. UI helpers and a shared auth client keep Academy independent of Three. A validated circuit prefix drives pure simulation, trace, diagram, Qiskit code, probabilities and sphere. Two workers handle independent sampling and channel analysis. OrbitControls changes the view only. A separate SVG fallback projects X and Z.

Fastify serves dist on loopback and runs bounded synchronous native crypto. Session authorization and room mutations are handled by Supabase. Fastify WebSocket signals cause authenticated clients to reread versioned room state. Polling remains a fallback. See [database](DATABASE.md) for schema and [testing](TEST_REPORT.md) for executable checks.
