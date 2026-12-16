import { tx } from "./i18n";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useEffect, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
type V = [number, number, number];
function line(points: V[], color: string, opacity = 1) {
  return new T.Line(
    new T.BufferGeometry().setFromPoints(
      points.map((p) => new T.Vector3(...p)),
    ),
    new T.LineBasicMaterial({ color, transparent: true, opacity }),
  );
}
function arc(
  f: (t: number) => V,
  color = "#539bc4",
  opacity = 0.39,
  end = Math.PI * 2,
) {
  return line(
    Array.from({ length: 101 }, (_, i) => f((end * i) / 100)),
    color,
    opacity,
  );
}
function grid() {
  const group = new T.Group();
  for (let i = -5; i <= 5; i++) {
    let y = i / 6,
      r = Math.sqrt(1 - y * y);
    group.add(
      arc(
        (t) => [r * Math.cos(t), y, r * Math.sin(t)],
        "#579fcf",
        i ? 0.32 : 0.95,
      ),
    );
  }
  for (let i = 0; i < 12; i++) {
    let a = (i * Math.PI) / 12;
    group.add(
      arc((t) => [
        Math.cos(t) * Math.cos(a),
        Math.sin(t),
        Math.cos(t) * Math.sin(a),
      ]),
    );
  }
  for (const [i, label] of [
    "+X",
    "−X",
    "+Y",
    "−Y",
    "+Z  |0⟩",
    "−Z  |1⟩",
  ].entries()) {
    const p: V = [0, 0, 0];
    p[[0, 2, 1][i >> 1]] = (i % 2 ? -1 : 1) * (i >> 1 === 1 ? -1 : 1);
    group.add(line([[0, 0, 0], p.map((x) => x * 1.16) as V], "#90b4da", 0.85));
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 80;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#dcf4ff";
    ctx.font = "bold 47px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(label, 160, 57);
    const s = new T.Sprite(
      new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false }),
    );
    s.scale.set(0.58, 0.145, 1);
    s.position.set(...p).multiplyScalar(1.28);
    group.add(s);
  }
  return group;
}
type Props = { v: V; path?: V[] };
function Scene({ v, path }: Props) {
  const { camera, gl, invalidate } = useThree(),
    net = useMemo(grid, []),
    trail = useMemo(
      () =>
        path?.length
          ? line(
              path.map(([x, y, z]) => [x, z, -y]),
              "#ffba56",
            )
          : null,
      [path],
    );
  useEffect(
    () => () =>
      net.traverse((o) => {
        if (o instanceof T.Line || o instanceof T.Sprite) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      }),
    [net],
  );
  useEffect(() => {
    if (!trail) return;
    const animate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    trail.geometry.setDrawRange(0, animate ? 1 : 129);
    invalidate();
    return () => {
      trail.geometry.dispose();
      trail.material.dispose();
    };
  }, [trail, invalidate]);
  useEffect(() => {
    const orbit = new OrbitControls(camera, gl.domElement);
    orbit.enablePan = false;
    orbit.minDistance = 3;
    orbit.maxDistance = 8;
    orbit.addEventListener("change", () => invalidate());
    return () => orbit.dispose();
  }, [camera, gl, invalidate]);
  const [x, y, z] = v,
    r = Math.hypot(...v),
    a = Math.atan2(y, x),
    b = Math.atan2(Math.hypot(x, y), z);
  const angles = useMemo(
    () => [
      arc((t) => [0.43 * Math.cos(t), 0, -0.43 * Math.sin(t)], "#bc96ff", 1, a),
      arc(
        (t) => [
          0.32 * Math.sin(t) * Math.cos(a),
          0.32 * Math.cos(t),
          -0.32 * Math.sin(t) * Math.sin(a),
        ],
        "#ffcd72",
        1,
        b,
      ),
    ],
    [a, b],
  );
  useEffect(
    () => () =>
      angles.forEach((l) => {
        l.geometry.dispose();
        l.material.dispose();
      }),
    [angles],
  );
  useFrame((_, dt) => {
    if (trail && trail.geometry.drawRange.count < 129) {
      trail.geometry.setDrawRange(
        0,
        Math.min(129, trail.geometry.drawRange.count + Math.ceil(dt * 260)),
      );
      invalidate();
    }
  });
  return (
    <>
      {trail && <primitive object={trail} />}
      <primitive object={net} />
      <mesh>
        <sphereGeometry args={[1, 64, 48]} />
        <meshBasicMaterial
          color="#137bb8"
          transparent
          opacity={0.09}
          depthWrite={false}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.036]} />
        <meshBasicMaterial color="#59faff" />
      </mesh>
      {r > 1e-8 && angles.map((l, i) => <primitive key={i} object={l} />)}
      <group
        quaternion={new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          new T.Vector3(x, z, -y).normalize(),
        )}
        scale={r}
      >
        <mesh position={[0, 0.46, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.92]} />
          <meshBasicMaterial color="#36edff" />
        </mesh>
        <mesh position={[0, 0.94, 0]}>
          <coneGeometry args={[0.052, 0.14]} />
          <meshBasicMaterial color="#36edff" />
        </mesh>
      </group>
    </>
  );
}
export default function Sphere({ v, path }: Props) {
  const [key, set] = useState(0),
    ok = useMemo(
      () => !!document.createElement("canvas").getContext("webgl2"),
      [],
    );
  return (
    <div className="sphere">
      {ok ? (
        <Canvas
          key={key}
          frameloop="demand"
          dpr={[1, 2]}
          camera={{ position: [2, 1.55, 4], fov: 35 }}
        >
          <Scene v={v} path={path} />
        </Canvas>
      ) : (
        <svg viewBox="-1.4 -1.4 2.8 2.8">
          {path?.length ? (
            <polyline
              points={path.map(([x, , z]) => x + "," + -z).join(" ")}
              stroke="#ffba56"
              fill="none"
              strokeWidth=".012"
            />
          ) : null}
          <circle r="1" fill="none" stroke="cyan" strokeWidth=".01" />
          <path
            d={"M0 0L" + v[0] + " " + -v[2]}
            stroke="cyan"
            strokeWidth=".03"
          />
          <text x="-.6" y="1.22" fill="white" fontSize=".13">
            XZ projection
          </text>
        </svg>
      )}
      {ok && (
        <button className="cam" onClick={() => set(key + 1)}>
          {tx("↺ Camera")}
        </button>
      )}
    </div>
  );
}
