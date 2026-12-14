import { circuitKey } from "./session";
import { tx } from "./i18n";
import { useState, useEffect, useRef } from "react";
import { db, rpc, Code, Form } from "./classroom";
import { tr as t } from "./language";
import Sphere from "./sphere";
import { schema, simulate, reduced, abs } from "@ql/engine";
export default function Live({
  user,
  room,
  course,
  mine,
  close,
}: {
  user: string;
  room: string;
  course: string;
  mine: boolean;
  close: () => void;
}) {
  const [snap, S] = useState<Record<string, any>>(),
    [msg, M] = useState(""),
    socket = useRef<WebSocket | null>(null);
  const sync = async () => {
    let x = await rpc("sync", { room, course });
    S((old) => (!old || x.version >= old.version ? x : old));
  };
  useEffect(() => {
    let active = true,
      timer: number;
    const load = () =>
      sync()
        .then(() => M(""))
        .catch(() =>
          M(t("Session unavailable", "课堂不可用", "Sesi tidak tersedia")),
        );
    async function connect() {
      const token = (await db!.auth.getSession()).data.session?.access_token;
      if (!active || !token) return;
      const ws = (socket.current = new WebSocket(
        "ws://" + location.host + "/live",
      ));
      ws.onopen = () => ws.send(JSON.stringify({ token, room, course }));
      ws.onmessage = load;
      ws.onclose = () => {
        if (active) timer = window.setTimeout(connect, 1800);
      };
    }
    connect();
    load();
    let poll = setInterval(load, 6000);
    return () => {
      active = false;
      clearInterval(poll);
      clearTimeout(timer);
      socket.current?.close();
    };
  }, [room, course]);
  async function send(action: string, p: Record<string, unknown>) {
    await rpc(action, { course, room, version: snap?.version, ...p });
    if (socket.current?.readyState === 1) socket.current.send("sync");
    if (action === "leave") close();
    else await sync();
  }
  const control = async (event: string, change: Record<string, unknown>) => {
    try {
      const current = await rpc("sync", { room, course });
      if (JSON.stringify(current.state) !== JSON.stringify(snap?.state)) {
        S(current);
        M(
          t(
            "State changed, retry",
            "状态已改变，请重试",
            "Keadaan berubah, cuba lagi",
          ),
        );
        return;
      }
      await send("control", { event, change, version: current.version });
    } catch {
      M(t("Refresh and retry", "请刷新后重试", "Muat semula dan cuba lagi"));
    }
  };
  if (!snap)
    return (
      <section>
        {msg || "…"}
        <button onClick={close}>{tx("Close")}</button>
      </section>
    );
  const st = snap.state,
    step = st.step,
    parsed = schema.safeParse(st.circuit);
  if (!parsed.success) return <p>Invalid circuit</p>;
  const circuit = parsed.data,
    ops = circuit.ops.slice(0, step),
    v = simulate({ ...circuit, ops }),
    ended = st.status === "ended",
    running = st.status === "running";
  return (
    <section data-testid="live">
      <h2>
        {t("Live laboratory", "实时实验室", "Makmal langsung")} ·{" "}
        <span>
          {running
            ? t("running", "进行中", "berjalan")
            : ended
              ? t("ended", "已结束", "tamat")
              : t("paused", "已暂停", "dijeda")}
        </span>
      </h2>
      {msg}
      {mine && (
        <>
          <Code kind="code" value={snap.code} />
          <p>
            {t("Connected", "已连接", "Disambung")} · {snap.people?.length || 0}
          </p>
          {snap.people?.map((x: any) => (
            <p key={x.id}>
              {x.id.slice(0, 8)} {x.hand}
            </p>
          ))}
        </>
      )}
      <p data-testid="step">
        {step} / {circuit.ops.length} ·{" "}
        {ops.map((o) => o.gate + " q" + o.q).join(" → ")}
      </p>
      <Sphere v={reduced(v, 0).xyz} />
      {v.map((x, i) => (
        <span key={i}>
          {i.toString(2).padStart(circuit.n, "0")} · {(abs(x) * 100).toFixed(1)}
          %　
        </span>
      ))}
      {ended ? (
        <button onClick={close}>{tx("Close")}</button>
      ) : mine ? (
        <div>
          <button
            onClick={() =>
              control(running ? "SESSION_PAUSED" : "SESSION_RESUMED", {
                status: running ? "paused" : "running",
              })
            }
          >
            {running
              ? t("Pause", "暂停", "Jeda")
              : t("Resume", "继续", "Sambung")}
          </button>
          <button
            disabled={!step || !running}
            onClick={() => control("QUANTUM_STATE_UPDATED", { step: step - 1 })}
          >
            −
          </button>
          <button
            disabled={!running || step >= circuit.ops.length}
            onClick={() => control("GATE_APPLIED", { step: step + 1 })}
          >
            {t("Advance", "下一步", "Maju")}
          </button>
          <button
            onClick={() =>
              control("EXPERIMENT_SELECTED", {
                step: 0,
                circuit: {
                  n: 2,
                  ops: [
                    { gate: "H", q: 0 },
                    { gate: "CX", c: 0, q: 1 },
                  ],
                },
              })
            }
          >
            Bell
          </button>
          {localStorage[circuitKey(user)] && (
            <button
              onClick={() =>
                control("CIRCUIT_UPDATED", {
                  step: 0,
                  circuit: schema.parse(
                    JSON.parse(localStorage[circuitKey(user)]),
                  ),
                })
              }
            >
              {tx("Broadcast saved circuit")}
            </button>
          )}
          <Form
            label={t("Launch poll", "发起投票", "Mulakan undian")}
            run={(p) => send("control", { event: "POLL_STARTED", change: p })}
          >
            <input name="question" required placeholder={tx("Prediction")} />
          </Form>
          {st.question && (
            <Form
              label={t("Reveal", "公布", "Dedahkan")}
              run={(p) =>
                send("control", { event: "RESULTS_REVEALED", change: p })
              }
            >
              <input
                name="reveal"
                required
                placeholder={tx("Answer and feedback")}
              />
            </Form>
          )}
          <button
            onClick={() =>
              confirm(t("End session?", "结束本次课堂？", "Tamatkan sesi?")) &&
              control("SESSION_ENDED", { status: "ended" })
            }
          >
            {t("End session", "结束课堂", "Tamat sesi")}
          </button>
        </div>
      ) : (
        <>
          <Form
            label={t("Raise hand", "举手", "Angkat tangan")}
            run={(p) => send("hand", p)}
          >
            <input name="text" required placeholder="?" />
          </Form>
          <button onClick={() => send("leave", {}).catch(close)}>
            {tx("Leave")}
          </button>
        </>
      )}
      <h3>{st.question}</h3>
      {!mine &&
        running &&
        st.question &&
        !st.reveal &&
        ["0", "1", "50/50"].map((answer) => (
          <button
            key={answer}
            onClick={() =>
              send("vote", { answer, round: st.round })
                .then(() => M("✓"))
                .catch(() =>
                  M(
                    t(
                      "Already answered or poll closed",
                      "已作答或投票已结束",
                      "Sudah dijawab atau undian tamat",
                    ),
                  ),
                )
            }
          >
            {answer}
          </button>
        ))}
      <p>{st.reveal}</p>
      {Object.entries(snap.results || {}).map(([k, v]) => (
        <div key={k}>
          {k}{" "}
          <progress
            max={Object.values(snap.results).reduce<number>(
              (a, b) => a + Number(b),
              0,
            )}
            value={Number(v)}
          />{" "}
          {String(v)}
        </div>
      ))}
    </section>
  );
}
