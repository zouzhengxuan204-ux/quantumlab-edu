import { useState } from "react";
import { gates, simulate, abs, type Circuit } from "@ql/engine";
import { fmt, MathView } from "./ui";
import { tr } from "./language";
export default function Gates() {
  const [g, G] = useState("H"),
    [angle, A] = useState(90),
    [input, I] = useState(0),
    [plus, P] = useState(false),
    [answer, R] = useState(""),
    [step, S] = useState(true);
  const n = g === "CCX" ? 3 : ["CX", "CZ", "SWAP"].includes(g) ? 2 : 1,
    size = 2 ** n;
  const op = { gate: g, q: 0, c: 1, d: 2, t: (angle * Math.PI) / 180 };
  function basis(k: number): Circuit["ops"] {
    return Array.from({ length: n }, (_, q) => ({ gate: "X", q })).filter(
      (o) => k & (1 << o.q),
    );
  }
  const ops = basis(input);
  if (plus) ops.push({ gate: "H", q: 0 });
  const before = simulate({ n, ops }),
    after = simulate({ n, ops: [...ops, op] });
  const columns = Array.from({ length: size }, (_, k) =>
    simulate({ n, ops: [...basis(k), op] }),
  );
  const vec = (v: typeof before) =>
    v
      .map((x, i) =>
        abs(x) > 1e-12
          ? "(" + fmt(x) + ")|" + i.toString(2).padStart(n, "0") + "⟩"
          : "",
      )
      .filter(Boolean)
      .join(" + ");
  return (
    <details className="visual">
      <summary>
        {tr("Gate transformations", "量子门变换", "Transformasi get")}
      </summary>
      <select
        aria-label="Gate"
        value={g}
        onChange={(e) => {
          G(e.target.value);
          I(0);
          R("");
        }}
      >
        {gates.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <select
        aria-label="Input"
        value={input}
        onChange={(e) => {
          I(+e.target.value);
          R("");
        }}
      >
        {columns.map((_, k) => (
          <option key={k} value={k}>
            |{k.toString(2).padStart(n, "0")}⟩
          </option>
        ))}
      </select>
      <label>
        <input
          type="checkbox"
          checked={plus}
          onChange={() => {
            P(!plus);
            R("");
          }}
        />{" "}
        H(q0)
      </label>
      {["RX", "RY", "RZ", "Phase"].includes(g) && (
        <label>
          θ {angle}°
          <input
            type="range"
            min="-180"
            max="180"
            value={angle}
            onChange={(e) => {
              A(+e.target.value);
              R("");
            }}
          />
        </label>
      )}
      <MathView
        s={
          "\\begin{pmatrix}" +
          columns
            .map((_, r) => columns.map((col) => fmt(col[r])).join("&"))
            .join("\\\\") +
          "\\end{pmatrix}"
        }
      />
      <code>
        {vec(before)} → {g}({n === 3 ? "q2, " : ""}
        {n >= 2 ? "q1, " : ""}q0) → {step ? vec(after) : "?"}
      </code>
      <div>
        <button onClick={() => S(!step)}>{step ? "←" : "→"}</button>
        <button
          onClick={() => {
            A(90);
            I(0);
            P(false);
            S(false);
            R("");
          }}
        >
          ↺
        </button>
      </div>
      {(step ? after : before).map((x, i) => (
        <div key={i}>
          {i.toString(2).padStart(n, "0")} <progress max="1" value={abs(x)} />{" "}
          {(100 * abs(x)).toFixed(2)}%
        </div>
      ))}
      <label>
        P({"0".repeat(n)}) %{" "}
        <input
          type="number"
          value={answer}
          onChange={(e) => R(e.target.value)}
        />
      </label>
      {answer !== "" &&
        (Math.abs(+answer - abs(after[0]) * 100) < 0.01 ? "✓" : "↻")}
    </details>
  );
}
