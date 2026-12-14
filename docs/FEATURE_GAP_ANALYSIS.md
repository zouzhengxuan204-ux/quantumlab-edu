# Gap analysis

Baseline before this iteration. S, M and H indicate small, medium and high effort. See [comparison](OPEN_SOURCE_COMPARISON.md) for evidence and [status](IMPLEMENTATION_STATUS.md) for residual limitations. P0 covers correctness and access, P1 significant teaching improvements, P2 deeper functionality and P3 optional extensions.

|Area|Baseline|Reference|Gap and action|Benefit|Effort|Priority|Acceptance|
|---|---|---|---|---|---|---|---|
|Scientific accuracy|Visual tween|IBM / Hu|Show only gate-derived trajectories|Avoid false dynamics|M|P0|Endpoint equals reduced state, arbitrary gates jump|
|Simulation|Pure and local reduced|Aer / Cirq|Joint one-channel density|Observe decoherence|H|P0|60 channel matrices within 1e−10|
|Circuit editor|Auto-positioned panels|Quirk|Explicit grid and history checks|Keep experiment visible|S|P1|Collapse either panel without losing canvas|
|3D|Camera with continuous shortcut|Three / Fiber|Demand frame trail and cleanup|Read real rotation|M|P1|Angle changes draw path, reduced motion skips animation|
|Lessons|Shared primitives|Mathigon|Distinct model registry|Relate phase to interference|M|P1|16 reactive model labels|
|Explanations|Uniform formula density|QuantumKatas|Three explanation levels|Choose scaffolding|M|P1|Level changes example and code|
|Experiments|Mixed timing and execution|OpenSSL / Pérez-Ramos|Lattice, execute and benchmark|Separate toy and native results|M|P1|Move nearest point and verify changed signature|
|Assessment|One expected string|Moodle|Multi-item server grading|Partial credit|H|P1|Two prompts yield half then full marks|
|Lecturer|Retries overwrite|Open edX|Store earlier attempts|Review development|H|P1|Old grade visible to teacher and author only|
|Live|Shared socket process|Supabase Realtime|Verify version and reload|Consistent teaching state|M|P1|Two students sync, vote, reload and leave|
|Languages|Partial copy|Local coverage audit|Trilingual controls and hints|Reduce reading barriers|M|P1|Three dictionaries and route sweeps pass|
|Performance|Eager routes|Fiber|Separate 3D chunk|Lower course entry cost|M|P1|Academy JS below 1 MB in local run|
|Accessibility|Unnamed buttons|Browser audit|Label controls and test keyboard|Keyboard access|S|P1|Keyboard opens noise panel|
|Mobile|Navigation clipped|Browser audit|Small grid and compact tabs|Visible links|S|P1|No root overflow across tested widths|
|Persistence|Shared notebook keys|Supabase|RLS and per-user circuit slots|Private practice|M|P0|Reload retained answer, peer cannot read or write|
|Backend|Database update risk|Supabase / Moodle|Forward migrations, indexes and dependency check|Safer course changes|M|P0|Existing versions retained, role tests pass|
|Analytics|Only current summaries|Open edX|Longitudinal charts by item|Measure learning over time|H|P2|Compare attempts within a single course|
|Rendering|CSS and SVG views|Manim|Export lecture animation|Replay a worked example|H|P3|Frames match a saved experiment|
