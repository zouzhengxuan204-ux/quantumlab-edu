import { useEffect, useState } from "react";
import { channels, noisy, type C, type Channel } from "@ql/engine";
import { tr } from "./language";
import { MathView, fmt } from "./ui";
type Result = Omit<ReturnType<typeof noisy>, "density"> & { counts: number[] };
export default function Noise({ v, q }: { v: C[]; q: number }) {
  const [open, O] = useState(false),
    [kind, K] = useState<Channel>("damping"),
    [p, P] = useState(0.3),
    [res, R] = useState<Result>(),
    [error, E] = useState(false),
    [seed, S] = useState(0);
  const payload = JSON.stringify({ v, q, kind, p });
  useEffect(() => {
    R(undefined);
    E(false);
    if (!open) return;
    const w = new Worker(new URL("./channel.worker.ts", import.meta.url), {
      type: "module",
    });
    w.onmessage = (e) => R(e.data);
    w.onerror = () => E(true);
    w.postMessage(JSON.parse(payload));
    return () => w.terminate();
  }, [payload, open, seed]);
  return (
    <details className="channel" onToggle={(e) => O(e.currentTarget.open)}>
      <summary>
        {tr("Noise experiment", "噪声实验", "Eksperimen hingar")} · q{q}
      </summary>
      <p>
        {tr(
          "Apply once after preparation, before measurement. Compare with the ideal chart above.",
          "从制备态出发，测量前仅施加一次信道。与上方理想分布比较。",
          "Gunakan sekali selepas penyediaan, sebelum pengukuran. Bandingkan dengan carta ideal di atas.",
        )}
      </p>
      <select
        aria-label={tr("Channel", "信道", "Saluran")}
        value={kind}
        onChange={(e) => K(e.target.value as Channel)}
      >
        {channels.map((k, i) => (
          <option value={k} key={k}>
            {
              tr(
                "Bit flip|Phase flip|Depolarization|Amplitude damping",
                "比特翻转|相位翻转|去极化|振幅阻尼",
                "Balikan bit|Balikan fasa|Penyahkutuban|Redaman amplitud",
              ).split("|")[i]
            }
          </option>
        ))}
      </select>
      <label>
        p = {p.toFixed(2)}
        <input
          aria-label="p"
          type="range"
          min="0"
          max="1"
          step=".01"
          value={p}
          onChange={(e) => P(+e.target.value)}
        />
      </label>
      <MathView
        s={
          kind === "damping"
            ? "ρ′_{11}=(1-p)ρ_{11}"
            : kind === "depolarizing"
              ? "ρ′_q=(1-p)ρ_q+p I/2"
              : "ρ′=(1-p)ρ+p " + kind + "ρ" + kind
        }
      />
      {res ? (
        <>
          <b>
            {tr("Fidelity", "保真度", "Fideliti")} {res.overlap.toFixed(4)} ·{" "}
            {tr("Purity", "纯度", "Ketulenan")} {res.purity.toFixed(4)}
          </b>
          <MathView
            s={
              "ρ′_q=\\begin{pmatrix}" +
              res.rho.slice(0, 2).map(fmt).join("&") +
              "\\\\" +
              res.rho.slice(2).map(fmt).join("&") +
              "\\end{pmatrix}"
            }
          />
          {res.xyz.map((x, i) => (
            <div className="component" key={i}>
              <code>{"XYZ"[i]}</code>
              <div>
                <i
                  style={{
                    left: 50 + 50 * Math.min(0, x) + "%",
                    width: 50 * Math.abs(x) + "%",
                  }}
                />
              </div>
              {x.toFixed(3)}
            </div>
          ))}
          <p>
            {tr(
              "Exact probabilities · 1,000 fresh shots",
              "精确概率 · 1,000 次独立采样",
              "Kebarangkalian tepat · 1,000 sampel bebas",
            )}
          </p>
          {res.prob.map((x, i) => (
            <div className="bar" key={i}>
              <code>{i.toString(2).padStart(Math.log2(v.length), "0")}</code>
              <div>
                <div style={{ width: x * 100 + "%" }} />
              </div>
              {(100 * x).toFixed(1)}% <b>{res.counts[i]}</b>
            </div>
          ))}
          <button onClick={() => S(seed + 1)}>
            {tr("Resample", "重新采样", "Sampel semula")}
          </button>
        </>
      ) : (
        <p role="status">
          {error ? tr("Reopen to retry", "请重新展开重试", "Buka semula") : "…"}
        </p>
      )}
    </details>
  );
}
