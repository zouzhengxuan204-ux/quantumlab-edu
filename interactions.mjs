import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_BROWSERS_PATH ? undefined : "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 868 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(8000);
  const root = "http://127.0.0.1:3100/#/";
  await p.goto(root);
  const btn = (name) => p.getByRole("button", { name, exact: true }).click();
  await btn("Tools");
  assert((await p.locator(".middle").boundingBox()).width > 760);
  await btn("Tools");
  await btn("Results");
  await btn("Results");
  await btn("RY");
  await p.getByText(/Gold trace/).waitFor();
  await p.locator(".channel summary").focus();
  await p.keyboard.press("Enter");
  await p.locator(".channel .bar").first().waitFor();
  for (const k of ["X", "Z", "depolarizing", "damping"]) {
    await p.locator(".channel select").selectOption(k);
    await p.locator(".channel input").fill("1");
    await p.locator(".channel .bar").first().waitFor();
    assert.equal(
      (await p.locator(".channel .bar b").allTextContents()).reduce(
        (a, b) => a + Number(b),
        0,
      ),
      1000,
    );
  }
  await p.screenshot({ path: "docs/noise.jpg" });
  await btn("Measure");
  await p.getByText(/measurements · collapsed/).waitFor();
  await btn("Reprepare");
  await p.locator(".channel").waitFor();
  await p.goto(root + "PQC");
  const svg = p.locator(".study svg");
  const before = await svg.getAttribute("aria-label");
  await p.locator(".study input").nth(1).fill("-1");
  assert.notEqual(before, await svg.getAttribute("aria-label"));
  await btn("Execute");
  await p.locator("article select").selectOption("ml-dsa-65");
  await p.locator("article input[type=checkbox]").check();
  await btn("Run experiment");
  await p.getByText(/0\/1 successful/).waitFor();
  await btn("◐ Theme");
  await p.goto(root + "Academy");
  await btn("Advanced");
  await p.locator(".guide pre").waitFor();
  await p.locator("#prediction").fill("1");
  await btn("Check answer");
  await p.goto(root + "Progress");
  await p.reload();
  await p.getByText(/Relative phase · Complete/).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "panels, keyboard, paths, channels, collapse, lattice, invalid signature, level and guest progress passed",
  );
} finally {
  await browser.close();
}
