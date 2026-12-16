import { useOwner, circuitKey } from "./session";
import { tx } from "./i18n";
import { useState as state, useEffect, useRef } from "react";
import {
  simulate,
  schema,
  abs,
  reduced,
  gates,
  matrices,
  type Circuit,
  type C,
} from "@ql/engine";
import Sphere from "./sphere";
import { MathView, download, fmt } from "./ui";
import { tr } from "./language";
import Noise from "./noise";
import { useMemo } from "react";
const presets: Record<string, [number, string, string]> = {
  Superposition: [
    1,
    "H0",
    tx("Mix |0⟩ and |1⟩ equally. Predict the result of a second H."),
  ],
  "Bell pair": [
    2,
    "H0 CX10",
    tx(
      "Create two correlated bits. Inspect q0 alone, then compare the joint counts.",
    ),
  ],
  "Phase flip": [
    1,
    "H0 Z0 H0",
    tx("Z reverses one sign. The second H cancels the zero outcome."),
  ],
  "GHZ state": [
    3,
    "H0 CX10 CX20",
    tx("Extend a Bell pair with a second controlled flip."),
  ],
  Teleportation: [
    3,
    "H0 S0 H1 CX21 CX10 H0 CX21 CZ20",
    tx(
      "Coherent version. Prepare +i, share a pair, change basis and apply controlled corrections. Inspect q2.",
    ),
  ],
  "Superdense coding": [
    2,
    "H0 CX10 X0 Z0 CX10 H0",
    tx("Encode 11 using X and Z. Decode with CX and H."),
  ],
  "Deutsch–Jozsa": [
    2,
    "X1 H0 H1 CX10 H0",
    tx("Prepare a minus ancilla. A balanced oracle kicks back phase. Read q0."),
  ],
  "Grover search": [
    2,
    "H0 H1 CZ10 H0 H1 X0 X1 CZ10 X0 X1 H0 H1",
    tx("Mark 11 by phase, then reflect about the uniform state."),
  ],
  "Double H": [
    1,
    "H0 H0",
    tr(
      "Step back to see the superposition. The second H cancels the amplitude of |1⟩.",
      "退回一步观察叠加态。第二个 H 让 |1⟩ 的振幅相消。",
      "Undur untuk melihat superposisi. H kedua membatalkan amplitud |1⟩.",
    ),
  ],
};
function preset(name: string): Circuit {
  let [n, s] = presets[name];
  return {
    n,
    ops: s.split(" ").map((w) => {
      let [, gate, q, c] = w.match(/^([A-Z]+)(\d)(\d)?$/)!;
      return { gate, q: +q, c: c ? +c : undefined };
    }),
  };
}
type Op = Circuit["ops"][number];
const params = ["RX", "RY", "RZ", "Phase"],
  multi = ["CX", "CZ", "SWAP", "CCX"];
export function code({ n, ops }: Circuit) {
  return (
    "from qiskit import QuantumCircuit\nqc = QuantumCircuit(" +
    n +
    ")\n" +
    ops
      .map(
        ({ gate: g, q, c, d, t }) =>
          "qc." +
          ({ "S†": "sdg", "T†": "tdg", Phase: "p", I: "id" }[g] ||
            g.toLowerCase()) +
          "(" +
          [
            ...(params.includes(g)
              ? [t ?? 0]
              : g === "CCX"
                ? [d, c]
                : multi.includes(g)
                  ? [c]
                  : []),
            q,
          ].join(", ") +
          ")",
      )
      .join("\n")
  );
}
const explain: Record<string, string> = {
  H: tx("Mix the two amplitudes. Equal signs reinforce zero."),
  X: tx("Swap zero and one."),
  Z: tx("Reverse the sign of the one amplitude."),
  Y: tx("Swap the amplitudes with opposite imaginary phases."),
  CX: tx("Flip the target when the control is one."),
  CZ: tx("Reverse the sign when both bits are one."),
  SWAP: tx("Exchange two wires."),
  CCX: tx("Flip only when both controls are one."),
  I: tx("Leave the state unchanged."),
};
export default function Studio() {
  const id = useOwner();
  return id === undefined ? (
    <p role="status">…</p>
  ) : (
    <Experiment key={id} owner={id} />
  );
}
function Experiment({ owner }: { owner: string }) {
  function matrixTex(a: C[]) {
    return (
      "\\begin{pmatrix}" +
      a.slice(0, 2).map(fmt).join("&") +
      "\\\\" +
      a.slice(2).map(fmt).join("&") +
      "\\end{pmatrix}"
    );
  }
  function diagram() {
    const width = 100 + ops.length * 66;
    let svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      width +
      '" height="' +
      n * 58 +
      '"><rect width="100%" height="100%" fill="white"/>';
    for (let i = 0; i < n; i++)
      svg +=
        '<text x="6" y="' +
        (34 + i * 58) +
        '">q' +
        i +
        '</text><path stroke="black" d="M40 ' +
        (29 + i * 58) +
        "H" +
        width +
        '"/>';
    ops.forEach((o, i) => {
      let x = 80 + 66 * i,
        ids = [
          o.q,
          ...(multi.includes(o.gate) ? [o.c!] : []),
          ...(o.gate === "CCX" ? [o.d!] : []),
        ];
      svg +=
        '<path stroke="black" d="M' +
        x +
        " " +
        (29 + 58 * Math.min(...ids)) +
        "V" +
        (29 + 58 * Math.max(...ids)) +
        '"/>';
      ids.forEach((id, j) => {
        let y = 29 + 58 * id;
        svg +=
          j && o.gate !== "SWAP"
            ? '<circle r="5" cx="' + x + '" cy="' + y + '"/>'
            : '<rect x="' +
              (x - 29) +
              '" y="' +
              (y - 19) +
              '" width="58" height="38" fill="#a6edff"/><text text-anchor="middle" font-size="12" x="' +
              x +
              '" y="' +
              (y + 4) +
              '">' +
              o.gate +
              (params.includes(o.gate) ? " " + (o.t ?? 0).toFixed(2) : "") +
              "</text>";
      });
    });
    download("circuit.svg", svg + "</svg>");
  }
  const [sheet, toggle] = state(false),
    [initial] = state(() => {
      const name =
        new URLSearchParams(location.hash.split("?")[1]).get("preset") || "";
      return Object.hasOwn(presets, name) ? name : "Superposition";
    }),
    [stack, set] = state([preset(initial)]),
    [pos, P] = state(0),
    [step, S] = state(stack[0].ops.length),
    [q, Q] = state(0),
    [c, K] = state(1),
    [d, D] = state(2),
    [angle, A] = state(90),
    [play, B] = state(false),
    [speed, F] = state(900),
    [counts, N] = state<number[]>([]),
    [same, M] = state(false),
    [adv, V] = state(false),
    [tab, T] = state(1),
    [msg, U] = state(""),
    [left, L] = state(20),
    [right, R] = state(30),
    [title, H] = state(initial),
    [shots, J] = state(100),
    [collapsed, W] = state<number | null>(null);
  const circ = stack[pos],
    { n, ops } = circ,
    part = { n, ops: ops.slice(0, step) },
    prepared = simulate(part),
    v: C[] =
      collapsed === null
        ? prepared
        : prepared.map((_, i) => [+(i === collapsed), 0]),
    { xyz, rho } = reduced(v, q),
    last = part.ops.at(-1),
    clip = useRef<Op | null>(null),
    wire = useRef<HTMLDivElement>(null),
    worker = useRef<Worker | null>(null);
  const path = useMemo(() => {
    if (
      collapsed !== null ||
      !last ||
      last.q !== q ||
      !params.includes(last.gate)
    )
      return [];
    const prev = simulate({ n, ops: ops.slice(0, step - 1) });
    const [x, y, z] = reduced(prev, q).xyz;
    return Array.from({ length: 129 }, (_, i) => {
      const t = ((last.t ?? 0) * i) / 128,
        c = Math.cos(t),
        s = Math.sin(t);
      return (
        last.gate === "RX"
          ? [x, y * c - z * s, y * s + z * c]
          : last.gate === "RY"
            ? [x * c + z * s, y, z * c - x * s]
            : [x * c - y * s, x * s + y * c, z]
      ) as [number, number, number];
    });
  }, [ops, step, n, q, collapsed]);
  const degrees = [
    (Math.atan2(Math.hypot(xyz[0], xyz[1]), xyz[2]) * 180) / Math.PI,
    ((Math.atan2(xyz[1], xyz[0]) * 180) / Math.PI + 360) % 360,
  ];
  function clear() {
    worker.current?.terminate();
    N([]);
    W(null);
    U("");
    B(false);
  }
  function move(i: number) {
    clear();
    S(i);
  }
  function go(i: number, x = stack[i]) {
    if (!x) return;
    H("Custom circuit");
    P(i);
    move(x.ops.length);
    if (q >= x.n) Q(0);
    if (c >= x.n || (x.n > n && c === q)) K(x.n > 1 ? 1 : 0);
    if (d >= x.n || x.n > n) D(x.n > 2 ? 2 : 0);
  }
  function edit(x: Circuit, name = "Custom circuit") {
    if (!schema.safeParse(x).success)
      return U(
        tr(
          "Choose distinct wires or check the 64-gate limit.",
          "请选择不同的线路，并检查 64 门上限。",
          "Pilih wayar berbeza dan semak had 64 get.",
        ),
      );
    set([...stack.slice(0, pos + 1), x]);
    go(pos + 1, x);
    H(name);
  }
  function add(gate: string, target = q) {
    edit({
      n,
      ops: [
        ...ops,
        {
          gate,
          q: target,
          ...(multi.includes(gate) ? { c } : {}),
          ...(gate === "CCX" ? { d } : {}),
          ...(params.includes(gate) ? { t: (angle * Math.PI) / 180 } : {}),
        },
      ],
    });
    T(1);
  }
  function measure(num: number, project = same) {
    toggle(false);
    B(false);
    worker.current?.terminate();
    let w = (worker.current = new Worker(
      new URL("./worker.ts", import.meta.url),
      { type: "module" },
    ));
    w.onmessage = (e) => {
      N(e.data);
      W(project ? e.data.findIndex(Boolean) : null);
      U(
        num +
          tr(" measurements · ", " 次测量 · ", " ukuran · ") +
          (project
            ? tr("collapsed", "已坍缩", "runtuh")
            : tr("reprepared", "重新制备", "disediakan semula")),
      );
      w.terminate();
    };
    w.onerror = () =>
      U(
        tr(
          "Measurement failed. Retry.",
          "测量失败，请重试。",
          "Ukuran gagal. Cuba semula.",
        ),
      );
    w.postMessage([project ? v : prepared, num, project]);
  }
  useEffect(() => () => worker.current?.terminate(), []);
  useEffect(() => {
    if (!play) return;
    if (step >= ops.length) {
      B(false);
      return;
    }
    let t = setTimeout(() => S(step + 1), speed);
    return () => clearTimeout(t);
  }, [play, step, speed]);
  useEffect(() => {
    wire.current?.scrollTo({ left: step * 53 - 180 });
  }, [step]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        !(e.ctrlKey || e.metaKey) ||
        /INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement).tagName)
      )
        return;
      if (e.key === "z" || e.key === "y") {
        e.preventDefault();
        go(pos + (e.key === "y" || e.shiftKey ? 1 : -1));
      }
      if (e.key === "c" && last && !window.getSelection()?.toString())
        clip.current = last;
      if (e.key === "v" && clip.current)
        edit({ n, ops: [...ops, clip.current] });
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function restore(s: string) {
    try {
      edit(schema.parse(JSON.parse(s)), "Restored circuit");
    } catch {
      U(tx("No valid circuit found."));
    }
  }
  function save() {
    toggle(false);
    try {
      localStorage.setItem(circuitKey(owner), JSON.stringify(circ));
      U(tx("Saved on this device."));
    } catch {
      U(tx("Storage unavailable."));
    }
  }
  const choose = (name: string, i: number, f: (x: number) => void) => (
    <label>
      {name}{" "}
      <select value={i} onChange={(e) => f(+e.target.value)}>
        {Array.from({ length: n }, (_, j) => (
          <option key={j} value={j}>
            q{j}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <>
      <div className="tabs">
        {[tx("Tools"), tx("Lab"), tx("Results")].map((x, i) => (
          <button
            key={x}
            className={tab === i ? "on" : ""}
            onClick={() => T(i)}
          >
            {x}
          </button>
        ))}
      </div>
      <main
        className={"desk tab" + tab}
        style={{
          gridTemplateColumns:
            (left ? left + "%" : "0") + " 1fr " + right + "%",
        }}
      >
        <aside hidden={!left}>
          <small>01 / {tr("PREPARATION", "制备", "PENYEDIAAN")}</small>
          <h2>{tx("Experiment")}</h2>
          <select
            aria-label="Preset"
            value={presets[title] ? title : ""}
            onChange={(e) => {
              edit(preset(e.target.value), e.target.value);
              Q(0);
              K(1);
              D(2);
              T(1);
            }}
          >
            <option disabled value="">
              {tx("Choose preset")}
            </option>
            {Object.keys(presets).map((x, i) => (
              <option key={x} value={x}>
                {tr(
                  x,
                  "叠加态|贝尔对|相位翻转|GHZ 态|量子隐形传态|超密编码|Deutsch–Jozsa 算法|Grover 搜索|两次 H 门".split(
                    "|",
                  )[i],
                  "Superposisi|Pasangan Bell|Balikan fasa|Keadaan GHZ|Teleportasi|Pengekodan superpadat|Deutsch–Jozsa|Carian Grover|Dua H".split(
                    "|",
                  )[i],
                )}
              </option>
            ))}
          </select>
          <p>
            {presets[title]?.[2] ||
              tr(
                "Build a circuit left to right. Predict the most likely bit string.",
                "从左向右搭建电路，预测最可能的比特串。",
                "Bina litar dari kiri ke kanan. Ramalkan rentetan bit paling mungkin.",
              )}
          </p>
          <h3>{tx("Gate library")}</h3>
          <div className="gates">
            {gates.map((g) => (
              <button
                key={g}
                draggable
                onDragStart={(e) => e.dataTransfer.setData("text/plain", g)}
                disabled={
                  ops.length >= 64 ||
                  (multi.includes(g) &&
                    (c === q ||
                      c >= n ||
                      (g === "CCX" && (d >= n || d === q || d === c))))
                }
                title={explain[g] || "Phase or rotation"}
                onClick={() => add(g)}
              >
                {g}
              </button>
            ))}
          </div>
          <div className="flex">
            {choose(tx("Target"), q, Q)}
            {n > 1 && choose(tx("Control"), c, K)}
            {n > 2 && choose("2nd", d, D)}
          </div>
          <label>
            {tr("Rotation", "旋转", "Putaran")} · {angle}°
            <input
              type="range"
              min="-360"
              max="360"
              value={angle}
              onChange={(e) => A(+e.target.value)}
            />
          </label>
          <h3>{tx("Prepare one qubit")}</h3>
          <div className="flex">
            {["0", "1", "+", "−", "+i", "−i"].map((s, i) => (
              <button
                key={s}
                onClick={() =>
                  edit({
                    n: 1,
                    ops: [
                      [],
                      ["X"],
                      ["H"],
                      ["H", "Z"],
                      ["H", "S"],
                      ["H", "S†"],
                    ][i].map((gate) => ({ gate, q: 0 })),
                  })
                }
              >
                |{s}⟩
              </button>
            ))}
          </div>
          {["θ", "φ"].map((s, i) => (
            <label key={s}>
              {s} ·{" "}
              {Math.hypot(...xyz) < 1e-8 ||
              (i === 1 && Math.hypot(xyz[0], xyz[1]) < 1e-8)
                ? "—"
                : Math.round(degrees[i]) + "°"}
              <input
                type="range"
                max={i ? 360 : 180}
                value={degrees[i]}
                onChange={(e) =>
                  edit({
                    n: 1,
                    ops: ["RY", "RZ"].map((gate, j) => ({
                      gate,
                      q: 0,
                      t:
                        i === j
                          ? (+e.target.value * Math.PI) / 180
                          : (degrees[j] * Math.PI) / 180,
                    })),
                  })
                }
              />
            </label>
          ))}
          <button
            onClick={() =>
              restore(localStorage.getItem(circuitKey(owner)) || "")
            }
          >
            {tx("Restore")}
          </button>{" "}
          <button
            onClick={() => download("circuit.json", JSON.stringify(circ))}
          >
            JSON ↓
          </button>
          <button onClick={diagram}>SVG ↓</button>
          <input
            aria-label={tr("Import circuit", "导入电路", "Import litar")}
            type="file"
            accept=".json"
            onChange={async (e) => {
              let f = e.target.files?.[0];
              if (f && f.size < 32768) restore(await f.text());
              else
                U(
                  tr(
                    "Select JSON under 32 KB.",
                    "选择小于 32 KB 的 JSON。",
                    "Pilih JSON di bawah 32 KB.",
                  ),
                );
            }}
          />
        </aside>
        <section className="middle">
          <div className="head">
            <button
              className="resize"
              aria-label={tx("Tools")}
              aria-expanded={!!left}
              onClick={() => L(left ? 0 : 20)}
            >
              ☷
            </button>
            <h2>{tx("Bloch sphere")}</h2>
            {choose("q", q, Q)}
            <button
              aria-label={tr("Full screen", "全屏", "Skrin penuh")}
              onClick={() =>
                document.fullscreenElement
                  ? document.exitFullscreen()
                  : document.querySelector(".middle")?.requestFullscreen()
              }
            >
              ⛶
            </button>
            <button
              className="resize"
              aria-label={tx("Results")}
              aria-expanded={!!right}
              onClick={() => R(right ? 0 : 30)}
            >
              ◫
            </button>
          </div>
          <Sphere v={xyz} path={path} />
          <div className="coords">
            {xyz.map((x, i) => (
              <span key={i}>
                {"XYZ"[i]} <b>{x.toFixed(3)}</b>
              </span>
            ))}
          </div>
          <p>
            {path.length > 0
              ? tr(
                  "Gold trace · rotation from the previous step",
                  "金色轨迹 · 从上一步旋转至当前态",
                  "Jejak emas · putaran dari langkah sebelumnya",
                )
              : Math.hypot(...xyz) < 0.99999
                ? tx(
                    "Mixed local state · the centre represents no preferred direction.",
                  )
                : tx("Drag to orbit the camera · scroll to zoom")}
          </p>
          <div className="head">
            <h2>{tx("Circuit")}</h2>
            <label>
              {tx("Qubits")}{" "}
              <select
                value={n}
                onChange={(e) =>
                  edit({
                    n: +e.target.value,
                    ops: ops.filter(
                      (o) =>
                        Math.max(o.q, o.c ?? 0, o.d ?? 0) < +e.target.value,
                    ),
                  })
                }
              >
                {[1, 2, 3, 4, 5].map((i) => (
                  <option key={i}>{i}</option>
                ))}
              </select>
            </label>
            <span>
              {step} / {ops.length}
            </span>
          </div>
          <div className="wires" ref={wire}>
            {Array.from({ length: n }, (_, i) => (
              <div
                key={i}
                className="wire"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  add(e.dataTransfer.getData("text/plain"), i);
                }}
              >
                <b>q{i} |0⟩</b>
                {ops.map((o, j) => {
                  let a = [
                    o.q,
                    ...(multi.includes(o.gate) ? [o.c!] : []),
                    ...(o.gate === "CCX" ? [o.d!] : []),
                  ];
                  return (
                    <span key={j} className={j >= step ? "future" : ""}>
                      {i >= Math.min(...a) && i < Math.max(...a) && <i />}
                      {a.includes(i) && (
                        <button onClick={() => move(j + 1)}>
                          {o.gate === "SWAP" ? "×" : o.q === i ? o.gate : "●"}
                        </button>
                      )}
                    </span>
                  );
                })}
                <button onClick={() => Q(i)}>＋</button>
              </div>
            ))}
          </div>
          <div className="flex resize">
            <label>
              {tx("Tools")}{" "}
              <input
                type="range"
                min="15"
                max="30"
                value={left}
                onChange={(e) => L(+e.target.value)}
              />
            </label>
            <label>
              {tx("Results")}{" "}
              <input
                type="range"
                min="22"
                max="38"
                value={right}
                onChange={(e) => R(+e.target.value)}
              />
            </label>
          </div>
        </section>
        <aside hidden={!right}>
          <small>02 / {tr("ANALYSIS", "分析", "ANALISIS")}</small>
          <div className="head">
            <h2>{tx("Quantum state")}</h2>
            <button className="on" onClick={() => V(!adv)}>
              {adv ? tx("Advanced") : tx("Beginner")} ⇄
            </button>
          </div>
          <MathView
            s={v
              .map((x, i) =>
                abs(x) > 1e-12
                  ? "(" +
                    fmt(x) +
                    ")|" +
                    i.toString(2).padStart(n, "0") +
                    "\\rangle"
                  : "",
              )
              .filter(Boolean)
              .join("+")}
          />
          {title === "Teleportation" && (
            <div className="guide">
              <small>
                {tr(
                  "Transfer fidelity · target +i",
                  "传态保真度 · 目标 +i",
                  "Fideliti pemindahan · sasaran +i",
                )}
              </small>
              {[0, 1, 2].map((k) => {
                const f = (1 + reduced(v, k).xyz[1]) / 2;
                return (
                  <div key={k}>
                    q{k} <progress max={1} value={f} /> {f.toFixed(3)}
                  </div>
                );
              })}
              <p>
                {tr(
                  "Follow q0 and q2. The two controls replace measurement and classical feed-forward in this coherent circuit.",
                  "比较 q0 和 q2。相干版电路以两个受控门代替测量和经典前馈。",
                  "Bandingkan q0 dengan q2. Dua get terkawal menggantikan ukuran dan suap hadapan klasik.",
                )}
              </p>
            </div>
          )}
          {n > 1 && collapsed === null && (
            <p>
              {tr(
                "Entanglement across q",
                "单比特与其余系统的纠缠熵 · q",
                "Entropi keterbelitan q",
              )}
              {q} · S ={" "}
              {(() => {
                const r = Math.min(1, Math.hypot(...xyz));
                return [(1 + r) / 2, (1 - r) / 2]
                  .reduce((s, x) => (x ? s - x * Math.log2(x) : s), 0)
                  .toFixed(3);
              })()}{" "}
              bit
            </p>
          )}
          <h3>{tx("Probability · Z basis")}</h3>
          <p>{tx("q0 is rightmost · counts at right")}</p>
          <div className="bars">
            {v.map((x, i) => (
              <div className="bar" key={i}>
                <code>{i.toString(2).padStart(n, "0")}</code>
                <div>
                  <div style={{ width: 100 * abs(x) + "%" }} />
                </div>
                {(100 * abs(x)).toFixed(1)}% <b>{counts[i] ?? "–"}</b>
              </div>
            ))}
          </div>
          <label>
            <input
              type="checkbox"
              checked={same}
              onChange={() => {
                clear();
                M(!same);
              }}
            />{" "}
            {tx("Repeat on collapsed state")}
          </label>
          <p>
            {same
              ? tr(
                  "First readout fixes later Z outcomes until you reprepare.",
                  "首次测量后，重新制备前的 Z 测量结果相同。",
                  "Bacaan Z kekal sehingga penyediaan semula.",
                )
              : tr(
                  "Each shot starts with a fresh copy of the preparation.",
                  "每次独立采样都重新制备量子态。",
                  "Setiap sampel bermula dengan penyediaan baharu.",
                )}
          </p>
          <div className="flex">
            <select
              aria-label={tr("Shots", "采样次数", "Bilangan sampel")}
              value={shots}
              onChange={(e) => J(+e.target.value)}
            >
              {[1, 100, 1000].map((i) => (
                <option key={i}>{i}</option>
              ))}
            </select>
            <button onClick={() => measure(shots)}>{tx("Run shots")}</button>
            <button onClick={clear}>{tx("Reprepare")}</button>
          </div>
          {collapsed === null ? (
            <Noise q={q} v={prepared} />
          ) : (
            <p>
              {tr(
                "Reprepare to explore noise.",
                "重新制备后可探索噪声。",
                "Sediakan semula untuk meneroka hingar.",
              )}
            </p>
          )}
          <h3>{tx("Operation history")}</h3>
          {!ops.length && <p>{tx("Start with a gate.")}</p>}
          {ops.map((o, i) => (
            <div key={i} className="head">
              <button
                className={step === i + 1 ? "on" : ""}
                onClick={() => move(i + 1)}
              >
                {i + 1} · {o.gate} q{o.q}
              </button>
              {params.includes(o.gate) && (
                <button
                  onClick={() =>
                    edit({
                      n,
                      ops: ops.map((a, j) =>
                        i === j ? { ...a, t: (angle * Math.PI) / 180 } : a,
                      ),
                    })
                  }
                >
                  {tr("Set", "设为", "Tetapkan")} {angle}°
                </button>
              )}
              <button
                aria-label={
                  tr("Delete gate", "删除门", "Padam get") + " " + (i + 1)
                }
                onClick={() => edit({ n, ops: ops.filter((_, j) => i !== j) })}
              >
                ×
              </button>
            </div>
          ))}
          <p>
            {last
              ? explain[last.gate] ||
                tr(
                  "Adjust the relative phase or rotate around the selected axis.",
                  "改变相对相位或绕选定轴旋转。",
                  "Laraskan fasa relatif atau putar pada paksi pilihan.",
                )
              : tx("Every wire starts in zero.")}
          </p>
          {adv && (
            <>
              <h3>{tx("Local density matrix")}</h3>
              <MathView s={matrixTex(rho as C[])} />
              <MathView s="|ψ⟩=∑_k a_k|k⟩" />
              <MathView s="P(k)=|a_k|^2" />
              {last && matrices(last.t)[last.gate] && (
                <MathView s={matrixTex(matrices(last.t)[last.gate])} />
              )}
              <h3>{tx("Qiskit · preparation")}</h3>
              <pre>{code(part)}</pre>
            </>
          )}
        </aside>
      </main>
      <footer className={sheet ? "expanded" : ""}>
        <button className="more" onClick={() => toggle(!sheet)}>
          {sheet ? tx("Close") : tx("Actions ↑")}
        </button>
        <output role="status">{msg}</output>
        <button onClick={() => edit({ n, ops: [] })}>{tx("Reset")}</button>
        <button disabled={!pos} onClick={() => go(pos - 1)}>
          {tx("↶ Undo")}
        </button>
        <button disabled={!stack[pos + 1]} onClick={() => go(pos + 1)}>
          {tx("↷ Redo")}
        </button>
        <button disabled={!step} onClick={() => move(step - 1)}>
          {tx("‹ Previous step")}
        </button>
        <button disabled={step === ops.length} onClick={() => move(step + 1)}>
          {tx("Next step ›")}
        </button>
        <button
          disabled={!ops.length}
          onClick={() => {
            if (play) B(false);
            else {
              clear();
              if (step === ops.length) S(0);
              B(true);
            }
          }}
        >
          {play ? tx("Ⅱ Pause") : tx("▷ Play")}
        </button>
        <select
          aria-label="Speed"
          value={speed}
          onChange={(e) => F(+e.target.value)}
        >
          <option value="1800">½×</option>
          <option value="900">1×</option>
          <option value="450">2×</option>
        </select>
        <button className="quick" onClick={() => measure(1, true)}>
          {tx("Measure")}
        </button>
        <button className="primary" onClick={() => measure(1000)}>
          {tx("Run 1000 shots")}
        </button>
        <button onClick={save}>{tx("Save experiment")}</button>
        <button
          onClick={() =>
            download(
              "report.json",
              JSON.stringify({ part, v, counts, same, xyz }, null, 2),
            )
          }
        >
          {tx("Export report")}
        </button>
      </footer>
    </>
  );
}
