import { accounts } from "./authcheck.mjs";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const users = await accounts();
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_BROWSERS_PATH ? undefined : "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
const root = "http://127.0.0.1:3100/#/";
const btn = (p, name) => p.getByRole("button", { name, exact: true }).click();
const fill = (p, n, v) =>
  p
    .locator('[name="' + n + '"]')
    .first()
    .fill(v);
const see = (p, text) =>
  p
    .getByText(text, { exact: text !== "Correlated" })
    .filter({ visible: true })
    .first()
    .waitFor();
try {
  const [a, b, c, d] = await Promise.all(
    users.map(async (u, i) => {
      let p = await browser.newPage();
      p.setDefaultTimeout(12000);
      p.on("pageerror", (e) => console.log("UI", e.message.slice(0, 80)));
      await p.goto(root + "Classroom");
      await fill(p, "email", u.email);
      await fill(p, "password", u.password);
      await btn(p, "Continue");
      await see(p, i < 2 ? "Lecturer dashboard" : "Student classroom");
      await p.reload();
      await see(p, "Logout");
      return p;
    }),
  );
  console.log("4 sessions persisted");
  await fill(a, "title", "Optics");
  await btn(a, "Create course");
  const invite = await a.getByTestId("invite").innerText();
  await a.goto(root + "lecturer/assignments");
  await fill(a, "title", "Bell prediction");
  await fill(a, "instructions", "Explain");
  await btn(a, "Publish");
  await see(a, "Bell prediction");
  for (const p of [c, d]) {
    await fill(p, "invite", invite);
    await btn(p, "Enroll");
    await see(p, "Bell prediction");
  }
  await fill(c, "body", "Correlated");
  await btn(c, "Submit");
  await see(c, "Correlated");
  await a.goto(root + "lecturer/grades");
  await see(a, "Correlated");
  await fill(a, "score", "94");
  await fill(a, "feedback", "Good");
  await a.locator("[name=publish]").check();
  await btn(a, "Save grade");
  await see(c, "94/100 · Good");
  assert.equal(await d.getByText("Correlated").count(), 0);
  console.log("grades isolated");
  await a.goto(root + "lecturer/quizzes");
  await fill(a, "title", "Phase questions");
  await fill(a, "instructions", "Use degrees");
  await fill(a, "prompt0", "Half turn");
  await fill(a, "key0", "180");
  await btn(a, "Add question");
  await fill(a, "prompt1", "Quarter turn");
  await fill(a, "key1", "90");
  await a.locator("[name=retry]").check();
  await btn(a, "Publish");
  await fill(c, "response0", "180");
  await fill(c, "response1", "1");
  const quiz = c.locator("section").filter({ hasText: "Phase questions" });
  await btn(quiz, "Submit");
  await quiz.getByText(/50\/100/).waitFor();
  await fill(c, "response1", "90");
  await btn(quiz, "Submit");
  await quiz.getByText(/100\/100/).waitFor();
  await quiz.locator("summary").click();
  await quiz.getByText(/50 ·/).waitFor();
  console.log("two questions, resubmission and history passed");
  await a.goto(root + "lecturer/classroom");
  await btn(a, "Start live session");
  const code = await a.getByTestId("code").innerText();
  for (const p of [c, d]) {
    await fill(p, "code", code);
    await btn(p, "Join live");
    await see(p, "running");
  }
  const start = performance.now();
  await btn(a, "Advance");
  await c.getByTestId("step").filter({ hasText: /H q0/ }).waitFor();
  console.log("teacher click to student DOM ms", performance.now() - start);
  await d.reload();
  await d.getByTestId("step").waitFor();
  assert.match(await d.getByTestId("step").innerText(), /H q0/);
  await fill(a, "question", "Predict?");
  await btn(a, "Launch poll");
  await btn(c, "0");
  await btn(d, "1");
  await a.waitForFunction(
    () => document.querySelectorAll("[data-testid=live] progress").length === 2,
  );
  await fill(a, "reveal", "Balanced");
  await btn(a, "Reveal");
  await see(c, "Balanced");
  await btn(a, "Pause");
  await see(c, "paused");
  await btn(a, "Resume");
  await see(d, "running");
  await btn(d, "Leave");
  a.once("dialog", (dialog) => dialog.accept());
  await btn(a, "End session");
  await see(c, "ended");
  console.log("live workflow passed");
  await c.goto(root + "Academy");
  await c.locator("#prediction").fill("1");
  await btn(c, "Check answer");
  await c.getByText(/Synced/).waitFor();
  await c.goto(root + "Progress");
  await c.reload();
  await c.getByText(/Relative phase · Complete/i).waitFor();
  await d.goto(root + "Progress");
  await d.getByText(/Relative phase · Unattempted/i).waitFor();
  console.log("progress survives reload and stays private");
} finally {
  await browser.close();
}
