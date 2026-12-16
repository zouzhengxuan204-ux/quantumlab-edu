import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  catalog,
  modules,
  lessons,
  byId,
  prerequisites,
  recommend,
  search,
} from "./curriculum";
import { useProgress, correct } from "./curriculum/progress";
import type { Lesson } from "./curriculum/schema";
import { tr as t } from "./language";
import { tx } from "./i18n";
import { MathView } from "./ui";
import { Guide, translate as T } from "./guide";
import Activity from "./activities";
import Gates from "./gates";
import "./academy.css";
import PathPlanner from "./path-planner";
import { loadPlans, routes } from "./curriculum/plans";
const route = (l: Lesson) => "/Academy?lesson=" + l.id;
const labURL = (lab: string) =>
  lab === "BB84"
    ? "/BB84"
    : ["PQC", "kem", "dsa", "bench"].includes(lab)
      ? "/PQC?demo=" + lab
      : "/?preset=" + encodeURIComponent(lab === "noise" ? "Bell pair" : lab);
const heading = (id: string) => T(modules.find((m) => m.id === id)!.title);
function Study({
  lesson: l,
  owner,
  level,
  progress,
}: {
  lesson: Lesson;
  owner: string;
  level: number;
  progress: ReturnType<typeof useProgress>;
}) {
  const [draft, A] = useState<string>(),
    [feedback, F] = useState(""),
    [rev, R] = useState(0),
    [dual, D] = useState(localStorage.dual === "1"),
    [saving, S] = useState(false);
  const answer = draft ?? progress.rows[l.id]?.answer ?? "";
  const q = l.questions[0],
    pre = prerequisites(l);
  return (
    <>
      <div className="requires">
        {pre.length > 0 && (
          <>
            {t("Prerequisites", "先修概念", "Prasyarat")}
            {pre.map((p) => (
              <Link key={p.id} to={route(p)}>
                {progress.done.has(p.id) ? "✓ " : ""}
                {T(p.title)}
              </Link>
            ))}
          </>
        )}
      </div>
      <p>{T(l.concept.summary)}</p>
      {dual && (
        <p>
          {l.title.en} · {l.concept.summary.en}
        </p>
      )}
      {level > 0 && l.formulas.map((f) => <MathView key={f.id} s={f.tex} />)}
      <div className="lessonGrid">
        <div>
          <small>01 · {t("Predict", "预测", "Ramalkan")}</small>
          <h3>{T(q.text)}</h3>
          <form
            className="flex"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!answer.trim() || saving) return;
              const ok = correct(l.id, answer);
              S(true);
              F(
                (ok
                  ? t("Correct. ", "正确。", "Betul. ")
                  : t("Try again. ", "再试一次。", "Cuba lagi. ")) +
                  T(l.misconception.correction),
              );
              try {
                const saved = await progress.save(l.id, answer);
                F(
                  (prev) =>
                    prev +
                    (saved
                      ? owner
                        ? t(" · Synced", " · 已同步", " · Disegerakkan")
                        : ""
                      : t(
                          " · Save failed",
                          " · 保存失败",
                          " · Gagal disimpan",
                        )),
                );
              } catch {
                F(t("Save failed", "保存失败", "Gagal disimpan"));
              } finally {
                S(false);
              }
            }}
          >
            <input
              id="prediction"
              aria-label={T(q.text)}
              type="number"
              step="any"
              required
              value={answer}
              onChange={(e) => {
                A(e.target.value);
                F("");
              }}
            />
            <button disabled={!answer || saving} className="primary">
              {t("Check answer", "检查答案", "Semak jawapan")}
            </button>
          </form>
          <p role="status">{feedback}</p>
          <small>02 · {t("Experiment", "动手实验", "Eksperimen")}</small>
          {l.experiments.map((e, i) => (
            <div key={e.id}>
              <p>{T(e.guide)}</p>
              {e.lab && (
                <Link className="deepLink" to={labURL(e.lab)}>
                  {t("Open full lab", "打开完整实验", "Buka makmal")}
                  {l.experiments.length > 1 ? " " + (i + 1) : ""} ↗
                </Link>
              )}
            </div>
          ))}
          <label>
            <input
              type="checkbox"
              checked={dual}
              onChange={() => {
                localStorage.dual = dual ? "0" : "1";
                D(!dual);
              }}
            />
            {t("Bilingual", "双语", "Dwibahasa")}
          </label>
        </div>
        <div>
          <Activity key={rev} model={l.visualization.model} />
          <button
            onClick={() => {
              R(rev + 1);
              A("");
              F("");
            }}
          >
            {tx("Reset")}
          </button>
        </div>
      </div>
      <h3>
        03 · {t("Explain and review", "解释与复习", "Jelaskan dan semak")}
      </h3>
      <Guide lesson={l} level={level} />
      <p>{T(l.misconception.correction)}</p>
      <Gates key={rev} />
      <h3>{t("Sources and code", "学术资料与源码", "Sumber dan kod")}</h3>
      <div className="referenceList">
        {[...catalog.academic, ...catalog.github]
          .filter((r) => [...l.academic, ...l.github].includes(r.id))
          .map((r) => (
            <a key={r.id} href={r.url} target="_blank" rel="noreferrer">
              {r.name} ↗
            </a>
          ))}
      </div>
    </>
  );
}
export function Academy({ owner }: { owner: string }) {
  const [params, set] = useSearchParams(),
    [level, L] = useState(1),
    [query, Q] = useState("");
  const p = useProgress(owner);
  const [saved, setSaved] = useState(() => loadPlans(owner));
  const choices = routes(saved, T);
  const editing = params.has("planner");
  const previous = localStorage.getItem("ql:resume:" + owner);
  const id = params.get("lesson") || previous || "";
  const l = byId.get(id) || lessons[0];
  const path =
    choices.find(
      (x) =>
        x.id ===
          (params.get("path") ||
            (!params.has("lesson") &&
              localStorage.getItem("ql:path:" + owner))) && x.order.includes(l),
    ) || choices.find((x) => x.order.includes(l))!;
  const order = path.order;
  const custom = saved.some((p) => p.id === path.id);
  const next = recommend(l, p.done, order),
    mapping = params.has("map");
  const go = (item: Lesson, pid = path.id) => {
    const matching =
      choices.find((x) => x.id === pid && x.order.includes(item)) ??
      choices.find((x) => x.order.includes(item))!;
    set({ lesson: item.id, path: matching.id });
    Q("");
  };
  const matches = search(query);
  useEffect(() => {
    if (!mapping && !editing) {
      localStorage.setItem("ql:resume:" + owner, l.id);
      localStorage.setItem("ql:path:" + owner, path.id);
    }
    document.querySelector(".academy")?.scrollTo(0, 0);
  }, [l.id, mapping, owner, path.id, editing]);
  return (
    <article className="academy">
      <div className="head">
        <small>
          {t("ACADEMY", "学院", "AKADEMI")} / {p.done.size} · {lessons.length}
        </small>
        <button
          className={editing ? "on" : ""}
          data-testid="open-planner"
          onClick={() =>
            editing ? go(l) : set({ lesson: l.id, path: path.id, planner: "1" })
          }
        >
          {editing
            ? t("Back to lesson", "返回课程", "Kembali")
            : t("My paths", "我的路径", "Laluan saya")}
        </button>
        <button
          className={mapping ? "on" : ""}
          onClick={() =>
            mapping ? go(l) : set({ lesson: l.id, path: path.id, map: "1" })
          }
        >
          {mapping
            ? t("Back to lesson", "返回课程", "Kembali")
            : t("Knowledge map", "知识地图", "Peta ilmu")}
        </button>
      </div>
      {p.failed && (
        <p role="alert">
          {t(
            "Sync unavailable. Check local answers.",
            "同步不可用，请检查本机答案。",
            "Penyegerakan tidak tersedia.",
          )}
        </p>
      )}
      {editing ? (
        <PathPlanner
          owner={owner}
          onSave={setSaved}
          start={(plan) => set({ lesson: plan.steps[0], path: plan.id })}
        />
      ) : mapping ? (
        <>
          <h1>{t("Knowledge map", "知识地图", "Peta ilmu")}</h1>
          <input
            type="search"
            aria-label={t("Search knowledge", "搜索知识", "Cari ilmu")}
            value={query}
            placeholder={t(
              "Search topic, formula, ID or GitHub project",
              "搜索概念、公式、编号或 GitHub 项目",
              "Cari konsep, formula, ID atau projek",
            )}
            onChange={(e) => Q(e.target.value)}
          />
          <p role="status">
            {matches.length} / {lessons.length}
          </p>
          <div className="knowledge">
            {modules.map((m) => {
              const rows = matches.filter((x) => x.module === m.id);
              if (!rows.length) return null;
              return (
                <section key={m.id}>
                  <small>
                    {m.id} ·{" "}
                    {
                      {
                        core: t("Core", "核心", "Teras"),
                        elective: t("Elective", "选修", "Elektif"),
                        advanced: tx("Advanced"),
                      }[m.track]
                    }
                  </small>
                  <h2>{T(m.title)}</h2>
                  {rows.map((r) => (
                    <div key={r.id}>
                      <button
                        className={r === l ? "on" : ""}
                        onClick={() => go(r)}
                      >
                        {p.done.has(r.id) ? "✓ " : ""}
                        {T(r.title)}
                      </button>
                      <code>{r.id}</code>
                      <div>
                        {prerequisites(r).map((x) => (
                          <button
                            className="edge"
                            key={x.id}
                            onClick={() => go(x)}
                          >
                            ← {T(x.title)}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </section>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <div className="selectors">
            <select
              aria-label={t("Learning path", "学习路径", "Laluan")}
              value={path.id}
              onChange={(e) => {
                const a = choices.find((p) => p.id === e.target.value)!;
                go(a.order[0], a.id);
              }}
            >
              {choices.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
            <select
              aria-label={t("Module", "模块", "Modul")}
              value={l.module}
              onChange={(e) =>
                go(order.find((x) => x.module === e.target.value)!)
              }
            >
              {[...new Set(order.map((item) => item.module))].map((x) => (
                <option value={x} key={x}>
                  {x} · {heading(x)}
                </option>
              ))}
            </select>
            <select
              data-testid="lesson"
              aria-label={t("Lesson", "课程", "Pelajaran")}
              value={l.id}
              onChange={(e) => go(byId.get(e.target.value)!)}
            >
              {order
                .filter((x) => custom || x.module === l.module)
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {custom ? order.indexOf(x) + 1 + ". " : ""}
                    {T(x.title)}
                  </option>
                ))}
            </select>
          </div>
          {custom && (
            <div className="pathSummary">
              {path.label}
              <progress
                max={order.length}
                value={order.filter((item) => p.done.has(item.id)).length}
              />
              {order.filter((item) => p.done.has(item.id)).length}/
              {order.length}
            </div>
          )}
          <div className="head">
            <h1>{T(l.title)}</h1>
            <div className="flex">
              {[
                tx("Beginner"),
                t("Intermediate", "进阶", "Pertengahan"),
                tx("Advanced"),
              ].map((s, i) => (
                <button
                  key={i}
                  aria-pressed={level === i}
                  className={level === i ? "on" : ""}
                  onClick={() => L(i)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <Study
            key={l.id}
            lesson={l}
            level={level}
            progress={p}
            owner={owner}
          />
          <div className="head stepLinks">
            <button
              disabled={order.indexOf(l) === 0}
              onClick={() => go(order[order.indexOf(l) - 1])}
            >
              ← {t("Previous", "上一课", "Sebelum")}
            </button>
            {next && (
              <button onClick={() => go(next)}>
                {t("Recommended", "推荐", "Cadangan")} · {T(next.title)} ↗
              </button>
            )}
            <button
              disabled={order.indexOf(l) === order.length - 1}
              onClick={() => go(order[order.indexOf(l) + 1])}
            >
              {t("Next lesson", "下一课", "Seterusnya")} →
            </button>
          </div>
        </>
      )}
    </article>
  );
}
export function Progress({ owner }: { owner: string }) {
  const { rows, done, failed } = useProgress(owner);
  return (
    <article className="academy">
      <h1>
        {t("My progress", "我的进度", "Kemajuan saya")} · {done.size}/
        {lessons.length}
      </h1>
      <Link className="deepLink" to="/Academy">
        {t("Resume lesson", "继续学习", "Sambung pelajaran")} →
      </Link>
      {failed && (
        <p role="alert">{t("Sync failed", "同步失败", "Gagal disegerakkan")}</p>
      )}
      {modules.map((m) => {
        const ls = lessons.filter((l) => l.module === m.id);
        const n = ls.filter((l) => done.has(l.id)).length;
        return (
          <section key={m.id}>
            <h2>
              {T(m.title)} <progress value={n} max={ls.length} /> {n}/
              {ls.length}
            </h2>
            {ls.map((l) => (
              <Link key={l.id} to={route(l)}>
                {T(l.title)} ·{" "}
                {done.has(l.id)
                  ? t("Complete", "已完成", "Selesai")
                  : rows[l.id]
                    ? t("Review", "复习", "Ulang kaji") +
                      " " +
                      rows[l.id].answer
                    : t("Unattempted", "未作答", "Belum dicuba")}
              </Link>
            ))}
          </section>
        );
      })}
      <h3>
        {tx("Explain your observations")} ·{" "}
        {t("This browser only", "仅保存在本机", "Pelayar ini sahaja")}
      </h3>
      <textarea
        aria-label={tx("Explain your observations")}
        defaultValue={localStorage["notes" + owner]}
        onChange={(e) => (localStorage["notes" + owner] = e.target.value)}
      />
    </article>
  );
}
