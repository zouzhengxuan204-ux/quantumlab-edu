import { lessons, modules, byId, paths } from "./curriculum";
import PathPlanner from "./path-planner";
import { translate as T } from "./guide";
import { tx } from "./i18n";
import { db, circuitKey, useOwner } from "./session";
import { useState as state, useEffect, type FormEvent } from "react";
import { NavLink, useLocation } from "react-router-dom";
import QR from "qrcode";
import { tr as t, lang } from "./language";
import { download } from "./ui";
import { simulate, reduced, schema, abs } from "@ql/engine";
import Sphere from "./sphere";
type Row = Record<string, any>;
// Translate generated text only while it still matches the original curriculum.
// Keep instructor text and older published versions as assigned.
function localizedTask(row: Row) {
  const l = row.path_id ? byId.get(row.module) : undefined;
  if (!l) return row;
  const matches = (["en", "zh-CN", "ms"] as const).some(
    (lang) =>
      l.title[lang] === row.title &&
      l.experiments.map((e) => e.guide[lang]).join("\n") === row.instructions,
  );
  return matches
    ? {
        ...row,
        title: T(l.title),
        instructions: l.experiments.map((e) => T(e.guide)).join("\n"),
      }
    : row;
}
async function rpc(action: string, p: Row = {}) {
  if (!p.course) delete p.course;
  const r = await db!.rpc("lab", { action, p });
  if (r.error) throw r.error;
  return r.data;
}
function Form({
  children,
  run,
  label,
}: {
  children?: React.ReactNode;
  run: (p: Row) => Promise<unknown>;
  label: string;
}) {
  const [status, S] = state("");
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget;
    S("…");
    try {
      await run(Object.fromEntries(new FormData(f)));
      S(t("Saved", "已保存", "Disimpan"));
    } catch {
      S(
        t(
          "Check input, access and deadline.",
          "请检查输入、权限和截止时间。",
          "Semak input, akses dan tarikh akhir.",
        ),
      );
    }
  }
  return (
    <form onSubmit={send}>
      {children}
      <button disabled={status === "…"}>{label}</button>
      <span role="status">{status}</span>
    </form>
  );
}
function Code({ value, kind }: { value: string; kind: string }) {
  const [src, S] = state("");
  useEffect(() => {
    QR.toDataURL(location.origin + "/#/Classroom?" + kind + "=" + value).then(
      S,
    );
  }, [value]);
  return (
    <div>
      {src && <img alt="QR" src={src} />}{" "}
      <code data-testid={kind}>{value}</code>
    </div>
  );
}
const pages =
  "dashboard courses students lessons experiments assignments quizzes submissions grades analytics classroom reports settings".split(
    " ",
  );
const labels = t(
  pages.join("|"),
  "概览|课程|学生|课时|实验|作业|测验|提交|成绩|分析|直播课堂|报告|设置",
  "Ringkasan|Kursus|Pelajar|Pelajaran|Eksperimen|Tugasan|Kuiz|Penyerahan|Gred|Analitik|Kelas langsung|Laporan|Tetapan",
).split("|");
export default function Classroom() {
  const user = useOwner();
  return user ? <School key={user} user={user} /> : null;
}
function History({ course, work }: { course: string; work: string }) {
  const [rows, set] = state<Row[]>(),
    [error, E] = state(false);
  return (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open)
          rpc("history", { course, work })
            .then(set)
            .catch(() => E(true));
      }}
    >
      <summary>
        {t("Previous attempts", "历史提交", "Percubaan dahulu")}
      </summary>
      {error
        ? "!"
        : rows
          ? rows.map((r, i) => (
              <div key={i}>
                <small>{new Date(r.at).toLocaleString()}</small>
                <p>{r.body}</p>
                {r.grade && (
                  <p>
                    {r.grade.score} · {r.grade.feedback}
                  </p>
                )}
                {r.circuit && <pre>{JSON.stringify(r.circuit, null, 2)}</pre>}
              </div>
            ))
          : "…"}
    </details>
  );
}
function Questions({ editing, solution }: { editing: Row; solution?: Row }) {
  const [count, set] = state<number>(editing.prompts?.length || 1);
  const keys = editing.prompts
    ? JSON.parse(solution?.answer || "[]")
    : [solution?.answer];
  return (
    <fieldset>
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          {i + 1}
          <input
            required
            name={"prompt" + i}
            defaultValue={editing.prompts?.[i] ?? editing.instructions}
            placeholder={t("Question", "问题", "Soalan")}
          />
          <input
            required
            name={"key" + i}
            defaultValue={keys[i]}
            placeholder={tx("Expected answer")}
          />
        </div>
      ))}
      <button
        type="button"
        disabled={count === 20}
        onClick={() => set(count + 1)}
      >
        {t("Add question", "添加问题", "Tambah soalan")}
      </button>
      <button
        type="button"
        disabled={count === 1}
        onClick={() => set(count - 1)}
      >
        {t("Remove last", "移除末题", "Buang terakhir")}
      </button>
      <input
        name="explanation"
        defaultValue={solution?.explanation}
        placeholder={tx("Explanation")}
      />
    </fieldset>
  );
}
function CurriculumPicker({ initial }: { initial?: string }) {
  const [tag, set] = state(initial || ""),
    [path, P] = state("all");
  const selected = paths.find((x) => x.id === path)!;
  return (
    <fieldset>
      <legend>
        {t("Attach curriculum activity", "关联课程实验", "Pautkan aktiviti")}
      </legend>
      <select
        aria-label={t("Path", "学习路径", "Laluan")}
        value={path}
        onChange={(e) => {
          P(e.target.value);
          set("");
        }}
      >
        {paths.map((p) => (
          <option key={p.id} value={p.id}>
            {T(p.title)}
          </option>
        ))}
      </select>
      <select
        aria-label={t("Activity", "实验", "Aktiviti")}
        value={byId.has(tag) ? tag : ""}
        onChange={(e) => {
          const id = e.target.value,
            l = byId.get(id);
          set(id);
          const form = e.target.form;
          if (form && l) {
            const title = form.elements.namedItem("title") as HTMLInputElement;
            const desc = form.elements.namedItem(
              "instructions",
            ) as HTMLTextAreaElement;
            const old = byId.get(tag);
            if (!title.value || (old && title.value === T(old.title)))
              title.value = T(l.title);
            if (
              !desc.value ||
              (old &&
                desc.value ===
                  old.experiments.map((e) => T(e.guide)).join("\n"))
            )
              desc.value = l.experiments.map((e) => T(e.guide)).join("\n");
          }
        }}
      >
        <option value="">
          {t("Custom module", "自定义模块", "Modul tersuai")}
        </option>
        {modules
          .filter((m) => selected.modules.includes(m.id))
          .map((m) => (
            <optgroup label={T(m.title)} key={m.id}>
              {lessons
                .filter((l) => l.module === m.id)
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.id} · {T(l.title)}
                  </option>
                ))}
            </optgroup>
          ))}
      </select>
      <input
        name="module"
        placeholder={tx("Module")}
        value={tag}
        readOnly={byId.has(tag)}
        onChange={(e) => set(e.target.value)}
      />
    </fieldset>
  );
}
function School({ user }: { user: string }) {
  const loc = useLocation(),
    page = loc.pathname.split("/").pop()!,
    query = new URLSearchParams(loc.search),
    [home, H] = state<Row>(),
    [course, C] = state(sessionStorage.getItem("course" + user) || ""),
    [view, V] = state<Row>(),
    [msg, M] = state(""),
    [room, R] = state(sessionStorage.getItem("room" + user) || ""),
    [filter, F] = state(""),
    [editing, E] = state<Row>({}),
    [student, J] = state("");
  function choose(id: string) {
    C(id);
    if (id !== course) V(undefined);
    E({});
    J("");
    sessionStorage.setItem("course" + user, id);
  }
  function enter(id: string) {
    R(id);
    sessionStorage.setItem("room" + user, id);
  }
  async function refresh() {
    const x = await rpc("home");
    H(x);
    if (!x.courses.some((c: Row) => c.id === course))
      choose(x.courses[0]?.id || "");
  }
  useEffect(() => {
    refresh().catch(() =>
      M(t("Connection failed", "连接失败", "Sambungan gagal")),
    );
  }, []);
  useEffect(() => {
    if (!course) return;
    let active = true;
    const load = () =>
      rpc("view", { course })
        .then((v) => {
          if (active) V(v);
        })
        .catch(() => {
          if (active) {
            V(undefined);
            M(t("Access unavailable", "无法访问", "Akses tidak tersedia"));
          }
        });
    load();
    let id = setInterval(load, 5000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [course]);
  async function act(action: string, p: Row = {}) {
    const result = await rpc(action, { course, ...p });
    if (action === "create" || action === "enroll") {
      await refresh();
      choose(result.id);
    } else if (action === "join" || action === "start") {
      choose(result.course);
      enter(result.room);
    } else {
      await refresh();
      if (course) V(await rpc("view", { course }));
    }
    M(t("Updated", "已更新", "Dikemas kini"));
  }
  const click = (a: string, p: Row = {}) =>
    act(a, p).catch(() => M(t("Access denied", "访问被拒绝", "Akses ditolak")));
  if (!home) return <article>{msg || "…"}</article>;
  const teacher = home.teacher,
    mine = view?.mine,
    c = view?.course,
    work: Row[] = view?.work || [],
    tasks: Row[] = (view?.tasks || []).map(localizedTask),
    members: Row[] = view?.members || [],
    name = (id: string) =>
      members.find((m) => m.id === id)?.name || id.slice(0, 8);
  const dashboard = page === "Classroom" || page === "dashboard",
    kind: Record<string, string> = {
      lessons: "Lesson",
      assignments: "Assignment",
      experiments: "Experiment",
      quizzes: "Quiz",
    };
  return (
    <article className="school">
      <div className="head">
        <h2>
          {teacher
            ? t("Lecturer dashboard", "教师管理", "Papan pensyarah")
            : t("Student classroom", "学生课堂", "Kelas pelajar")}
        </h2>
      </div>
      {teacher && (
        <div>
          {pages.map((x, i) => (
            <NavLink key={x} to={"/lecturer/" + x}>
              {labels[i]}
            </NavLink>
          ))}
        </div>
      )}
      {!teacher && loc.pathname.startsWith("/lecturer/") ? (
        <p>Access denied</p>
      ) : (
        <>
          {(page === "courses" || dashboard) && (
            <>
              {teacher && (
                <Form
                  label={t("Create course", "创建课程", "Cipta kursus")}
                  run={(p) => act("create", p)}
                >
                  <input
                    name="title"
                    placeholder={t("Title", "标题", "Tajuk")}
                    required
                  />
                  <input
                    name="description"
                    placeholder={t("Description", "描述", "Penerangan")}
                  />
                </Form>
              )}
              <Form
                label={t("Enroll", "加入课程", "Daftar kursus")}
                run={(p) => act("enroll", p)}
              >
                <input
                  name="invite"
                  defaultValue={query.get("invite") || ""}
                  placeholder={t("Invitation code", "邀请码", "Kod jemputan")}
                  required
                />
              </Form>
            </>
          )}
          {(page === "settings" || dashboard) && (
            <details>
              <summary>{t("Profile", "个人资料", "Profil")}</summary>
              <Form
                label={t("Save profile", "保存资料", "Simpan profil")}
                run={(p) => act("profile", p)}
              >
                <input
                  name="name"
                  defaultValue={home.profile?.display_name}
                  required
                />
                <select
                  name="language"
                  defaultValue={
                    home.profile?.language || ["en", "zh-CN", "ms"][lang]
                  }
                >
                  {["en", "zh-CN", "ms"].map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </Form>
            </details>
          )}
          {home.courses.length > 0 && (
            <select
              aria-label="Course"
              value={course}
              onChange={(e) => {
                enter("");
                choose(e.target.value);
              }}
            >
              {home.courses.map((x: Row) => (
                <option value={x.id} key={x.id}>
                  {x.title}
                  {x.archived ? " · archived" : ""}
                </option>
              ))}
            </select>
          )}
          {msg && <p role="status">{msg}</p>}
          {(dashboard || page === "classroom") && (
            <>
              {mine && (
                <button
                  onClick={() =>
                    click("start", {
                      circuit: JSON.parse(
                        localStorage[circuitKey(user)] ||
                          '{"n":1,"ops":[{"gate":"H","q":0}]}',
                      ),
                    })
                  }
                >
                  {t("Start live session", "发起直播课", "Mulakan sesi")}
                </button>
              )}
              <Form
                label={t("Join live", "加入直播", "Sertai sesi")}
                run={(p) => act("join", p)}
              >
                <input
                  name="code"
                  required
                  defaultValue={query.get("code") || ""}
                  placeholder={t("Session code", "课堂码", "Kod sesi")}
                />
              </Form>
              {room && view && (
                <Live
                  user={user}
                  key={room}
                  room={room}
                  course={course}
                  mine={mine}
                  close={() => enter("")}
                />
              )}
            </>
          )}
          {view && (
            <>
              <h2>{c.title}</h2>
              <p>{c.description}</p>
              {mine &&
                !c.archived &&
                (dashboard || page === "lessons" || page === "experiments") && (
                  <details key={course} data-testid="class-planner">
                    <summary>
                      {t(
                        "Create and assign a learning path",
                        "编排与分配学习路径",
                        "Bina dan tugaskan laluan",
                      )}
                    </summary>
                    <PathPlanner
                      owner={user}
                      courseName={c.title}
                      assigned={tasks.map((a) => a.path_id).filter(Boolean)}
                      publish={(p) => act("assign_path", p)}
                    />
                  </details>
                )}
              {[
                ...new Set(
                  tasks.filter((a) => a.path_id).map((a) => a.path_id),
                ),
              ].map((pid) => {
                const list = tasks
                  .filter((a) => a.path_id === pid)
                  .sort((a, b) => a.path_position - b.path_position);
                const completed = list.filter((a) =>
                  work.some((w) => w.assignment_id === a.id),
                );
                const current = list.find((a) => !completed.includes(a));
                const first = list[0];
                return (
                  <div
                    key={pid}
                    className="pathSummary"
                    data-testid="class-sequence"
                  >
                    <strong>{first.path_title}</strong>
                    {mine ? (
                      <span>
                        {" "}
                        · {first.path_length}{" "}
                        {t("experiments", "项实验", "eksperimen")}
                        {!c.archived && (
                          <button
                            data-testid="path-visibility"
                            aria-pressed={first.published}
                            onClick={() =>
                              click("path_visibility", {
                                path_id: pid,
                                published: !first.published,
                              })
                            }
                          >
                            {first.published
                              ? t(
                                  "Unpublish path",
                                  "撤下路径",
                                  "Tarik balik laluan",
                                )
                              : t(
                                  "Republish path",
                                  "重新发布路径",
                                  "Terbitkan semula",
                                )}
                          </button>
                        )}
                      </span>
                    ) : (
                      <>
                        <progress
                          max={first.path_length}
                          value={completed.length}
                        />
                        {completed.length}/{first.path_length}
                        {current && (
                          <button
                            onClick={() =>
                              document
                                .getElementById("task-" + current.id)
                                ?.scrollIntoView({ block: "center" })
                            }
                          >
                            {t("Go to assignment", "前往作业", "Buka tugasan")}{" "}
                            · {current.title}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
              {mine && (dashboard || page === "courses") && (
                <>
                  <Code kind="invite" value={c.code} />
                  <details>
                    <summary>
                      {t("Edit course", "编辑课程", "Edit kursus")}
                    </summary>
                    <Form
                      key={course}
                      label={t("Update", "更新", "Kemas kini")}
                      run={(p) => act("course", p)}
                    >
                      <input name="title" defaultValue={c.title} />
                      <textarea
                        name="description"
                        defaultValue={c.description}
                      />
                    </Form>
                    <button onClick={() => click("course", { open: !c.open })}>
                      {c.open
                        ? t("Close enrollment", "关闭选课", "Tutup pendaftaran")
                        : t("Open enrollment", "开放选课", "Buka pendaftaran")}
                    </button>
                    <button
                      onClick={() =>
                        confirm(
                          t("Replace code?", "更换邀请码？", "Tukar kod?"),
                        ) && click("course", { rotate: true })
                      }
                    >
                      {tx("Rotate code")}
                    </button>
                    <button
                      onClick={() =>
                        confirm(
                          t(
                            "Change archive status?",
                            "更改归档状态？",
                            "Tukar status arkib?",
                          ),
                        ) && click("course", { archived: !c.archived })
                      }
                    >
                      {c.archived
                        ? t("Restore", "恢复", "Pulihkan")
                        : t("Archive", "归档", "Arkib")}
                    </button>
                  </details>
                </>
              )}
              {mine &&
                [
                  "dashboard",
                  "Classroom",
                  "analytics",
                  "reports",
                  "students",
                  "grades",
                ].includes(page) && (
                  <section>
                    <h3>
                      {home.courses.length} {labels[1]} · {members.length}{" "}
                      {labels[2]} · {work.length} {labels[7]}
                    </h3>
                    <input
                      placeholder={t(
                        "Search students",
                        "搜索学生",
                        "Cari pelajar",
                      )}
                      value={filter}
                      onChange={(e) => F(e.target.value)}
                    />
                    {members
                      .filter((m) =>
                        name(m.id).toLowerCase().includes(filter.toLowerCase()),
                      )
                      .map((m) => (
                        <div key={m.id}>
                          <button
                            onClick={() => J(student === m.id ? "" : m.id)}
                          >
                            {name(m.id)}
                          </button>
                          <progress
                            max={tasks.length || 1}
                            value={
                              new Set(
                                work
                                  .filter((w) => w.owner === m.id)
                                  .map((w) => w.assignment_id),
                              ).size
                            }
                          />{" "}
                          {
                            new Set(
                              work
                                .filter((w) => w.owner === m.id)
                                .map((w) => w.assignment_id),
                            ).size
                          }
                          /{tasks.length}
                          {page === "students" && (
                            <button
                              onClick={() =>
                                confirm(
                                  t(
                                    "Remove?",
                                    "移除此学生？",
                                    "Buang pelajar?",
                                  ),
                                ) && click("remove", { student: m.id })
                              }
                            >
                              {tx("Remove")}
                            </button>
                          )}
                        </div>
                      ))}
                    {tasks.map((a) => {
                      let attempts = work.filter(
                          (w) =>
                            w.assignment_id === a.id &&
                            members.some((m) => m.id === w.owner),
                        ),
                        rows = attempts.filter(
                          (w, i) =>
                            attempts.findIndex((x) => x.owner === w.owner) ===
                            i,
                        ),
                        scores = rows.filter((w) => w.grade);
                      return (
                        <p key={a.id}>
                          {a.title} ·{" "}
                          {t(
                            "Latest per student",
                            "每人最近一次",
                            "Terkini setiap pelajar",
                          )}{" "}
                          · {rows.length}/{members.length} ·{" "}
                          {scores.length
                            ? (
                                scores.reduce(
                                  (s, w) => s + Number(w.grade.score),
                                  0,
                                ) / scores.length
                              ).toFixed(1) +
                              " / " +
                              a.maximum
                            : "—"}
                        </p>
                      );
                    })}
                    <button
                      onClick={() =>
                        download(
                          "grades.csv",
                          "student,task,score,published\n" +
                            work
                              .map((w) =>
                                [
                                  w.owner,
                                  w.assignment_id,
                                  w.grade?.score,
                                  w.grade?.published,
                                ].join(","),
                              )
                              .join("\n"),
                        )
                      }
                    >
                      CSV
                    </button>
                    <button onClick={() => window.print()}>PDF</button>
                  </section>
                )}
              {mine && kind[page] && (
                <Form
                  key={editing.id || page}
                  label={
                    editing.id
                      ? t("Update", "更新", "Kemas kini")
                      : t("Publish", "发布", "Terbit")
                  }
                  run={async (p) => {
                    if (page === "quizzes") {
                      const items = Object.keys(p)
                        .filter((k) => k.startsWith("prompt"))
                        .map((k, i) => ({
                          prompt: p[k],
                          answer: p["key" + i],
                        }));
                      for (const k of Object.keys(p))
                        if (/^(prompt|key)\d+$/.test(k)) delete p[k];
                      p.items = items;
                    }
                    await act("task", {
                      ...p,
                      task: editing.id,
                      kind: kind[page],
                      retry: !!p.retry,
                      due: p.due ? new Date(p.due).toISOString() : "",
                    });
                    E({});
                  }}
                >
                  <input
                    name="title"
                    required
                    placeholder={tx("Title")}
                    defaultValue={editing.title}
                  />
                  <CurriculumPicker initial={editing.module} />
                  <textarea
                    name="instructions"
                    required
                    placeholder={tx("Instructions / rubric")}
                    defaultValue={editing.instructions}
                  />
                  <input
                    name="maximum"
                    aria-label="Marks"
                    type="number"
                    min="1"
                    max="10000"
                    defaultValue={editing.maximum || 100}
                  />
                  <input
                    name="due"
                    type="datetime-local"
                    defaultValue={
                      editing.due
                        ? new Date(
                            Date.parse(editing.due) -
                              new Date(editing.due).getTimezoneOffset() * 60000,
                          )
                            .toISOString()
                            .slice(0, 16)
                        : ""
                    }
                  />
                  <label>
                    <input
                      type="checkbox"
                      name="retry"
                      defaultChecked={editing.retry}
                    />
                    {tx("Resubmission")}
                  </label>
                  <select name="pre" defaultValue={editing.prerequisite || ""}>
                    <option value="">{tx("No prerequisite")}</option>
                    {tasks
                      .filter((a) => a.id !== editing.id)
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.title}
                        </option>
                      ))}
                  </select>
                  {page === "quizzes" && (
                    <Questions
                      editing={editing}
                      solution={view.keys?.[editing.id]}
                    />
                  )}
                </Form>
              )}
              {tasks
                .filter((a) => !kind[page] || a.kind === kind[page])
                .map((a) => (
                  <section key={a.id} id={"task-" + a.id}>
                    <small>
                      {a.path_id && (
                        <>
                          {a.path_title} · {a.path_position}/{a.path_length}{" "}
                          ·{" "}
                        </>
                      )}
                      {a.module} / {a.kind}
                    </small>
                    <h3>{a.title}</h3>
                    <p style={{ whiteSpace: "pre-line" }}>{a.instructions}</p>
                    {byId.has(a.module) && (
                      <NavLink to={"/Academy?lesson=" + a.module}>
                        {t("Open activity", "打开实验", "Buka aktiviti")} ·{" "}
                        {T(byId.get(a.module)!.title)} ↗
                      </NavLink>
                    )}
                    {a.due &&
                      new Date(a.due).toLocaleString(
                        document.documentElement.lang,
                      )}
                    {mine ? (
                      <>
                        {kind[page] && !a.path_id && (
                          <button
                            disabled={
                              !!a.prompts &&
                              work.some((w) => w.assignment_id === a.id)
                            }
                            onClick={() => E(a)}
                          >
                            {tx("Edit")}
                          </button>
                        )}
                        {!a.path_id && (
                          <button
                            onClick={() => click("publish", { task: a.id })}
                          >
                            {a.published
                              ? t("Unpublish", "取消发布", "Tarik balik")
                              : t("Publish", "发布", "Terbit")}
                          </button>
                        )}
                      </>
                    ) : !a.retry &&
                      work.some((w) => w.assignment_id === a.id) ? (
                      <p>✓ {t("Submitted", "已提交", "Telah dihantar")}</p>
                    ) : (
                      <Form
                        label={t("Submit", "提交", "Hantar")}
                        run={(p) =>
                          act("submit", {
                            task: a.id,
                            body: a.prompts
                              ? JSON.stringify(
                                  a.prompts.map(
                                    (_: string, i: number) => p["response" + i],
                                  ),
                                )
                              : p.body,
                            circuit: p.attach
                              ? JSON.parse(localStorage[circuitKey(user)])
                              : undefined,
                          })
                        }
                      >
                        {a.prompts ? (
                          a.prompts.map((prompt: string, i: number) => (
                            <label key={i}>
                              {i + 1}. {prompt}
                              <input required name={"response" + i} />
                            </label>
                          ))
                        ) : (
                          <textarea aria-label={a.title} required name="body" />
                        )}
                        {localStorage[circuitKey(user)] && (
                          <label>
                            <input type="checkbox" name="attach" />
                            {tx("Attach saved circuit")}
                          </label>
                        )}
                      </Form>
                    )}
                    {work
                      .filter(
                        (w) =>
                          w.assignment_id === a.id &&
                          (!student || student === w.owner),
                      )
                      .map((w) => (
                        <fieldset key={w.id}>
                          <legend>
                            {mine ? name(w.owner) : "✓"} ·{" "}
                            {new Date(w.created_at).toLocaleString()}
                          </legend>
                          {w.attempts > 1 && (
                            <History
                              key={w.attempts}
                              course={course}
                              work={w.id}
                            />
                          )}
                          {w.body}
                          {w.circuit && (
                            <pre>{JSON.stringify(w.circuit, null, 2)}</pre>
                          )}
                          {w.grade && (
                            <h3>
                              {w.grade.score}/{a.maximum} · {w.grade.feedback}
                            </h3>
                          )}
                          {mine && (
                            <Form
                              label={t("Save grade", "保存成绩", "Simpan gred")}
                              run={(p) =>
                                act("grade", {
                                  work: w.id,
                                  ...p,
                                  publish: !!p.publish,
                                })
                              }
                            >
                              <input
                                name="score"
                                type="number"
                                min="0"
                                max={a.maximum}
                                required
                                defaultValue={w.grade?.score}
                              />
                              <input
                                name="feedback"
                                placeholder={tx("Feedback")}
                                defaultValue={w.grade?.feedback}
                              />
                              <label>
                                <input
                                  name="publish"
                                  type="checkbox"
                                  defaultChecked={w.grade?.published}
                                />
                                {tx("Publish grade")}
                              </label>
                            </Form>
                          )}
                        </fieldset>
                      ))}
                  </section>
                ))}
            </>
          )}
        </>
      )}
    </article>
  );
}
import Live from "./live";
export { rpc, db, Code, Form };
