# Local performance · 2026-12-14

Windows, Node 24.22.1 and headless Chromium using software WebGL. profile.mjs loads Academy in fresh browser contexts and waits for an SVG. It then navigates to Studio and waits for a canvas or fallback, and requests the algorithm list. Timing includes browser automation and scheduling. These are individual observations on a shared host, not percentiles or physical phone results.

|Observation|Before|After|
|---|---:|---:|
|Academy JS encoded bytes|1,888,557|910,420|
|Academy SVG, 1366 px, ms|1006.9|951.9|
|Academy SVG, 390 px, ms|514.1|412.4|
|Transition to sphere DOM, 1366 px, ms|575.3|374.5|
|Transition to sphere DOM, 390 px, ms|85.1|342.9|
|Approximate heap reported by Chromium, MB|11.2|10.0|
|GET algorithms, desktop / narrow, ms|5.1 / 4.3|1.6 / 1.5|
|64 operations, mean ms for 1 / 2 / 3 / 4 / 5 wires|0.338 / 0.307 / 0.381 / 0.495 / 0.973|0.129 / 0.125 / 0.151 / 0.219 / 0.345|

Academy entry transfers 51.8% fewer JS bytes by deferring the lab, classroom and Three code. Opening the sphere from the narrow Academy page cost an additional 258 ms in this run. The final sphere chunk is still 941 kB and the shared chunk 614 kB uncompressed. Heap counters are bucketed. Timing improvements may include different machine load. No API throughput improvement is inferred.

The kernel test warms up 30 times then runs 500 validated 64-gate circuits per size. Fixed matrices can be reused. Five wires require 32 complex amplitudes and 1,024 density entries. Every extra wire multiplies density storage by four. Keep this measured envelope and the 64-step editor guard. No claim about larger simulations or all student devices. Offload channel calculations and sampling to workers. No Wasm runtime introduced.

Additional observations without prior baselines

- Camera drag with 20 Playwright pointer steps took 333.5 ms at 1366 px and 328.5 ms at 390 px. These timings include input pacing and do not measure GPU frame rate.
- Teacher click through student DOM was 196–323 ms in three local runs, 305 ms in the final run. This includes event dispatch and a permission-checked database round trip. No remote WAN test.
- EXPLAIN ANALYZE on the local course task lookup ordered by creation time took 0.106 ms execution and 0.411 ms planning over 10 rows. PostgreSQL selected a sequential scan. New indexes have no demonstrated large-dataset speedup yet.
