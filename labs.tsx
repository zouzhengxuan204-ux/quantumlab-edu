import { Guide } from "./guide";
import { db, useOwner } from "./session";
import Lattice from "./lattice";
import { tx } from "./i18n";
import { useParams } from "react-router-dom";
import { useState as state, useEffect } from "react";
import { MathView, download } from "./ui";
import type { bench } from "./crypto";
import Visual from "./visual";
import Gates from "./gates";
import { copy, titles, tr } from "./language";
const lessons: [string, string, string, string, number][] = [
  [
    "Scalars",
    "Scale each entry by the same number.",
    "a(1,2)=(a,2a)",
    "Second entry when a = 3?",
    6,
  ],
  [
    "Vectors",
    "Ordered entries describe a direction and magnitude.",
    "\\|(3,4)\\|=\\sqrt{9+16}",
    "Length of (3,4)?",
    5,
  ],
  [
    "Complex numbers",
    "Square each component and add to get squared magnitude.",
    "|a+bi|^2=a^2+b^2",
    "Squared magnitude of 1+i?",
    2,
  ],
  [
    "Conjugates",
    "Reverse the imaginary component.",
    "(a+bi)^*=a-bi",
    "Imaginary coefficient after conjugating 2+3i?",
    -3,
  ],
  [
    "Matrices",
    "Read the row first and column second, starting at one.",
    "A=\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}",
    "Entry in row 2, column 1?",
    3,
  ],
  [
    "Matrix multiplication",
    "Each output cell pairs a row with a column.",
    "(AB)_{ij}=\\sum_k A_{ik}B_{kj}",
    "Dot product of (1,2) and (3,4)?",
    11,
  ],
  [
    "Identity",
    "The diagonal preserves each component.",
    "Iv=v",
    "First component of I(4,5)ᵀ?",
    4,
  ],
  [
    "Unitary matrices",
    "A gate preserves length because its adjoint undoes it.",
    "U^\\dagger U=I",
    "Squared norm after H on |0⟩?",
    1,
  ],
  [
    "Inner products",
    "Conjugate the first vector before multiplying.",
    "\\langle u|v\\rangle=\\sum u_i^*v_i",
    "Overlap of |0⟩ and |1⟩?",
    0,
  ],
  [
    "Tensor products",
    "Pair every component with every other component.",
    "|1\\rangle\\otimes|0\\rangle=|10\\rangle",
    "Decimal index of |10⟩?",
    2,
  ],
  [
    "Probability",
    "Square magnitude to predict frequency.",
    "P(k)=|a_k|^2",
    "Probability for amplitude −0.5?",
    0.25,
  ],
  [
    "Normalization",
    "Divide by the vector length.",
    "(3,4)/5=(0.6,0.8)",
    "First normalized component?",
    0.6,
  ],
  [
    "Dirac notation",
    "Each ket labels a basis vector.",
    "|01\\rangle=|0\\rangle\\otimes|1\\rangle",
    "Value of the rightmost bit?",
    1,
  ],
  [
    "Bras and kets",
    "A bra is the conjugate transpose of a ket.",
    "\\langle 0|0\\rangle=1",
    "Overlap of |1⟩ with itself?",
    1,
  ],
  [
    "Global phase",
    "Multiplying every amplitude by one phase preserves predictions.",
    "|e^{iθ}a|^2=|a|^2",
    "Probability of zero in −|0⟩?",
    1,
  ],
  [
    "Relative phase",
    "H mixes signs. H then Z then H maps zero to one.",
    "HZH=X",
    "Start at zero. Which outcome always follows H, Z, H?",
    1,
  ],
];
function Academy({ owner }: { owner: string }) {
  const [level, setLevel] = state(1),
    [i, I] = state(
      lessons[Number(localStorage.lesson)] ? Number(localStorage.lesson) : 15,
    ),
    [revision, reset] = state(0),
    [dual, setDual] = state(localStorage.dual === "1"),
    [a, A] = state(""),
    [f, F] = state(""),
    [x, X] = state(2),
    [y, Y] = state(3),
    [title, en, s, question, answer] = lessons[i],
    desc = copy[2 * i] || en;
  return (
    <article>
      <small>
        {tr("ACADEMY / FOUNDATIONS", "学院 / 数学基础", "AKADEMI / ASAS")}
      </small>
      <h1>{titles[i] || title}</h1>
      <select
        aria-label={tr("Lesson", "课程", "Pelajaran")}
        value={i}
        onChange={(e) => {
          I(+e.target.value);
          localStorage.lesson = e.target.value;
          F("");
          A("");
        }}
      >
        {lessons.map(([t], j) => (
          <option key={t} value={j}>
            {titles[j] || t}
          </option>
        ))}
      </select>
      <div className="flex">
        {[
          tx("Beginner"),
          tr("Intermediate", "进阶", "Pertengahan"),
          tx("Advanced"),
        ].map((x, j) => (
          <button
            key={j}
            aria-pressed={level === j}
            className={level === j ? "on" : ""}
            onClick={() => setLevel(j)}
          >
            {x}
          </button>
        ))}
      </div>
      <p>{desc}</p>
      <Guide
        i={i}
        level={level}
        previous={
          i
            ? titles[i - 1] || lessons[i - 1][0]
            : tr("Arithmetic", "算术", "Aritmetik")
        }
      />
      {level > 0 && <MathView s={s} />}
      <label>
        <input
          type="checkbox"
          checked={dual}
          onChange={() => {
            localStorage.dual = dual ? "0" : "1";
            setDual(!dual);
          }}
        />
        {tr("Bilingual", "双语", "Dwibahasa")}
      </label>
      {dual && (
        <p>
          {title} · {en}
        </p>
      )}
      <Visual key={i + "-" + revision} i={i} />
      <button
        onClick={() => {
          reset(revision + 1);
          A("");
          F("");
          X(2);
          Y(3);
        }}
      >
        {tx("Reset")}
      </button>
      <Gates />
      <h3>{tr("Predict", "预测", "Ramalkan")}</h3>
      <p>{copy[2 * i + 1] || question}</p>
      <input
        id="prediction"
        aria-label={copy[2 * i + 1] || question}
        type="number"
        value={a}
        onChange={(e) => A(e.target.value)}
      />
      <button
        disabled={!a}
        onClick={async () => {
          let ok = +a === answer;
          F(
            (ok
              ? tr("Correct. ", "正确。", "Betul. ")
              : tr("Try again. ", "再试一次。", "Cuba lagi. ")) + desc,
          );
          if (!owner)
            localStorage.setItem("quiz" + i, JSON.stringify({ a, ok }));
          else {
            const { error } = await db!
              .from("foundation_answers")
              .upsert(
                { topic: i, answer: a, owner },
                { onConflict: "owner,topic" },
              );
            F(
              (prev) =>
                prev +
                (error
                  ? tr(
                      " · Save failed, retry",
                      " · 保存失败，请重试",
                      " · Gagal menyimpan",
                    )
                  : tr(" · Synced", " · 已同步", " · Disegerakkan")),
            );
          }
        }}
      >
        {tr("Check answer", "检查答案", "Semak jawapan")}
      </button>
      <p role="status">{f}</p>
      {i === 5 && (
        <>
          <h3>{tr("Matrix workbench", "矩阵工作台", "Meja matriks")}</h3>
          {[x, y].map((v, j) => (
            <label key={j}>
              Entry {j + 1} · {v}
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
            Row 1 × column 1 → ({x}) × 3 + ({y}) × 4 = {3 * x + 4 * y}
          </p>
          <p>
            Row 1 × column 2 → ({x}) × 1 + ({y}) × 2 = {x + 2 * y}
          </p>
        </>
      )}
    </article>
  );
}
function Progress({ owner }: { owner: string }) {
  const [answers, set] = state<Record<number, string>>({}),
    [status, S] = state(owner ? "…" : "");
  useEffect(() => {
    if (!owner) return;
    let active = true;
    db!
      .from("foundation_answers")
      .select("topic,answer")
      .eq("owner", owner)
      .then(({ data, error }) => {
        if (!active) return;
        if (!error)
          set(Object.fromEntries(data.map((r) => [r.topic, r.answer])));
        S(error ? tr("Sync failed", "同步失败", "Gagal disegerakkan") : "");
      });
    return () => {
      active = false;
    };
  }, [owner]);
  if (status) return <article role="status">{status}</article>;
  return (
    <article>
      <h1>
        {owner
          ? tr("My progress", "我的进度", "Kemajuan saya")
          : tx("Guest notebook")}
      </h1>
      <p>
        {owner
          ? tr(
              "Last answer per topic · Supabase",
              "各课最近一次作答 · Supabase",
              "Jawapan terakhir setiap topik · Supabase",
            )
          : tx("Stored in this browser. Last answer per topic.")}
      </p>
      {lessons.map(([t], i) => {
        let r = owner
          ? answers[i]
            ? { ok: +answers[i] === lessons[i][4], a: answers[i] }
            : null
          : JSON.parse(localStorage.getItem("quiz" + i) || "null");
        return (
          <div key={t}>
            {titles[i] || t} ·{" "}
            {r
              ? r.ok
                ? tr("Complete", "已完成", "Selesai")
                : tr("Review", "复习", "Ulang kaji") + " · " + r.a
              : tr("Unattempted", "未作答", "Belum dicuba")}
          </div>
        );
      })}
      <h3>
        {tx("Explain your observations")} ·{" "}
        {tr("This browser only", "仅保存在本机", "Pelayar ini sahaja")}
      </h3>
      <textarea
        aria-label={tx("Explain your observations")}
        defaultValue={localStorage["notes" + owner]}
        onChange={(e) => (localStorage["notes" + owner] = e.target.value)}
      />
    </article>
  );
}
const bit = () => Math.floor(Math.random() * 2);
function simulateBB(eve: boolean, noise: number) {
  return Array.from({ length: 64 }, () => {
    let a = bit(),
      b = bit(),
      c = bit(),
      e = bit(),
      sent = eve && e !== b ? bit() : a,
      out = c === (eve ? e : b) ? sent : bit();
    return [a, b, c, out ^ +(Math.random() < noise / 100), e];
  });
}
function BB() {
  const [eve, E] = state(false),
    [noise, N] = state(0),
    [rows, R] = state(() => simulateBB(false, 0)),
    [step, S] = state(0),
    keep = rows.filter((r) => r[1] === r[2]),
    errors = keep.filter((r) => r[0] !== r[3]).length;
  return (
    <article>
      <small>{tx("COMMUNICATION / SIMULATION ONLY")}</small>
      <h1>{tx("BB84 · Two bases")}</h1>
      <p>
        {tr(
          "Alice sends qubits. Bob measures in Z or X. An incompatible basis can disturb the state. Authenticate the public discussion to prevent impersonation.",
          "Alice 发送量子比特，Bob 在 Z 或 X 基测量。选错基可能扰动态，公开讨论需要身份认证以防冒充。",
          "Alice menghantar kubit. Bob mengukur dalam asas Z atau X. Asas yang berbeza boleh mengganggu keadaan. Sahkan perbincangan awam untuk mencegah penyamaran.",
        )}
      </p>
      <label>
        <input
          type="checkbox"
          checked={eve}
          onChange={() => {
            E(!eve);
            R(simulateBB(!eve, noise));
            S(0);
          }}
        />{" "}
        {tx("Eve intercepts and resends")}
      </label>
      <label>
        {" "}
        · {tr("Readout flip", "读出翻转", "Balikan bacaan")} {noise}%
        <input
          type="range"
          value={noise}
          max="50"
          onChange={(e) => {
            N(+e.target.value);
            R(simulateBB(eve, +e.target.value));
            S(0);
          }}
        />
      </label>
      <button
        onClick={() => {
          R(simulateBB(eve, noise));
          S(0);
        }}
      >
        {tx("New batch")}
      </button>
      <button disabled={!step} onClick={() => S(step - 1)}>
        {tx("Back")}
      </button>
      <button disabled={step === 2} onClick={() => S(step + 1)}>
        {tx("Next")}
      </button>
      <h3>
        {
          tr(
            "Prepare|Measure|Sift",
            "制备|测量|筛选",
            "Sediakan|Ukur|Tapis",
          ).split("|")[step]
        }
      </h3>
      {step === 2 && (
        <p>
          {keep.length} {tr("matched bases", "个匹配基", "asas sepadan")} ·{" "}
          {errors} {tr("errors", "处错误", "ralat")} · QBER{" "}
          {keep.length
            ? ((100 * errors) / keep.length).toFixed(2) + "%"
            : "undefined"}
          .{" "}
          {tr(
            "All sifted bits disclosed. No secure key remains.",
            "筛选位全部公开，没有保密密钥。",
            "Semua bit didedahkan. Tiada kunci selamat.",
          )}
        </p>
      )}
      {step === 2 && (
        <details>
          <summary>{tx("Reconciliation and privacy amplification")}</summary>
          <p>
            {tr(
              "Compare parity for each pair. If parity differs, disclosing the first bit locates the single error. Two errors can pass unnoticed. XOR illustrates compression only and provides no secrecy.",
              "比较每对比特的奇偶性。若不同，公开第一位可定位单个错误。两个错误可能同时漏检。这里的异或只演示压缩，无法提供保密性。",
              "Bandingkan pariti setiap pasangan. Jika berlainan, dedahkan bit pertama untuk mencari satu ralat. Dua ralat boleh terlepas. XOR hanya menunjukkan pemampatan dan tidak menjamin kerahsiaan.",
            )}
          </p>
          {Array.from({ length: Math.floor(keep.length / 4) }, (_, i) => {
            const block = keep.slice(4 * i, 4 * i + 4),
              a = block.map((r) => r[0]),
              b = block.map((r) => r[3]),
              before = b.join("");
            const parity = (v: number[]) => v.reduce((x, y) => x ^ y, 0);
            const checks = [0, 2].map((j) => {
              const pa = a[j] ^ a[j + 1],
                pb = b[j] ^ b[j + 1];
              if (pa !== pb) b[j + (a[j] === b[j] ? 1 : 0)] ^= 1;
              return pa + " / " + pb;
            });
            return (
              <p key={i}>
                Alice {a.join("")} · Bob {before} ·{" "}
                {tr("parities", "奇偶校验", "pariti")} {checks.join(", ")} ·{" "}
                {tr("after correction", "纠正后", "selepas pembetulan")}{" "}
                {b.join("")} · XOR {parity(a)} / {parity(b)}
              </p>
            );
          })}
        </details>
      )}
      <table>
        <thead>
          <tr>
            {tr(
              "Alice|Basis|Eve|Bob basis|Bob|Keep",
              "Alice|基|Eve|Bob 基|Bob|保留",
              "Alice|Asas|Eve|Asas Bob|Bob|Kekal",
            )
              .split("|")
              .slice(0, [2, 5, 6][step])
              .map((t) => (
                <th key={t}>{t}</th>
              ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([a, b, c, o, e], i) => (
            <tr key={i}>
              {[
                a,
                "ZX"[b],
                eve ? "ZX"[e] : "–",
                "ZX"[c],
                o,
                b === c ? "✓" : "–",
              ]
                .slice(0, [2, 5, 6][step])
                .map((v, j) => (
                  <td key={j}>{v}</td>
                ))}
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}
function PQC() {
  const [mode, setMode] = state(0);
  const [names, L] = state<string[]>([]),
    [name, N] = state(""),
    [changed, C] = state(false),
    [message, M] = state("QuantumLab"),
    [runs, R] = state(5),
    [data, D] = state<ReturnType<typeof bench>>(),
    [status, S] = state(
      tr("Checking runtime…", "检查运行环境…", "Menyemak persekitaran…"),
    );
  useEffect(() => {
    fetch("/api/v1/algorithms")
      .then((r) => r.json())
      .then((a) => {
        L(a);
        N(a[0]);
        S(
          a.length
            ? ""
            : tr(
                "No supported algorithms.",
                "当前环境不支持这些算法。",
                "Tiada algoritma disokong.",
              ),
        );
      })
      .catch(() => S("Start the local Node server and reload."));
  }, []);
  return (
    <article>
      <small>{tx("POST-QUANTUM CRYPTOGRAPHY")}</small>
      <h1>{tx("Key exchange & signatures")}</h1>
      <div className="flex">
        {[
          tr("Concept", "概念", "Konsep"),
          tr("Execute", "标准库实验", "Pelaksanaan"),
          tr("Benchmark", "性能测试", "Penanda aras"),
        ].map((label, i) => (
          <button
            key={i}
            aria-pressed={mode === i}
            disabled={status === tr("Running…", "运行中…", "Sedang berjalan…")}
            className={mode === i ? "on" : ""}
            onClick={() => {
              setMode(i);
              D(undefined);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {mode === 0 ? (
        <Lattice />
      ) : (
        <>
          <p>
            {tr(
              "ML-KEM establishes a shared secret. Changing a ciphertext may silently change the derived secret. ML-DSA authenticates messages. SLH-DSA uses hash-based signatures and is unavailable here.",
              "ML-KEM 建立共享秘密，篡改密文可能无提示地改变结果。ML-DSA 验证消息来源与完整性。基于哈希的 SLH-DSA 未在此运行时启用。",
              "ML-KEM mewujudkan rahsia bersama. Perubahan teks sifer boleh mengubah rahsia tanpa amaran. ML-DSA mengesahkan mesej. SLH-DSA berasaskan cincangan tidak tersedia di sini.",
            )}
          </p>
          <fieldset
            disabled={status === tr("Running…", "运行中…", "Sedang berjalan…")}
          >
            <select
              aria-label={tr("Algorithm", "算法", "Algoritma")}
              value={name}
              onChange={(e) => {
                N(e.target.value);
                D(undefined);
              }}
            >
              {names.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
            {name?.includes("dsa") && (
              <input
                aria-label={tr("Message", "消息", "Mesej")}
                maxLength={500}
                value={message}
                onChange={(e) => (M(e.target.value), D(undefined))}
              />
            )}
            <label>
              <input
                type="checkbox"
                checked={changed}
                onChange={() => (C(!changed), D(undefined))}
              />{" "}
              {name?.includes("kem")
                ? tr(
                    "Flip one ciphertext bit",
                    "翻转一个密文位",
                    "Balikkan satu bit teks sifer",
                  )
                : tr(
                    "Append ! before verification",
                    "验证前追加 !",
                    "Tambah ! sebelum pengesahan",
                  )}
            </label>
            {mode === 2 && (
              <>
                <p>
                  {tr("Iterations", "重复次数", "Ulangan")} · {runs} + 1{" "}
                  {tr("warm-up", "预热", "pemanasan")}
                </p>
                <input
                  type="range"
                  min="1"
                  max="25"
                  value={runs}
                  aria-label="N"
                  onChange={(e) => {
                    R(+e.target.value);
                    D(undefined);
                  }}
                />
              </>
            )}
            <button
              className="primary"
              disabled={
                !name ||
                status === tr("Running…", "运行中…", "Sedang berjalan…")
              }
              onClick={async () => {
                S(tr("Running…", "运行中…", "Sedang berjalan…"));
                D(undefined);
                try {
                  const r = await fetch("/api/v1/run", {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                      "X-Lab": "1",
                    },
                    body: JSON.stringify({
                      name,
                      changed,
                      message,
                      runs: mode === 2 ? runs : 1,
                    }),
                  });
                  if (!r.ok) throw Error();
                  D(await r.json());
                  S("");
                } catch {
                  S(
                    tr(
                      "Request failed. Wait a minute and retry.",
                      "请求失败，请稍等一分钟后重试。",
                      "Permintaan gagal. Cuba semula selepas seminit.",
                    ),
                  );
                }
              }}
            >
              {tx("Run experiment")}
            </button>
          </fieldset>
          <span role="status">{status}</span>
          {data && (
            <>
              <h2>
                {data.name} ·{" "}
                {data.changed
                  ? tr("modified", "已篡改", "diubah")
                  : tr("original", "原始", "asal")}{" "}
                · {data.agreements}/{data.runs}{" "}
                {tr("successful", "次成功", "berjaya")}
              </h2>
              <p>
                {tr("Bytes · public DER", "字节 · 公钥 DER", "Bait · DER awam")}{" "}
                {data.spki} · {tr("private DER", "私钥 DER", "DER peribadi")}{" "}
                {data.pkcs8} ·{" "}
                {"ciphertext" in data
                  ? tr("ciphertext ", "密文 ", "teks sifer ") + data.ciphertext
                  : tr("signature ", "签名 ", "tandatangan ") + data.signature}
              </p>
              {mode === 2 && (
                <>
                  {data.ms.map((r) => (
                    <div key={r.op}>
                      <b>{r.op}</b> · mean {r.mean.toFixed(4)} ms{" "}
                      <meter
                        value={r.mean}
                        max={Math.max(...data.ms.map((x) => x.mean))}
                      />{" "}
                      <details>
                        <summary>{tx("Statistics")}</summary>Median{" "}
                        {r.median.toFixed(4)} · σ {r.sd.toFixed(4)} · p95{" "}
                        {r.p95.toFixed(4)} ms
                      </details>
                    </div>
                  ))}
                  <p>
                    Node {data.runtime} · OpenSSL {data.openssl} ·{" "}
                    {data.platform} · {String(data.at)}.{" "}
                    {tr(
                      "Timings exclude transport and rendering. System load affects small samples.",
                      "计时不含传输及渲染，小样本易受系统负载影响。",
                      "Masa tidak termasuk penghantaran dan paparan. Beban sistem mempengaruhi sampel kecil.",
                    )}
                  </p>
                  <button
                    onClick={() =>
                      download("benchmark.json", JSON.stringify(data))
                    }
                  >
                    JSON
                  </button>
                  <button
                    onClick={() =>
                      download(
                        "benchmark.csv",
                        "op,mean,median,sd,p95\n" +
                          data.ms
                            .map((x) => Object.values(x).join(","))
                            .join("\n"),
                      )
                    }
                  >
                    CSV
                  </button>
                  <button onClick={() => window.print()}>
                    {tx("Print / PDF")}
                  </button>
                </>
              )}
            </>
          )}
        </>
      )}
    </article>
  );
}
export default function Labs() {
  const { lab } = useParams();
  const owner = useOwner();
  if (owner === undefined) return <article role="status">…</article>;
  return lab === "PQC" ? (
    <PQC />
  ) : lab === "BB84" ? (
    <BB />
  ) : lab === "Progress" ? (
    <Progress key={owner} owner={owner} />
  ) : (
    <Academy key={owner} owner={owner} />
  );
}
