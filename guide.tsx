import { tr } from "./language";
const entries = [
  [
    "Scale a state before normalization",
    "归一化前缩放向量",
    "Skalakan keadaan sebelum penormalan",
    "2(1,2) = (2,4)",
    "a * np.array([1,2])",
    "Try −2. Both signs change, unlike a relative phase.",
    "试试 −2。两个符号同时改变，区别于相对相位。",
    "Cuba −2. Kedua-dua tanda berubah, berbeza daripada fasa relatif.",
  ],
  [
    "Find a state length",
    "计算态向量长度",
    "Cari panjang keadaan",
    "‖(5,12)‖ = 13",
    "np.linalg.norm([5,12])",
    "Negate x. Length survives a reflection.",
    "把 x 改为相反数。反射不改变长度。",
    "Negatifkan x. Pantulan mengekalkan panjang.",
  ],
  [
    "Convert amplitudes to weights",
    "将振幅转换为权重",
    "Tukar amplitud kepada pemberat",
    "|2−i|² = 5",
    "abs(2-1j)**2",
    "Set x to zero. The imaginary part still contributes.",
    "将 x 设为零。虚部仍对模方有贡献。",
    "Tetapkan x kepada sifar. Bahagian khayalan masih menyumbang.",
  ],
  [
    "Undo a complex phase",
    "反转复数的相位",
    "Songsangkan fasa kompleks",
    "(1−2i)* = 1+2i",
    "np.conj(1-2j)",
    "Reflect across the real axis. The real part stays fixed.",
    "沿实轴反射，实部保持不变。",
    "Pantulkan pada paksi nyata. Bahagian nyata kekal.",
  ],
  [
    "Read a gate entry",
    "读取门矩阵元素",
    "Baca unsur matriks get",
    "A₁₂ = 2",
    "np.array([[1,2],[3,4]])[0,1]",
    "Swap the indices. Slider bits count from zero.",
    "交换两个索引。滑块的比特从零开始计数。",
    "Tukar indeks. Bit peluncur bermula pada sifar.",
  ],
  [
    "Compose two operations",
    "组合两个操作",
    "Gabungkan dua operasi",
    "(1,0)B = (3,1)",
    "np.array([1,0]) @ [[3,1],[4,2]]",
    "Set x to 1 and y to 0. This selects a row, not a column.",
    "设 x 为 1、y 为 0。观察选中的是哪一行。",
    "Tetapkan x kepada 1 dan y kepada 0 untuk memilih baris pertama.",
  ],
  [
    "Model an idle wire",
    "模拟空闲线路",
    "Modelkan wayar tanpa get",
    "I(2,−1) = (2,−1)",
    "np.eye(2) @ [2,-1]",
    "Move the endpoint. An identity operation preserves it even away from zero.",
    "拖动端点。恒等操作也保持非零向量。",
    "Gerakkan titik hujung. Identiti mengekalkan vektor bukan sifar.",
  ],
  [
    "Check a reversible gate",
    "检验可逆量子门",
    "Semak get boleh balik",
    "H†H = I",
    "H=np.array([[1,1],[1,-1]])/np.sqrt(2)\nH.conj().T @ H",
    "Rotate by 90°. Norm stays one even though the state changes.",
    "旋转 90°。态改变了，模长仍为一。",
    "Putar 90°. Keadaan berubah tetapi norma kekal satu.",
  ],
  [
    "Test distinguishability",
    "检验可区分性",
    "Uji kebolehbezaan",
    "⟨0|+⟩ = 1/√2",
    "np.vdot([1,0],np.ones(2)/np.sqrt(2))",
    "Find 90°. Zero overlap means orthogonality, not a zero vector.",
    "找到 90°。零内积表示正交，向量仍可非零。",
    "Cari 90°. Hasil sifar menunjukkan keortogonan.",
  ],
  [
    "Index a two-wire register",
    "定位双比特寄存器",
    "Indeks daftar dua bit",
    "|0⟩ ⊗ |1⟩ = |01⟩",
    "np.kron([1,0],[0,1])",
    "Swap the wires. The right bit has weight one.",
    "交换两条线路。右侧比特的权重为一。",
    "Tukar wayar. Bit kanan mempunyai pemberat satu.",
  ],
  [
    "Predict readout frequencies",
    "预测读出频率",
    "Ramalkan frekuensi bacaan",
    "|0.8|² = 0.64",
    "abs(.8)**2",
    "Try ±3. The sign disappears in this basis.",
    "分别试 ±3。此基下测量看不到符号。",
    "Cuba ±3. Tanda tidak kelihatan dalam asas ini.",
  ],
  [
    "Prepare valid amplitudes",
    "制备有效振幅",
    "Sediakan amplitud sah",
    "(1,1)/√2 ≈ (0.707,0.707)",
    "np.ones(2)/np.sqrt(2)",
    "Try (0,0). No normalization exists for zero.",
    "试试 (0,0)。零向量无法归一化。",
    "Cuba (0,0). Vektor sifar tidak boleh dinormalkan.",
  ],
  [
    "Decode a measured string",
    "解析测量比特串",
    "Nyahkod rentetan ukuran",
    "|11⟩ ↔ 3",
    'int("11",2)',
    "Set only b. The index is one, even with two wires.",
    "只将 b 置一。即便有两条线路，索引仍为一。",
    "Tetapkan b sahaja. Indeks ialah satu walaupun ada dua wayar.",
  ],
  [
    "Build a measurement bra",
    "构造测量左矢",
    "Bina bra ukuran",
    "(1,i)† = (1,−i)",
    "np.array([[1],[1j]]).conj().T",
    "Set y to 2. Transposing alone misses conjugation.",
    "设 y 为 2。只转置会漏掉复共轭。",
    "Tetapkan y kepada 2. Transpos sahaja mengabaikan konjugat.",
  ],
  [
    "Compare equivalent states",
    "比较等价态",
    "Bandingkan keadaan setara",
    "i|+⟩ → P(1) = ½",
    "abs(1j/np.sqrt(2))**2",
    "Rotate to 180°. A shared minus sign changes no outcome statistics.",
    "旋转到 180°。共同负号不改变测量统计。",
    "Putar ke 180°. Tanda negatif bersama mengekalkan statistik.",
  ],
  [
    "Observe interference",
    "观察干涉",
    "Perhatikan interferens",
    "φ = π/2 → P(0) = ½",
    "abs((1+np.exp(1j*np.pi/2))/2)**2",
    "Compare 0° with 180°. H turns a relative sign into a detectable difference.",
    "比较 0° 与 180°。H 把相对符号转化成可测差异。",
    "Bandingkan 0° dan 180°. H menjadikan tanda relatif boleh diukur.",
  ],
];
export function Guide({
  i,
  level,
  previous,
}: {
  i: number;
  level: number;
  previous: string;
}) {
  const [en, zh, ms, worked, program, tip, hint, petua] = entries[i];
  return (
    <div className="guide">
      <small>
        {tr("Goal", "目标", "Objektif")} · {tr(en, zh, ms)}
      </small>
      <p>
        {tr("Before this", "先修", "Prasyarat")} · {previous}
      </p>
      <b>{tr(tip, hint, petua)}</b>
      {level > 0 && (
        <p>
          {tr("Worked example", "例题", "Contoh")} · <code>{worked}</code>
        </p>
      )}
      {level === 2 && (
        <>
          <pre>
            import numpy as np{"\n"}
            {i === 0 ? "a = 2\n" : ""}
            {program}
          </pre>
          <a
            href="https://quantum.cloud.ibm.com/learning/courses/basics-of-quantum-information/single-systems/quantum-information"
            target="_blank"
            rel="noreferrer"
          >
            IBM Quantum Learning ↗
          </a>
        </>
      )}
    </div>
  );
}
