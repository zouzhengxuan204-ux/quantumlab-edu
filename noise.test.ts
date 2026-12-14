import { it, expect } from "vitest";
import {
  channels,
  noisy,
  simulate,
  partialTrace,
  conj,
  type C,
} from "@ql/engine";
const bell = simulate({
  n: 2,
  ops: [
    { gate: "H", q: 0 },
    { gate: "CX", q: 1, c: 0 },
  ],
});
for (const k of channels)
  it(k + " preserves trace and the untouched marginal", () => {
    for (const p of [0, 0.1, 0.5, 1]) {
      const r = noisy(bell, 1, k, p);
      expect(r.prob.reduce((a, b) => a + b)).toBeCloseTo(1, 12);
      expect(partialTrace(r.density, 0)[0][0]).toBeCloseTo(0.5, 12);
      expect(r.purity).toBeLessThanOrEqual(1 + 1e-12);
      expect(r.overlap).toBeCloseTo(
        k === "damping"
          ? ((1 + Math.sqrt(1 - p)) / 2) ** 2
          : k === "depolarizing"
            ? 1 - 0.75 * p
            : 1 - p,
        12,
      );
      r.density.forEach((row, i) =>
        row.forEach((a, j) =>
          conj(a).forEach((x, b) =>
            expect(x).toBeCloseTo(r.density[j][i][b], 12),
          ),
        ),
      );
    }
  });
it("damping transfers all population to zero", () =>
  expect(
    noisy(
      [
        [0, 0],
        [0, 1],
      ] as C[],
      0,
      "damping",
      1,
    ).prob,
  ).toEqual([1, 0]));
it("invalid inputs are rejected", () =>
  expect(() => noisy(bell, 2, "X", 1)).toThrow());
