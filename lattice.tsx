import { useState } from "react";
import { tr } from "./language";
export default function Lattice() {
  const [s, S] = useState(0.35),
    [x, X] = useState(1.3),
    [y, Y] = useState(0.65);
  const points = Array.from({ length: 99 }, (_, i) => {
    const m = (i % 11) - 5,
      n = Math.floor(i / 11) - 4,
      u = m + n * s;
    return { m, n, u, d: Math.hypot(u - x, n - y) };
  });
  const closest = points.reduce((a, b) => (a.d < b.d ? a : b));
  return (
    <div className="study">
      <div>
        <h2>
          {tr(
            "Which lattice point is nearest?",
            "哪个格点最近？",
            "Titik kekisi mana paling dekat?",
          )}
        </h2>
        <p>
          {tr(
            "Drag the target with the two sliders. Watch the nearest integer pair change as you cross a boundary.",
            "用两个滑块移动目标，观察跨过边界时最近格点的整数坐标。",
            "Gerakkan sasaran dengan dua peluncur. Perhatikan pasangan integer berubah apabila melintasi sempadan.",
          )}
        </p>
        <svg
          role="img"
          aria-label={
            "L = (" +
            closest.m +
            ", " +
            closest.n +
            "), d = " +
            closest.d.toFixed(3)
          }
          viewBox="-175 -135 350 270"
        >
          <g transform="scale(40 -40)">
            {points.map(({ u, n, m, d }) => (
              <circle
                key={m + "," + n}
                cx={u}
                cy={n}
                r={Math.abs(d - closest.d) < 1e-9 ? 0.133 : 0.053}
                fill={
                  Math.abs(d - closest.d) < 1e-9 ? "var(--a)" : "currentColor"
                }
              />
            ))}
            <path
              d={"M1 0H0L" + s + " 1"}
              fill="none"
              stroke="var(--a)"
              strokeWidth=".06"
            />
            <line
              x1={x}
              y1={y}
              x2={closest.u}
              y2={closest.n}
              stroke="#ec9762"
              strokeWidth=".055"
              strokeDasharray=".09 .05"
            />
            <circle
              cx={x}
              cy={y}
              r=".115"
              stroke="#ec9762"
              strokeWidth=".055"
              fill="none"
            />
          </g>
        </svg>
        <strong>
          m = {closest.m} · n = {closest.n} · d ≈ {closest.d.toFixed(3)}
        </strong>
      </div>
      <div>
        <small>
          {tr("CONCEPT ONLY · 2D", "二维教学模型", "MODEL KONSEP · 2D")}
        </small>
        <p>L = m(1, 0) + n(s, 1) · m, n ∈ ℤ</p>
        {[s, x, y].map((v, i) => (
          <label key={i}>
            {"sxy"[i]} = {v.toFixed(2)}
            <input
              type="range"
              min={i ? -2 : -0.9}
              max={i ? 2 : 0.9}
              step=".05"
              value={v}
              onChange={(e) => [S, X, Y][i](+e.target.value)}
            />
          </label>
        ))}
        <p>
          {tr(
            "The orange ring marks a perturbed point. This small grid can be searched directly. ML-KEM uses module learning with errors in much higher dimensions.",
            "橙圈是有扰动的目标点。这里可以直接枚举，ML-KEM 的安全性则基于更高维的模带误差学习问题。",
            "Gelang jingga ialah titik terganggu. Carian terus mudah pada grid ini. ML-KEM bergantung pada masalah pembelajaran bermodul dengan ralat dalam dimensi lebih tinggi.",
          )}
        </p>
        <h3>{tr("Hybrid migration", "混合迁移", "Migrasi hibrid")}</h3>
        <div className="coords">
          <span>ECDH</span> + <span>ML-KEM</span> → KDF
        </div>
        <p>
          {tr(
            "A sufficiently large fault-tolerant quantum computer threatens RSA and elliptic curves. Inventory dependencies and use a reviewed hybrid specification. This diagram derives no keys.",
            "足够大的容错量子计算机会威胁 RSA 与椭圆曲线密码。先梳理依赖，采用经过审查的混合规范。此图不派生密钥。",
            "Komputer kuantum tahan ralat yang cukup besar mengancam RSA dan kriptografi lengkung eliptik. Semak kebergantungan dan gunakan spesifikasi hibrid yang dinilai. Rajah ini tidak menjana kunci.",
          )}
        </p>
      </div>
    </div>
  );
}
