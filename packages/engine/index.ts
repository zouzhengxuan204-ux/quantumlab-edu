import { z } from "zod";
export type C = [number, number];
export const add = ([a, b]: C, [c, d]: C): C => [a + c, b + d],
  mul = ([a, b]: C, [c, d]: C): C => [a * c - b * d, a * d + b * c],
  conj = ([a, b]: C): C => [a, -b],
  abs = ([a, b]: C) => a * a + b * b;
export const tensor = (a: C[], b: C[]) =>
  a.flatMap((x) => b.map((y) => mul(x, y)));
export const fidelity = (a: C[], b: C[]) =>
  abs(a.reduce((s, x, i) => add(s, mul(conj(x), b[i])), [0, 0] as C));
export function matrices(t = 0): Record<string, C[]> {
  const r = (a: number): C => [a, 0],
    e = (a: number): C => [Math.cos(a), Math.sin(a)],
    o = r(0),
    u = r(1),
    a = r(Math.cos(t / 2)),
    b = Math.sin(t / 2),
    h = r(Math.SQRT1_2),
    phase = (x: number) => [u, o, o, e(x)];
  return {
    I: [u, o, o, u],
    X: [o, u, u, o],
    Y: [o, [0, -1], [0, 1], o],
    Z: [u, o, o, r(-1)],
    H: [h, h, h, r(-h[0])],
    S: phase(Math.PI / 2),
    "S†": phase(-Math.PI / 2),
    T: phase(Math.PI / 4),
    "T†": phase(-Math.PI / 4),
    RX: [a, [0, -b], [0, -b], a],
    RY: [a, r(-b), r(b), a],
    RZ: [e(-t / 2), o, o, e(t / 2)],
    Phase: phase(t),
  };
}
const fixed = matrices();
export const gates = [...Object.keys(matrices()), "CX", "CZ", "SWAP", "CCX"];
const idx = z.number().int().min(0).max(4);
export const schema = z
  .object({
    n: z.number().int().min(1).max(5),
    ops: z
      .array(
        z.object({
          gate: z.enum(gates),
          q: idx,
          c: idx.optional(),
          d: idx.optional(),
          t: z.number().min(-100).max(100).optional(),
        }),
      )
      .max(64),
  })
  .refine(({ n, ops }) =>
    ops.every(
      ({ gate, q, c, d }) =>
        q < n &&
        (!["CX", "CZ", "SWAP", "CCX"].includes(gate) ||
          (c != null &&
            c < n &&
            c !== q &&
            (gate !== "CCX" || (d != null && d < n && d !== q && d !== c)))),
    ),
  );
export type Circuit = z.infer<typeof schema>;
export function simulate(input: Circuit) {
  const { n, ops } = schema.parse(input),
    v: C[] = Array.from({ length: 2 ** n }, (_, i) => [+!i, 0]);
  for (const { gate: g, q, c, d, t } of ops) {
    const m = (t === undefined ? fixed : matrices(t))[
        g === "CZ" ? "Z" : g === "CX" || g === "CCX" ? "X" : g
      ],
      bit = 1 << q,
      k = 1 << (c ?? 0);
    for (let i = 0; i < v.length; i++) {
      if (i & bit) continue;
      if (g === "SWAP") {
        if (i & k) {
          const j = i ^ bit ^ k;
          [v[i], v[j]] = [v[j], v[i]];
        }
        continue;
      }
      if (g.startsWith("C") && (!(i & k) || (g === "CCX" && !(i & (1 << d!)))))
        continue;
      const j = i | bit,
        x = v[i],
        y = v[j];
      v[i] = add(mul(m[0], x), mul(m[1], y));
      v[j] = add(mul(m[2], x), mul(m[3], y));
    }
  }
  return v;
}
export function reduced(v: C[], q: number) {
  let p = 0,
    b: C = [0, 0];
  v.forEach((x, i) => {
    if (!(i & (1 << q))) {
      p += abs(x);
      b = add(b, mul(x, conj(v[i | (1 << q)])));
    }
  });
  return {
    rho: [[p, 0], b, conj(b), [1 - p, 0]],
    xyz: [2 * b[0], -2 * b[1], 2 * p - 1] as [number, number, number],
  };
}
export function sample(v: C[], shots: number, same = false, rng = Math.random) {
  const counts = v.map(() => 0);
  for (let s = 0; s < shots; s++) {
    let r = rng(),
      i = v.findIndex((x) => (r -= abs(x)) < 0);
    if (i < 0) i = v.findLastIndex((x) => abs(x) > 0);
    if (same) {
      counts[i] = shots;
      break;
    }
    counts[i]++;
  }
  return counts;
}
export const channels = ["X", "Z", "depolarizing", "damping"] as const;
export type Channel = (typeof channels)[number];
// One local channel after a pure preparation. Accumulate outer products
// of unnormalised branches, keeping all cross-qubit correlations.
export function noisy(v: C[], q: number, kind: Channel, p: number) {
  if (
    !Number.isInteger(q) ||
    q < 0 ||
    q >= Math.log2(v.length) ||
    v.length > 32 ||
    !Number.isInteger(Math.log2(v.length)) ||
    !channels.includes(kind) ||
    !(p >= 0 && p <= 1)
  )
    throw RangeError("Invalid channel input");
  const bit = 1 << q,
    s = Math.sqrt(1 - p),
    o: C = [0, 0];
  const ops: [number, C[]][] =
    kind === "damping"
      ? [
          [1, [[1, 0], o, o, [s, 0]]],
          [p, [o, [1, 0], o, o]],
        ]
      : kind === "depolarizing"
        ? [
            [1 - (3 * p) / 4, fixed.I],
            [p / 4, fixed.X],
            [p / 4, fixed.Y],
            [p / 4, fixed.Z],
          ]
        : [
            [1 - p, fixed.I],
            [p, fixed[kind]],
          ];
  const density: C[][] = v.map(() => v.map((): C => [0, 0]));
  for (const [weight, m] of ops) {
    if (!weight) continue;
    const branch = v.map((_, i) => {
      const row = i & bit ? 2 : 0;
      return add(mul(m[row], v[i & ~bit]), mul(m[row + 1], v[i | bit]));
    });
    branch.forEach((a, i) =>
      branch.forEach(
        (b, j) =>
          (density[i][j] = add(
            density[i][j],
            mul([weight, 0], mul(a, conj(b))),
          )),
      ),
    );
  }
  const rho = partialTrace(density, q);
  const xyz: [number, number, number] = [
    2 * rho[1][0],
    -2 * rho[1][1],
    rho[0][0] - rho[3][0],
  ];
  let overlap = 0,
    purity = 0;
  density.forEach((row, i) =>
    row.forEach((a, j) => {
      purity += abs(a);
      overlap += mul(conj(v[i]), mul(a, v[j]))[0];
    }),
  );
  return {
    density,
    rho,
    xyz,
    purity,
    overlap,
    prob: density.map((row, i) => row[i][0]),
  };
}
export function partialTrace(density: C[][], q: number) {
  const bit = 1 << q;
  return [0, 1, 2, 3].map((k) =>
    density.reduce(
      (sum, _, i) =>
        i & bit
          ? sum
          : add(sum, density[i | ((k >> 1) * bit)][i | ((k & 1) * bit)]),
      [0, 0] as C,
    ),
  );
}
