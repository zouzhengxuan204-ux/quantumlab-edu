import { useState } from "react";
import {
  models,
  foundations,
  corrected,
  interference,
} from "./curriculum/models";
import { tr } from "./language";
import { download, MathView } from "./ui";
import Visual from "./visual";
function Matrix() {
  const [x, X] = useState(2),
    [y, Y] = useState(3);
  return (
    <>
      <h3>{tr("Matrix workbench", "矩阵工作台", "Meja matriks")}</h3>
      {[x, y].map((v, j) => (
        <label key={j}>
          {tr("Entry", "元素", "Unsur")} {j + 1} · {v}
          <input
            type="range"
            min="-5"
            max="5"
            value={v}
            onChange={(e) => (j ? Y : X)(+e.target.value)}
          />
        </label>
      ))}
      <MathView
        s={
          "\\begin{pmatrix}" +
          x +
          "&" +
          y +
          "\\\\0&1\\end{pmatrix}\\begin{pmatrix}3&1\\\\4&2\\end{pmatrix}=\\begin{pmatrix}" +
          (3 * x + 4 * y) +
          "&" +
          (x + 2 * y) +
          "\\\\4&2\\end{pmatrix}"
        }
      />
      <p>
        {tr("Row 1 × column 1", "第 1 行 × 第 1 列", "Baris 1 × lajur 1")} → (
        {x}) × 3 + ({y}) × 4 = {3 * x + 4 * y}
      </p>
      <p>
        {tr("Row 1 × column 2", "第 1 行 × 第 2 列", "Baris 1 × lajur 2")} → (
        {x}) × 1 + ({y}) × 2 = {x + 2 * y}
      </p>
    </>
  );
}
const display = (x: number) => +x.toFixed(5);
function Phasors({ phase }: { phase: number }) {
  const before = interference(phase, false),
    after = interference(phase);
  return (
    <figure style={{ margin: "12px 0" }}>
      <figcaption>
        {tr(
          "Complex amplitudes before and after the final H",
          "最后一个 H 门前后的复振幅",
          "Amplitud kompleks sebelum dan selepas H terakhir",
        )}
      </figcaption>
      <svg
        viewBox="0 0 376 126"
        role="img"
        aria-label={JSON.stringify(
          [...before, ...after].map((z) => z.map(display)),
        )}
        style={{ height: "auto", width: "100%" }}
      >
        {[...before, ...after].map(([r, i], j) => {
          const x = 43 + 92 * j + (j > 1 ? 14 : 0),
            y = 54;
          return (
            <g key={j} transform={"translate(" + x + " " + y + ")"}>
              <circle r={34} fill="none" stroke="currentColor" opacity=".25" />
              <path
                d="M-39 0H39 M0 -39V39"
                stroke="currentColor"
                opacity=".32"
              />
              <line
                x2={34 * r}
                y2={-34 * i}
                stroke="var(--a)"
                strokeWidth="3"
              />
              <circle cx={34 * r} cy={-34 * i} r="4" fill="#ffae56" />
              <text
                y={59}
                textAnchor="middle"
                fill="currentColor"
                fontSize="13"
              >
                |{j % 2}⟩ · {+(100 * (r * r + i * i)).toFixed(1)}%
              </text>
            </g>
          );
        })}
        <text
          x="188"
          y="58"
          fill="currentColor"
          textAnchor="middle"
          fontSize="12"
        >
          H →
        </text>
      </svg>
    </figure>
  );
}
function Sweep({ name }: { name: string }) {
  const m = models[name],
    min = name === "bench" ? 1 : 0;
  const [values, set] = useState([min]),
    x = values.at(-1)!,
    y = m.value(x);
  const points = Array.from(
    { length: Math.round((m.max - min) / m.step) + 1 },
    (_, i) => m.value(min + i * m.step),
  );
  const lo = Math.min(0, ...points),
    hi = Math.max(1, ...points),
    px = (i: number) => 44 + (304 * i) / (points.length - 1),
    py = (v: number) => 128 - (108 * (v - lo)) / (hi - lo);
  const col = Math.round((x - min) / m.step);
  const change = (v: number) =>
    set((old) => [
      ...old.slice(-99),
      display(Math.min(m.max, Math.max(min, v))),
    ]);
  const bits = x.toString(2).padStart(3, "0");
  const axis = m.axis === "b₂b₁b₀" ? bits : x;
  const diagram = name === "syndrome" || name === "cut";
  return (
    <div className="visual sweep" data-concept={name}>
      <div className="head">
        <b>
          {m.axis} = {axis}
        </b>
        <b>
          {m.label} = {display(y)}
        </b>
      </div>
      <svg
        viewBox="0 0 380 156"
        role="img"
        aria-label={m.label + " = " + display(y) + " · " + axis}
      >
        {[lo, (lo + hi) / 2, hi].map((v, i) => (
          <g key={i}>
            <path
              stroke="currentColor"
              opacity=".17"
              d={"M44 " + py(v) + "h304"}
            />
            <text
              fill="currentColor"
              textAnchor="end"
              x="39"
              y={py(v) + 4}
              fontSize="11"
            >
              {+v.toFixed(3)}
            </text>
          </g>
        ))}
        {points.length < 35 ? (
          points.map((v, i) => (
            <line
              key={i}
              x1={px(i)}
              x2={px(i)}
              y1={py(0)}
              y2={py(v)}
              stroke="var(--a)"
              strokeWidth={Math.min(15, 190 / points.length)}
              opacity={col === i ? 1 : 0.48}
            />
          ))
        ) : (
          <polyline
            points={points.map((v, i) => px(i) + "," + py(v)).join(" ")}
            stroke="var(--a)"
            strokeWidth="2.5"
            fill="none"
          />
        )}
        {name === "majority" && (
          <line
            x1={44}
            x2={348}
            y1={py(0)}
            y2={py(1)}
            stroke="currentColor"
            strokeDasharray="3 5"
          />
        )}
        <line
          x1={px(col)}
          x2={px(col)}
          y1={py(y)}
          y2={128}
          stroke="currentColor"
          strokeDasharray="3 4"
        />
        <circle r="5" fill="#ffae56" cx={px(col)} cy={py(y)} />
        <g fill="currentColor" fontSize="12" textAnchor="middle">
          <text x="44" y="149">
            {min}
          </text>
          <text x="196" y="149">
            {m.axis}
          </text>
          <text x="348" y="149">
            {m.max}
          </text>
        </g>
      </svg>
      {diagram && (
        <div className="coords">
          {name === "syndrome" ? (
            <code>
              {bits} → s = {y.toString(2).padStart(2, "0")} →{" "}
              {corrected(x).toString(2).padStart(3, "0")}
            </code>
          ) : (
            <svg viewBox="0 0 280 95" style={{ height: 100 }}>
              {[0, 1, 2].map((i) => {
                const a = [70, 140, 210],
                  b = [79, 15, 79],
                  j = (i + 1) % 3;
                return (
                  <g key={i}>
                    <line
                      x1={a[i]}
                      y1={b[i]}
                      x2={a[j]}
                      y2={b[j]}
                      stroke={bits[i] === bits[j] ? "var(--line)" : "var(--a)"}
                      strokeWidth="4"
                    />
                    <text
                      x={a[i]}
                      y={b[i] + 5}
                      fill="currentColor"
                      textAnchor="middle"
                      stroke="var(--panel)"
                      strokeWidth="4"
                      paintOrder="stroke"
                    >
                      {bits[i]}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      )}
      {name === "hadamard" && <Phasors phase={x} />}
      {name === "compile" && (
        <pre>
          {"H ".repeat(x) || "I"} → {y ? "H" : "I"}
        </pre>
      )}
      {name === "teleport" && (
        <code>
          {["|000⟩", "H₀", "S₀", "H₁", "CX₁₂", "CX₀₁", "H₀", "CX₁₂", "CZ₀₂"]
            .slice(0, x + 1)
            .join(" → ")}
        </code>
      )}
      <input
        aria-label={m.axis}
        type="range"
        min={min}
        max={m.max}
        step={m.step}
        value={x}
        onChange={(e) => change(+e.target.value)}
      />
      <div className="flex">
        <button disabled={x <= min} onClick={() => change(x - m.step)}>
          −
        </button>
        <button disabled={x >= m.max} onClick={() => change(x + m.step)}>
          +
        </button>
        <button
          disabled={values.length < 2}
          onClick={() => set(values.slice(0, -1))}
        >
          {tr("Back", "上一步", "Kembali")}
        </button>
        <button
          onClick={() =>
            download(
              name + ".csv",
              [[m.axis, m.label], ...values.map((x) => [x, m.value(x)])]
                .map((a) => a.join(","))
                .join("\n"),
            )
          }
        >
          CSV ↓
        </button>
      </div>
      <p>
        {values
          .slice(-4)
          .map((v) => v + " → " + display(m.value(v)))
          .join("　")}
      </p>
    </div>
  );
}
export default function Activity({ model }: { model: string }) {
  const i = foundations.indexOf(model);
  return i >= 0 ? (
    <>
      <Visual i={i} />
      {i === 5 && <Matrix />}
    </>
  ) : (
    <Sweep name={model} />
  );
}
