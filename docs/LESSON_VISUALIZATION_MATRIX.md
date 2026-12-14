# Academy visualization registry

Registry and drawing branches live in visual.tsx, examples in guide.tsx, assessment prompts in labs.tsx. Several lessons reuse axes, sliders or bars. The linked model and check distinguish the concepts.

|ID|Visualization|Guided check|Example|
|---|---|---|---|
|0|scalar dilation|Try −2. Both signs change, unlike a relative phase.|2(1,2) = (2,4)|
|1|ordered components and norm|Negate x. Length survives a reflection.|‖(5,12)‖ = 13|
|2|complex plane and modulus|Set x to zero. The imaginary part still contributes.|\|2−i\|² = 5|
|3|reflection in the real axis|Reflect across the real axis. The real part stays fixed.|(1−2i)* = 1+2i|
|4|matrix element selector|Swap the indices. Slider bits count from zero.|A₁₂ = 2|
|5|row by column products|Set x to 1 and y to 0. This selects a row, not a column.|(1,0)B = (3,1)|
|6|identity input and image|Move the endpoint. An identity operation preserves it even away from zero.|I(2,−1) = (2,−1)|
|7|norm-preserving rotation|Rotate by 90°. Norm stays one even though the state changes.|H†H = I|
|8|projection and overlap|Find 90°. Zero overlap means orthogonality, not a zero vector.|⟨0\|+⟩ = 1/√2|
|9|Kronecker product grid|Swap the wires. The right bit has weight one.|\|0⟩ ⊗ \|1⟩ = \|01⟩|
|10|Born probabilities|Try ±3. The sign disappears in this basis.|\|0.8\|² = 0.64|
|11|unit direction and zero exception|Try (0,0). No normalization exists for zero.|(1,1)/√2 ≈ (0.707,0.707)|
|12|ket and binary index|Set only b. The index is one, even with two wires.|\|11⟩ ↔ 3|
|13|conjugate transpose|Set y to 2. Transposing alone misses conjugation.|(1,i)† = (1,−i)|
|14|common phasor pair|Rotate to 180°. A shared minus sign changes no outcome statistics.|i\|+⟩ → P(1) = ½|
|15|phase and interference outputs|Compare 0° with 180°. H turns a relative sign into a detectable difference.|φ = π/2 → P(0) = ½|

Browser criteria in coverage.mjs require each ID to select a distinct model name, a rendered SVG, no KaTeX error in the default lesson, and a changed numerical SVG label on moving parameter 0. This smoke check does not establish mathematical equivalence. Separate circuit, BB84, channel and lattice activities are listed in [the teaching sequence](EDUCATIONAL_DESIGN.md).
