import { test, expect } from "vitest";
import {
  simulate,
  abs,
  reduced,
  sample,
  fidelity,
  tensor,
  gates,
} from "@ql/engine";
const run = (...gs: string[]) =>
  simulate({ n: 1, ops: gs.map((gate) => ({ gate, q: 0 })) });
for (const g of ["X", "Y", "Z", "H", "S", "T"])
  test(g + " squared", () =>
    expect(
      fidelity(
        run("H", g, g),
        run("H", g === "S" ? "Z" : g === "T" ? "S" : "I"),
      ),
    ).toBeCloseTo(1, 10),
  );
test("Bell GHZ", () => {
  for (let n = 2; n <= 5; n++) {
    const v = simulate({
      n,
      ops: [
        { gate: "H", q: 0 },
        ...Array.from({ length: n - 1 }, (_, i) => ({
          gate: "CX",
          q: i + 1,
          c: 0,
        })),
      ],
    });
    expect(abs(v[0])).toBeCloseTo(0.5);
    expect(abs(v.at(-1)!)).toBeCloseTo(0.5);
    expect(reduced(v, 0).xyz.map(Math.round).map(Math.abs)).toEqual([0, 0, 0]);
    expect(sample(v, 100, true, () => 0.8).at(-1)).toBe(100);
  }
});
test("phase and tensor", () => {
  expect(reduced(run("H", "S"), 0).xyz[1]).toBeCloseTo(1);
  expect(fidelity(run("X", "Z"), run("X"))).toBe(1);
  expect(tensor(run("X"), run("I")).map(abs)).toEqual([0, 0, 1, 0]);
});
test("norm", () => {
  for (const gate of gates)
    expect(
      simulate({
        n: 3,
        ops: [
          { gate: "H", q: 0 },
          { gate, q: 0, c: 1, d: 2, t: 1.1 },
        ],
      }).reduce((s, x) => s + abs(x), 0),
    ).toBeCloseTo(1, 10);
});
