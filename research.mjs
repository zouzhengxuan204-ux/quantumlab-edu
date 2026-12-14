const list = [
  "Qiskit/qiskit",
  "Qiskit/qiskit-aer",
  "quantumlib/Cirq",
  "Strilanc/Quirk",
  "microsoft/QuantumKatas",
  "PennyLaneAI/pennylane",
  "qutip/qutip",
  "qulacs/qulacs",
  "open-quantum-safe/liboqs",
  "open-quantum-safe/liboqs-python",
  "open-quantum-safe/oqs-provider",
  "openssl/openssl",
  "PQClean/PQClean",
  "mrdoob/three.js",
  "pmndrs/react-three-fiber",
  "pmndrs/drei",
  "ManimCommunity/manim",
  "d3/d3",
  "KaTeX/KaTeX",
  "xyflow/xyflow",
  "moodle/moodle",
  "openedx/edx-platform",
  "excalidraw/excalidraw",
  "supabase/supabase",
  "supabase/realtime",
  "mathigon/textbooks",
  "rasidi3112/quantum-computing-simulation",
  "douvraslabs/QubitSim",
  "koraydns/quantum-attack-simulator",
];
for (let i = 0; i < list.length; i += 4) {
  await Promise.all(
    list.slice(i, i + 4).map(async (r) => {
      try {
        let [j, k] = await Promise.all(
          ["", "/releases/latest"].map(async (s) =>
            (await fetch("https://api.github.com/repos/" + r + s)).json(),
          ),
        );
        console.log(
          JSON.stringify([
            r,
            j.pushed_at,
            j.archived,
            j.license?.spdx_id,
            j.language,
            k.tag_name,
            j.default_branch,
            j.message,
          ]),
        );
      } catch {
        console.log(JSON.stringify([r]));
      }
    }),
  );
}
