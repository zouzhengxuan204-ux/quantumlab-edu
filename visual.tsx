import { useState } from "react";
import { tr } from "./language";
export const registry = [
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
] as const;
export default function Visual({ i }: { i: number }) {
  const [u, U] = useState(3),
    [v, V] = useState(4),
    t = (u * Math.PI) / 6,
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
        r
          ? "v / ‖v‖ = (" + f(u / r) + ", " + f(v / r) + ")"
          : tr(
              "Zero has no direction",
              "零向量不能归一化",
              "Vektor sifar tidak boleh dinormalkan",
            ),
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
  const angle = [7, 8, 14, 15].includes(i),
    binary = [4, 9, 12].includes(i),
    scale = Math.max(1, ...values.map(Math.abs)),
    xy = [0, 1, 2, 3, 6, 7, 8, 11, 13, 14].includes(i);
  return (
    <div className="visual" data-concept={registry[i]}>
      <svg
        viewBox="0 0 340 152"
        role="img"
        aria-label={formula}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (!e.buttons || ![1, 2, 3, 6, 11].includes(i)) return;
          const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(
            e.currentTarget.getScreenCTM()!.inverse(),
          );
          const clamp = (x: number) => Math.max(-6, Math.min(6, Math.round(x)));
          U(clamp((pt.x - 170) / 10));
          V(clamp((76 - pt.y) / 10));
        }}
      >
        {i === 14 || i === 15 ? (
          <g fill="currentColor" textAnchor="middle">
            {[0, 1].map((k) => {
              const turns = i === 14 || k === 1;
              return (
                <g key={k} transform={"translate(" + (54 + k * 104) + " 70)"}>
                  <circle
                    r="39"
                    stroke="currentColor"
                    fill="none"
                    opacity=".45"
                  />
                  <path
                    d="M-45 0H45 M0 -45V45"
                    stroke="currentColor"
                    opacity=".26"
                  />
                  <line
                    x2={turns ? 39 * c : 39}
                    y2={turns ? -39 * s : 0}
                    stroke="var(--a)"
                    strokeWidth="3"
                  />
                  <circle
                    cx={turns ? 39 * c : 39}
                    cy={turns ? -39 * s : 0}
                    r="4"
                    fill="var(--a)"
                  />
                  <text y="65">{"|" + k + "⟩"}</text>
                </g>
              );
            })}
            <text x="221" y="75">
              {i === 15 ? "H →" : "→"}
            </text>
            {values.map((val, j) => (
              <g key={j}>
                <rect
                  x={248 + j * 45}
                  y={108 - 89 * val}
                  width="30"
                  height={89 * val}
                  fill="var(--a)"
                />
                <text x={263 + j * 45} y="135">
                  {j}
                </text>
              </g>
            ))}
          </g>
        ) : i === 9 ? (
          <g textAnchor="middle" fill="currentColor">
            {[0, 1].map((k) => (
              <g key={k}>
                <text x={145 + 74 * k} y="20">
                  {"|" + k + "⟩"}
                </text>
                <text x="80" y={61 + 58 * k}>
                  {"|" + k + "⟩"}
                </text>
              </g>
            ))}
            {values.map((val, k) => (
              <g key={k}>
                <rect
                  x={113 + 74 * (k % 2)}
                  y={29 + 58 * (k >> 1)}
                  rx="5"
                  width="64"
                  height="48"
                  fill={val ? "#047b92" : "#283951"}
                />
                <text
                  x={145 + 74 * (k % 2)}
                  y={60 + 58 * (k >> 1)}
                  fill="white"
                >
                  {"|" + k.toString(2).padStart(2, "0") + "⟩"}
                </text>
              </g>
            ))}
          </g>
        ) : i === 13 ? (
          <g fill="currentColor" textAnchor="middle" fontSize="18">
            <text x="70" y="54">
              {u}
            </text>
            <text x="70" y="100">
              {v}i
            </text>
            <path
              d="M47 27H34V121H47 M93 27H106V121H93 M195 47H185V101H195 M299 47H309V101H299"
              stroke="var(--a)"
              fill="none"
              strokeWidth="2"
            />
            <text x="145" y="78">
              † →
            </text>
            <text x="215" y="80">
              {u}
            </text>
            <text x="273" y="80">
              {-v}i
            </text>
          </g>
        ) : xy ? (
          <g transform="translate(170 76)">
            <path
              d="M-150 0H150 M0 -70V70"
              stroke="currentColor"
              opacity=".35"
            />
            {angle && (
              <circle r="60" stroke="currentColor" fill="none" opacity=".4" />
            )}
            {i === 2 && (
              <>
                <text fill="currentColor" x="105" y="-8">
                  Re
                </text>
                <text fill="currentColor" x="12" y="-54">
                  Im
                </text>
                <path
                  d={"M0 0H" + 10 * u + "V" + -10 * v}
                  fill="none"
                  stroke="currentColor"
                  strokeDasharray="4 3"
                />
              </>
            )}
            {i === 0 && (
              <path d="M0 0L5 -10" stroke="#de8b44" strokeWidth="6" />
            )}
            {i === 3 && (
              <path
                d={"M0 0L" + u * 10 + " " + -v * 10}
                stroke="#c29aff"
                strokeWidth="3"
              />
            )}
            {[6, 11].includes(i) && (
              <circle
                cx={10 * u}
                cy={-10 * v}
                r="6"
                fill="none"
                stroke="#c29aff"
              />
            )}
            {(() => {
              let x = angle
                  ? 60 * c
                  : values[0] * (i === 11 ? 60 : i === 0 ? 5 : 10),
                y = angle
                  ? -60 * s
                  : -values[1] * (i === 11 ? 60 : i === 0 ? 5 : 10);
              return (
                <>
                  <path
                    stroke="var(--a)"
                    strokeWidth="3"
                    d={"M0 0L" + x + " " + y}
                  />
                  <circle cx={x} cy={y} r="5" fill="var(--a)" />
                  {i === 8 && (
                    <path
                      d={"M" + x + " " + y + "V0H0"}
                      stroke="#ffb453"
                      strokeWidth="3"
                      fill="none"
                    />
                  )}
                </>
              );
            })()}
          </g>
        ) : (
          values.map((x, j) => (
            <g
              key={j}
              transform={
                "translate(" +
                (i === 4
                  ? 100 + (j % 2) * 75
                  : (values.length === 2 ? 92 : 24) + j * 76) +
                " " +
                (i === 4 ? 18 + Math.floor(j / 2) * 62 : 0) +
                ")"
              }
            >
              {i === 4 ? (
                <rect
                  width="66"
                  height="56"
                  fill={2 * a + b === j ? "#047b92" : "#283951"}
                />
              ) : (
                <rect
                  y={65 - (48 * Math.max(0, x)) / scale}
                  width="58"
                  height={(48 * Math.abs(x)) / scale}
                  fill="var(--a)"
                />
              )}
              <text
                x="30"
                y={i === 4 ? 34 : 136}
                textAnchor="middle"
                fill={i === 4 ? "white" : "currentColor"}
              >
                {i === 4
                  ? ""
                  : i === 5
                    ? "c" + (j + 1) + " "
                    : j.toString(2).padStart(values.length === 4 ? 2 : 1) +
                      " · "}
                {f(x)}
              </text>
            </g>
          ))
        )}
      </svg>
      <div className="math">{formula}</div>
      {[u, v].slice(0, angle || i === 0 || i === 10 ? 1 : 2).map((x, j) => (
        <label key={j}>
          {angle
            ? "t = " + x * 30 + "°"
            : binary
              ? ["a", "b"][j] + " = " + [a, b][j]
              : ["x", "y"][j] + " = " + x}
          <input
            aria-label={"parameter " + j}
            type="range"
            min={binary ? 0 : -6}
            max={binary ? 1 : 6}
            value={binary ? [a, b][j] : x}
            onChange={(e) => (j ? V : U)(+e.target.value)}
          />
        </label>
      ))}
    </div>
  );
}
