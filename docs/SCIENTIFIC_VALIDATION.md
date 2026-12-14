# SCIENTIFIC VALIDATION

q0 is least significant. Complex pairs [real, imaginary], row-major matrices, column ket, chronological gates. For each zero-target index pair apply U to both original amplitudes simultaneously. Local rho01 sums a0 conjugate(a1) over environment indices. Bloch components are 2 Re, −2 Im, rho00−rho11. A Bell marginal is I/2. Camera motion changes the view only. For RX, RY, RZ and Phase on the observed wire, line samples are the SO(3) rotation of the previous reduced vector from 0 to the supplied angle. Phase and RZ differ by a global phase. The arrow is the final state. Discrete gates are never interpolated. At the center there is no direction, and azimuth at either pole is undefined. Z measurement samples joint strings. Repeat mode selects one projector for the entire batch. Global equivalence for normalized pure states uses fidelity near one (absolute tolerance 1e−10). BB84 simulates intercept/resend and independent readout flips, disclosing every sifted bit. No secure key output. Reference harness uses 60 seeded cases and Aer GHZ.

## One local noisy channel

For a normalized pure circuit output ψ, accumulate ρ′ = Σᵢ (Kᵢ ψ)(Kᵢ ψ)†. Each 2 by 2 operator acts on the selected bit. Index pairs differing only at that bit implement the tensor identity on all other wires. The branch states remain unnormalized. Trace out other wires by summing entries with equal environment indices. The channel worker is distinct from ideal sampling. It returns a local matrix, exact joint diagonal, signed local axes, pure-reference fidelity ⟨ψ|ρ′|ψ⟩, global purity Tr(ρ′²) and 1,000 fresh draws from the diagonal.

- Bit and phase flips mix I with X or Z in probabilities 1−p and p. At p=1 the error is deterministic.
- Depolarization uses I weight 1−3p/4 and X, Y, Z weights p/4. This matches Aer depolarizing_error(p,1). At p=1 the selected bit is maximally mixed. The total nonidentity Pauli probability is 3p/4.
- Damping uses diag(1,√(1−p)) and √p |0⟩⟨1|. Excited population falls by factor 1−p. The UI limits p to [0,1].
- The entanglement display uses −Σ λ log₂ λ for the eigenvalues (1 ± ‖r‖)/2 of a single wire in the ideal joint pure state. The fidelity of a wire to +i is (1+y)/2. These quantities are distinct from noisy global purity.

A single Measure click projects every wire. Run shots uses independent preparations unless repeat is selected. Reprepare clears projection and sample counts. The side experiment always applies one noise channel after the ideal prefix. Its samples are independent of the ideal chart. Mid-circuit feedback, composed noisy channels, continuous decoherence and physical device calibration remain out of scope for this kernel.

## Reproduction

Qiskit 2.6.3, Aer 0.18.4. test_reference.py uses seed 210 for 60 depth-24 preparations over n=1…5, seed 651 for 60 noisy cases including complex rotations and entanglers, and an Aer GHZ sanity check. Compare elementwise with absolute tolerance 10⁻¹⁰ and relative tolerance zero on the generated matrices and vectors. GHZ uses NumPy allclose defaults. Do not demand identical finite-shot counts. See [sources](ACADEMIC_REFERENCES.md) and [execution results](TEST_REPORT.md).
