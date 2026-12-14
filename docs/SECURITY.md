# Local evaluation boundaries

Loopback host restriction, CSP, JSON limit 4096 bytes and 12 benchmark requests/min/IP. One warm-up and 1–25 serial iterations. No private bytes in result payloads. Secrets live transiently in Node/OpenSSL memory with no guarantee of immediate zeroization. Use synthetic messages.

Auth and row restrictions are exercised against the isolated local project. Academic notes and circuits remain in local storage with distinct keys. No encryption at rest in the browser. Do not use personal records on shared machines. Before network use, review TLS, origin restrictions, user provisioning, rate limits, identity and data retention. See [authentication](AUTHENTICATION.md).
