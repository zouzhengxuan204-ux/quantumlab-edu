import { simulate, reduced, abs, noisy } from "@ql/engine";
export const foundations = [
  "scalar dilation",
  "ordered components and norm",
  "complex plane and modulus",
  "reflection in the real axis",
  "matrix element selector",
  "row by column products",
  "identity input and image",
  "norm-preserving rotation",
  "projection and overlap",
  "Kronecker product grid",
  "Born probabilities",
  "unit direction and zero exception",
  "ket and binary index",
  "conjugate transpose",
  "common phasor pair",
  "phase and interference outputs",
];
type Model = {
  axis: string;
  label: string;
  max: number;
  step: number;
  value: (x: number) => number;
};
const angle = (label: string, value: Model["value"]): Model => ({
  axis: "θ °",
  label,
  max: 360,
  step: 5,
  value,
});
const probability = (label: string, value: Model["value"]): Model => ({
  axis: "p",
  label,
  max: 1,
  step: 0.01,
  value,
});
const rad = (x: number) => (x * Math.PI) / 180;
const rotate = (x: number) =>
  simulate({ n: 1, ops: [{ gate: "RY", q: 0, t: rad(x) }] });
const z = (x: number) => reduced(rotate(x), 0).xyz[2];
export function interference(degrees: number, recombine = true) {
  return simulate({
    n: 1,
    ops: [
      { gate: "H", q: 0 },
      { gate: "RZ", q: 0, t: rad(degrees) },
      ...(recombine ? [{ gate: "H", q: 0 }] : []),
    ],
  });
}
const teleportOps = [
  { gate: "H", q: 0 },
  { gate: "S", q: 0 },
  { gate: "H", q: 1 },
  { gate: "CX", q: 2, c: 1 },
  { gate: "CX", q: 1, c: 0 },
  { gate: "H", q: 0 },
  { gate: "CX", q: 2, c: 1 },
  { gate: "CZ", q: 2, c: 0 },
];
export function syndrome(x: number) {
  return (x ^ (x >> 1)) & 3;
}
export function corrected(x: number) {
  return x ^ [0, 1, 4, 2][syndrome(x)];
}
const count = (
  axis: string,
  max: number,
  label: string,
  value: Model["value"],
): Model => ({ axis, max, label, value, step: 1 });
export const models: Record<string, Model> = {
  born: { ...angle("P(1)", (x) => abs(rotate(x)[1])), max: 180 },
  entropy: probability("H₂ / bit", (p) =>
    [p, 1 - p].reduce((s, a) => (a ? s - a * Math.log2(a) : s), 0),
  ),
  bloch: { ...angle("⟨Z⟩", z), max: 180 },
  hadamard: {
    ...angle("P(0)", (x) => abs(interference(x)[0])),
    axis: "φ °",
  },
  bell: angle("Tr(ρ₀²)", (x) =>
    reduced(
      simulate({
        n: 2,
        ops: [
          { gate: "RY", q: 0, t: rad(x) },
          { gate: "CX", q: 1, c: 0 },
        ],
      }),
      0,
    ).rho.reduce((s, c) => s + abs(c as [number, number]), 0),
  ),
  grover: count(
    "k",
    8,
    "P(11)",
    (k) => Math.sin(((2 * k + 1) * Math.PI) / 6) ** 2,
  ),
  readout: {
    ...probability("Pobs(1)", (e) => 0.8 * (1 - e) + 0.2 * e),
    axis: "e",
    max: 0.5,
  },
  damping: {
    ...probability(
      "P′(1)",
      (g) =>
        noisy(
          [
            [0, 0],
            [1, 0],
          ],
          0,
          "damping",
          g,
        ).prob[1],
    ),
    axis: "γ",
  },
  majority: probability("Pₗ", (p) => 3 * p * p * (1 - p) + p ** 3),
  syndrome: count("b₂b₁b₀", 7, "s", syndrome),
  compile: count("H × n", 10, "H ×", (n) => n % 2),
  teleport: count(
    "k",
    8,
    "F₂",
    (k) =>
      (1 +
        reduced(simulate({ n: 3, ops: teleportOps.slice(0, k) }), 2).xyz[1]) /
      2,
  ),
  fiber: count("L / km", 150, "T", (x) => 10 ** (-0.02 * x)),
  bb84: { ...probability("QBER", (f) => f / 4), axis: "f" },
  lattice: {
    axis: "x",
    max: 3,
    step: 0.05,
    label: "d",
    value: (x) => Math.abs(x - Math.round(x)),
  },
  kem: count("n", 10, "B", (n) => 1088 * n),
  dsa: count("n", 10, "B", (n) => 2420 * n),
  bench: count("n", 25, "N", (n) => n + 1),
  shift: angle("∂⟨Z⟩ / ∂θ", (x) => (z(x + 90) - z(x - 90)) / 2),
  cut: count("b₂b₁b₀", 7, "C", (x) =>
    [0, 1, 2].reduce((s, i) => s + (((x >> i) ^ (x >> ((i + 1) % 3))) & 1), 0),
  ),
  energy: angle("⟨Z+X⟩", (x) => {
    const [a, , b] = reduced(rotate(x), 0).xyz;
    return a + b;
  }),
};
export const registered = (name: string) =>
  foundations.includes(name) || Object.hasOwn(models, name);
