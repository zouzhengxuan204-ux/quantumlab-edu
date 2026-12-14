import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const url = process.env.VITE_SUPABASE_URL;
assert.equal(url, "http://127.0.0.1:56321");
const newClient = () =>
  createClient(url, process.env.VITE_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
export async function accounts() {
  let users = [];
  for (let i = 0; i < 4; i++) {
    let email = "ql" + randomUUID() + "@example.com",
      password = randomUUID() + "Aa1!",
      db = newClient();
    const reg = await db.auth.signUp({ email, password });
    if (reg.error) throw Error(reg.error.message);
    if (!reg.data.session) {
      let mail;
      for (let j = 0; j < 20 && !mail; j++) {
        await new Promise((r) => setTimeout(r, 350));
        mail = (
          await (await fetch("http://127.0.0.1:56324/api/v1/messages")).json()
        ).messages.find((m) => m.To.some((t) => t.Address === email));
      }
      assert(mail, "Missing confirmation email");
      let body = await (
        await fetch("http://127.0.0.1:56324/api/v1/message/" + mail.ID)
      ).json();
      let link = body.HTML.match(/href="([^"]*verify[^"]*)"/)[1].replaceAll(
        "&amp;",
        "&",
      );
      assert.equal(new URL(link).hostname, "127.0.0.1");
      const res = await fetch(link, { redirect: "manual" });
      assert([302, 303].includes(res.status));
      console.log("email confirmed", i);
    }
    await db.auth.signOut();
    const login = await db.auth.signInWithPassword({ email, password });
    if (login.error) throw Error(login.error.message);
    const id = login.data.user.id;
    if (i < 2 && process.env.QL_TEST_DB_PASSWORD)
      execFileSync(
        "psql.exe",
        [
          "-X",
          "-w",
          "-h",
          "127.0.0.1",
          "-p",
          "56322",
          "-U",
          "postgres",
          "-d",
          "postgres",
          "-v",
          "ON_ERROR_STOP=1",
          "-c",
          "insert into lecturers(id) values ('" + id + "')",
        ],
        {
          env: { ...process.env, PGPASSWORD: process.env.QL_TEST_DB_PASSWORD },
        },
      );
    else if (i < 2)
      execFileSync("docker", [
        "exec",
        "supabase_db_quantumlab-pro",
        "psql",
        "-U",
        "postgres",
        "-v",
        "ON_ERROR_STOP=1",
        "-c",
        "insert into lecturers(id) values ('" + id + "')",
      ]);
    assert(!(await db.auth.refreshSession()).error);
    users.push({
      db,
      id,
      email,
      password,
      call: async (action, p = {}) => {
        let r = await db.rpc("lab", { action, p });
        if (r.error) throw Error(r.error.message);
        return r.data;
      },
    });
  }
  return users;
}
if (process.argv[2] === "check") {
  let [a, b, c, d] = await accounts();
  const table = "foundation_answers";
  assert(!(await c.db.from(table).upsert({ topic: 3, answer: "-3" })).error);
  assert(
    (await d.db.from(table).insert({ topic: 9, answer: "2", owner: c.id }))
      .error,
  );
  assert.equal((await d.db.from(table).select("*")).data.length, 0);
  assert.equal(
    (await c.db.from(table).select("answer").single()).data.answer,
    "-3",
  );
  console.log("progress isolation passed");
  let course = (await a.call("create", { title: "Validation" })).id,
    view = () => a.call("view", { course }),
    invite = (await view()).course.code;
  await assert.rejects(b.call("view", { course }));
  await assert.rejects(c.call("create", { title: "Forbidden" }));
  for (let student of [c, d]) await student.call("enroll", { invite });
  await a.call("task", {
    course,
    kind: "Assignment",
    title: "Test",
    maximum: 10,
    retry: false,
  });
  const task = (await view()).tasks[0].id;
  await c.call("submit", { course, task, body: "test" });
  assert.equal((await d.call("view", { course })).work.length, 0);
  let work = (await view()).work[0].id;
  await assert.rejects(
    d.call("grade", { course, work, score: 8, publish: true }),
  );
  await a.call("grade", { course, work, score: 8, publish: true });
  assert.equal((await c.call("view", { course })).work[0].grade.score, 8);
  await a.call("task", {
    course,
    kind: "Quiz",
    title: "Pair",
    maximum: 10,
    retry: true,
    items: [
      { prompt: "Odd prime", answer: "3" },
      { prompt: "Even prime", answer: "2" },
    ],
    explanation: "Review primes",
  });
  const quiz = (await view()).tasks.find((x) => x.title === "Pair").id;
  const student = await c.call("view", { course });
  assert.equal(student.keys, null);
  assert.deepEqual(student.tasks.find((x) => x.id === quiz).prompts, [
    "Odd prime",
    "Even prime",
  ]);
  for (const [values, score] of [
    [["3", "0"], 5],
    [["3", "2"], 10],
  ]) {
    await c.call("submit", {
      course,
      task: quiz,
      body: JSON.stringify(values),
    });
    const row = (await c.call("view", { course })).work.find(
      (w) => w.assignment_id === quiz,
    );
    assert.equal(row.grade.score, score);
    if (score === 10) {
      const history = await c.call("history", { course, work: row.id });
      assert.equal(history[0].grade.score, 5);
      assert.deepEqual(await d.call("history", { course, work: row.id }), []);
      assert.equal(
        (await a.call("history", { course, work: row.id })).length,
        1,
      );
    }
  }
  await assert.rejects(c.call("submit", { course, task: quiz, body: "[]" }));
  await assert.rejects(c.call("submit", { course, task, body: "again" }));
  await assert.rejects(
    a
      .call("task", {
        course,
        task,
        kind: "Assignment",
        title: "Test",
        maximum: 10,
        pre: quiz,
        retry: false,
      })
      .then(() =>
        a.call("task", {
          course,
          task: quiz,
          kind: "Quiz",
          title: "Pair",
          maximum: 10,
          pre: task,
          retry: true,
          items: [{ prompt: "Even prime", answer: "2" }],
        }),
      ),
  );
  console.log(
    "quiz grading, key isolation, history, validation and retry checks passed",
  );
  for (let x of [a, b, c, d]) await x.db.auth.signOut();
  console.log(
    "4 logins, refresh, authorization, published grade and logout passed",
  );
}
