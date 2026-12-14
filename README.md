# QuantumLab · Professional Edition
Local teaching build. Node 24.22.1 and npm 11 tested. From this directory in PowerShell:

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run dev
```

Open http://127.0.0.1:3100 and keep the terminal running. Ctrl+C stops it. Dev rebuilds once per launch. For an existing build use npm.cmd start. Use the same port and hostname to retain browser storage. No account needed. legacy.html preserves the original attachment.

## Student
Pick Bell pair, predict the two bit strings, step back to H, advance, compare 1000 shots with repeated collapsed measurements. Reprepare clears the readout. The plus on a wire selects its target. Click a gate in the library to append or drag to a wire. Ctrl+C copies the last executed gate and Ctrl+V appends it. Save before navigating. Load with Restore on the same origin or import a circuit JSON. Reducing wire count removes affected gates. Undo restores them. Use Advanced to inspect matrices and Python. On mobile use Tools, Lab, Results and Actions.

## Lecturer
Present enlarges text. Demonstrate interference before measuring. Compare BB84 with and without Eve over several batches. Use only synthetic messages in PQC. Print results via browser Save as PDF. For local live teaching and verified accounts follow [Supabase setup](docs/SUPABASE_SETUP.md) before building. The guest build omits Classroom. See [Lecturer guide](docs/LECTURER_GUIDE.md) and [Student guide](docs/STUDENT_GUIDE.md).

## Validation and deployment
npm run build checks types and compiles. npm run lint currently checks types only. With Edge installed and port free, create ../work and run node browser.mjs. For references install qiskit qiskit-aer pytest then run python -m pytest test_reference.py. Docker Compose alternative: docker compose up --build. Local use only. Read [implementation status](docs/IMPLEMENTATION_STATUS.md), [evidence](docs/TEST_REPORT.md) and [limitations](docs/KNOWN_LIMITATIONS.md) before evaluation.
