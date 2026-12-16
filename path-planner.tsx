import { useRef, useState } from "react";
import { lessons, byId, search, modules } from "./curriculum";
import {
  loadPlans,
  completeSequence,
  move,
  portablePlan,
  storePlan,
  type Plan,
} from "./curriculum/plans";
import { tr as t } from "./language";
import { translate as T } from "./guide";
import { download } from "./ui";
import "./path-planner.css";

type Assignment = {
  path_id: string;
  title: string;
  maximum: number;
  retry: boolean;
  steps: { module: string; title: string; instructions: string }[];
};
type Props = {
  owner: string;
  onSave?: (plans: Plan[]) => void;
  start?: (p: Plan) => void;
  publish?: (p: Assignment) => Promise<void>;
  courseName?: string;
  assigned?: string[];
};
export default function PathPlanner({
  owner,
  onSave,
  start,
  publish,
  courseName,
  assigned = [],
}: Props) {
  const [saved, S] = useState(() => loadPlans(owner)),
    [id, I] = useState(""),
    [title, N] = useState(""),
    [steps, L] = useState<string[]>([]);
  const [filter, M] = useState(""),
    [query, Q] = useState(""),
    [msg, F] = useState(""),
    [confirm, C] = useState(false),
    [busy, B] = useState(false),
    [max, X] = useState(100),
    [retry, R] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const [arranging, setArranging] = useState(false);
  const sequence = completeSequence(steps),
    missing = sequence.length - steps.length;
  const draft = { version: 1 as const, title: title.trim(), steps };
  const ready = portablePlan.safeParse(draft).success;
  const matches = search(query).filter((l) => !filter || l.module === filter);
  const already = assigned.includes(id);
  function change(ids: string[]) {
    L(ids);
    F("");
    C(false);
  }
  function open(p?: Plan) {
    setArranging(!!p);
    I(p?.id || "");
    N(p?.title || "");
    change(p?.steps || []);
  }
  function save(copy = false) {
    if (!ready) return;
    try {
      const p = { ...draft, id: !id || copy ? crypto.randomUUID() : id };
      const next = storePlan(owner, p);
      I(p.id);
      S(next);
      onSave?.(next);
      F(
        t(
          "Saved in this browser",
          "已保存在此浏览器",
          "Disimpan dalam pelayar ini",
        ),
      );
      return p;
    } catch {
      F(
        t(
          "Storage unavailable. Export a copy.",
          "本机保存失败，请导出副本。",
          "Storan gagal. Eksport salinan.",
        ),
      );
    }
  }
  async function send() {
    if (!publish || busy || already || !ready) return;
    const p = save();
    if (!p) return;
    B(true);
    try {
      await publish({
        path_id: p.id,
        title: p.title,
        maximum: max,
        retry,
        steps: steps.map((lesson) => {
          const l = byId.get(lesson)!;
          return {
            module: lesson,
            title: T(l.title),
            instructions: l.experiments.map((e) => T(e.guide)).join("\n"),
          };
        }),
      });
      C(false);
      F(
        t(
          "Assigned to this course.",
          "已分配给本课程。",
          "Diberikan kepada kursus ini.",
        ),
      );
    } catch {
      F(
        t(
          "Assignment failed. Check your course access and migration 007.",
          "分配失败，请检查课程权限及迁移 007。",
          "Gagal. Semak akses kursus dan migrasi 007.",
        ),
      );
    } finally {
      B(false);
    }
  }
  return (
    <div className="planner" data-testid="planner">
      <div className="planBar">
        <span className="planTitle">
          {t(
            "Build a learning path",
            "编排学习路径",
            "Bina laluan pembelajaran",
          )}
        </span>
        <select
          aria-label={t("Saved paths", "已保存的路径", "Laluan disimpan")}
          value={id}
          disabled={busy}
          onChange={(e) => open(saved.find((p) => p.id === e.target.value))}
        >
          <option value="">{t("New path", "新建路径", "Laluan baharu")}</option>
          {saved.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title} · {p.steps.length}
            </option>
          ))}
        </select>
      </div>
      <div className="plannerTabs">
        <button aria-pressed={!arranging} onClick={() => setArranging(false)}>
          {t("Lessons", "选课", "Pelajaran")}
        </button>
        <button
          data-testid="arrange"
          aria-pressed={arranging}
          onClick={() => setArranging(true)}
        >
          {t("Arrange", "编排", "Susun")} · {steps.length}
        </button>
      </div>
      <div className="planGrid" data-arrange={arranging} inert={busy}>
        <div>
          <label>
            {t("Browse lessons", "查找课程", "Cari pelajaran")}
            <input
              type="search"
              value={query}
              placeholder={t(
                "Search title, concept or ID",
                "按标题、概念或编号查找",
                "Cari tajuk, konsep atau ID",
              )}
              onChange={(e) => Q(e.target.value)}
            />
          </label>
          <select
            aria-label={t("Filter module", "按模块筛选", "Tapis modul")}
            value={filter}
            onChange={(e) => M(e.target.value)}
          >
            <option value="">
              {t("All modules", "全部模块", "Semua modul")} · {lessons.length}
            </option>
            {modules.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id} · {T(m.title)}
              </option>
            ))}
          </select>
          <div className="planList">
            {matches.map((l) => (
              <button
                key={l.id}
                className="addStep"
                aria-label={t("Add", "添加", "Tambah") + " " + T(l.title)}
                data-add={l.id}
                disabled={steps.includes(l.id)}
                onClick={() => change([...steps, l.id])}
              >
                <span>
                  <small>{l.id}</small>
                  {T(l.title)}
                </span>
                <span>{steps.includes(l.id) ? "✓" : "＋"}</span>
              </button>
            ))}
            {!matches.length && (
              <p>
                {t("No matching lessons", "未找到匹配的课程", "Tiada padanan")}
              </p>
            )}
          </div>
        </div>
        <div>
          <label>
            {t("Path title", "路径名称", "Nama laluan")}
            <input
              data-testid="plan-title"
              value={title}
              maxLength={80}
              onChange={(e) => {
                N(e.target.value);
                F("");
                C(false);
              }}
              placeholder={t(
                "e.g. From states to interference",
                "例如，从量子态到干涉",
                "Contoh, daripada keadaan kepada interferens",
              )}
            />
          </label>
          <p className="planHint">
            <b>{steps.length}</b> {t("lessons", "节课", "pelajaran")} ·{" "}
            {t(
              "Use the arrows to reorder",
              "用箭头调整顺序",
              "Susun dengan anak panah",
            )}
          </p>
          {!steps.length ? (
            <p>
              {t(
                "Choose + beside a lesson to begin.",
                "点击课程旁的 ＋ 开始编排。",
                "Pilih + di sebelah pelajaran untuk bermula.",
              )}
            </p>
          ) : (
            <ol className="planList">
              {steps.map((key, i) => {
                const name = T(byId.get(key)!.title);
                return (
                  <li key={key} data-step={key}>
                    <span>
                      <small>
                        {String(i + 1).padStart(2, "0")} / {key}
                      </small>
                      {name}
                    </span>
                    <span className="stepTools">
                      <button
                        aria-label={t("Move up", "上移", "Naik") + " " + name}
                        disabled={i === 0}
                        onClick={() => change(move(steps, i, -1))}
                      >
                        ↑
                      </button>
                      <button
                        aria-label={
                          t("Move down", "下移", "Turun") + " " + name
                        }
                        disabled={i === steps.length - 1}
                        onClick={() => change(move(steps, i, 1))}
                      >
                        ↓
                      </button>
                      <button
                        aria-label={
                          t("Remove", "移除", "Alih keluar") + " " + name
                        }
                        onClick={() => change(steps.filter((x) => x !== key))}
                      >
                        ×
                      </button>
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
          {sequence.some((v, i) => v !== steps[i]) ? (
            <div className="planHint">
              {t(
                "Missing prerequisites",
                "待补先修课",
                "Prasyarat belum dimasukkan",
              )}{" "}
              · {missing}
              <button data-testid="repair" onClick={() => change(sequence)}>
                {t(
                  "Include and order prerequisites",
                  "补齐并排序先修课",
                  "Lengkapkan dan susun prasyarat",
                )}
              </button>
            </div>
          ) : steps.length > 0 ? (
            <p className="planHint">
              ✓{" "}
              {t(
                "Prerequisites are in order",
                "先修顺序完整",
                "Prasyarat teratur",
              )}
            </p>
          ) : null}
        </div>
      </div>
      <div className="planActions" inert={busy}>
        <button
          data-testid="save-plan"
          disabled={!ready}
          onClick={() => save()}
        >
          {t("Save path", "保存路径", "Simpan laluan")}
        </button>
        {id && (
          <button onClick={() => save(true)} disabled={!ready}>
            {t("Save a copy", "另存副本", "Simpan salinan")}
          </button>
        )}
        {start && (
          <button
            className="primary"
            data-testid="start-plan"
            disabled={!ready}
            onClick={() => {
              const p = save();
              if (p) start(p);
            }}
          >
            {t("Save & start", "保存并开始", "Simpan dan mula")}
          </button>
        )}
        {publish && (
          <button
            className="primary"
            data-testid="assign-plan"
            disabled={!ready || already}
            onClick={() => C(!confirm)}
          >
            {t("Assign path", "分配路径", "Tugaskan laluan")}
          </button>
        )}
        <button
          disabled={!ready}
          data-testid="export-plan"
          onClick={() =>
            download("quantumlab-path.json", JSON.stringify(draft, null, 2))
          }
        >
          {t("Export JSON", "导出 JSON", "Eksport JSON")}
        </button>
        <button onClick={() => file.current?.click()}>
          {t("Import JSON", "导入 JSON", "Import JSON")}
        </button>
        <input
          hidden
          ref={file}
          type="file"
          accept=".json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            try {
              if (f.size > 64000) throw Error();
              const data = portablePlan.parse(JSON.parse(await f.text()));
              open({ ...data, id: "" });
              F(
                t(
                  "Imported as a new draft.",
                  "已导入为新草稿。",
                  "Diimport sebagai draf baharu.",
                ),
              );
            } catch {
              F(
                t(
                  "Invalid path file. Check version, title and lesson IDs.",
                  "路径文件无效，请检查版本、标题与课程编号。",
                  "Fail tidak sah. Semak versi, tajuk dan ID.",
                ),
              );
            }
          }}
        />
      </div>
      <p className="planHint">
        {t(
          "Drafts stay in this browser. Export a copy to move between accounts or devices.",
          "草稿保存在本机。跨账号或设备使用时，先导出再导入。",
          "Draf disimpan dalam pelayar ini. Eksport untuk kegunaan pada akaun atau peranti lain.",
        )}
      </p>
      {already && (
        <p>
          {t(
            "Already assigned. Save a copy to assign a revised sequence.",
            "当前路径已分配。请另存副本后再分配修改版。",
            "Sudah ditugaskan. Simpan salinan untuk urutan baharu.",
          )}
        </p>
      )}
      {confirm && !already && (
        <div className="publishPanel">
          <b>
            {courseName} · {title}
          </b>
          <p>
            {t(
              "Publish one experiment per lesson. Each submission unlocks the next. Later draft edits leave existing tasks unchanged.",
              "每节课发布一项实验，学生提交后解锁下一项。之后编辑草稿不会改动已发布的作业。",
              "Terbitkan satu eksperimen setiap pelajaran. Penyerahan membuka tugasan seterusnya. Perubahan draf tidak mengubah tugasan yang telah diterbitkan.",
            )}
          </p>
          <label>
            {t("Points per experiment", "每项满分", "Markah setiap eksperimen")}{" "}
            <input
              type="number"
              min={1}
              max={10000}
              value={max || ""}
              onChange={(e) => X(+e.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={retry}
              onChange={(e) => R(e.target.checked)}
            />
            {t(
              "Allow resubmission",
              "允许重新提交",
              "Benarkan penyerahan semula",
            )}
          </label>
          <button
            className="primary"
            data-testid="confirm-plan"
            disabled={busy || !Number.isInteger(max) || max < 1 || max > 10000}
            onClick={send}
          >
            {t("Publish", "确认发布", "Terbitkan")} · {steps.length}
          </button>
          <button disabled={busy} onClick={() => C(false)}>
            {t("Cancel", "取消", "Batal")}
          </button>
        </div>
      )}
      <div role="status">{busy ? "…" : msg}</div>
    </div>
  );
}
