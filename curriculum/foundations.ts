export function foundationResult(
  i: number,
  u: number,
  v: number,
  zero: string,
) {
  const t = (u * Math.PI) / 6,
    c = Math.cos(t),
    s = Math.sin(t),
    r = Math.hypot(u, v),
    f = (n: number) => Number(n.toFixed(3)),
    a = Math.floor(Math.abs(u)) % 2,
    b = Math.floor(Math.abs(v)) % 2;
  const [formula, values] = (
    [
      ["a(1,2) = (" + u + ", " + 2 * u + ")", [u, 2 * u]],
      ["‖v‖ = √(" + u * u + " + " + v * v + ") = " + f(r), [u, v]],
      ["|z|² = " + f(r * r), [u, v]],
      ["z* = " + u + " − (" + v + ")i", [u, -v]],
      ["A[" + (a + 1) + "," + (b + 1) + "] = " + (2 * a + b + 1), [1, 2, 3, 4]],
      [
        "AB → (" + (3 * u + 4 * v) + ", " + (u + 2 * v) + ")",
        [3 * u + 4 * v, u + 2 * v],
      ],
      ["I · (" + u + ", " + v + ") = (" + u + ", " + v + ")", [u, v]],
      ["R(t) · (1,0) → (" + f(c) + ", " + f(s) + ") · ‖ψ‖² = 1", [c, s]],
      ["(1,0) · (cos t,sin t) = " + f(c), [c, 0]],
      [
        "|" + a + "⟩ ⊗ |" + b + "⟩ = |" + a + b + "⟩",
        [0, 1, 2, 3].map((k) => +(k === 2 * a + b)),
      ],
      [
        "P(0) = (" + f(u / 6) + ")² ≈ " + f((u / 6) ** 2),
        [(u / 6) ** 2, 1 - (u / 6) ** 2],
      ],
      [
        r ? "v / ‖v‖ = (" + f(u / r) + ", " + f(v / r) + ")" : zero,
        r ? [u / r, v / r] : [0, 0],
      ],
      [
        "|" + a + b + "⟩ ↔ " + (2 * a + b),
        [0, 1, 2, 3].map((k) => +(k === 2 * a + b)),
      ],
      ["⟨ψ| = (" + u + ", " + -v + "i) · ⟨ψ|ψ⟩ = " + f(r * r), [u, -v]],
      ["t = " + u * 30 + "° · eⁱᵗ |+⟩ · P(0) = P(1) = ½", [0.5, 0.5]],
      [
        "H (|0⟩ + eⁱᵗ|1⟩)/√2 · P(0) = " + f((1 + c) / 2),
        [(1 + c) / 2, (1 - c) / 2],
      ],
    ] as [string, number[]][]
  )[i];

  return { a, b, c, s, formula, values, f };
}
