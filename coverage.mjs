import { chromium, firefox, webkit } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
for (const [name, engine] of Object.entries({ firefox, webkit }))
  console.log(name, existsSync(engine.executablePath()));
const keys = (l) =>
  JSON.parse(readFileSync("src/locales/" + l + "/common.json", "utf8"));
for (let lang of ["en", "zh-CN", "ms"]) {
  assert(Object.keys(keys("en")).every((k) => keys(lang)[k]));
  console.log(lang, Object.keys(keys(lang)).length);
}
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_BROWSERS_PATH ? undefined : "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => console.error(e.message));
  for (const [i, lang] of ["en", "zh-CN", "ms"].entries()) {
    await p.goto("http://127.0.0.1:3100/#/Academy");
    await p.locator("header select").selectOption(String(i));
    await p.waitForFunction((l) => document.documentElement.lang === l, lang);
    const concepts = new Set();
    for (let j = 0; j < 16; j++) {
      await p.locator("article select").first().selectOption(String(j));
      const svg = p.locator(".visual svg[role=img]").first();
      await svg.waitFor();
      concepts.add(
        await p.locator(".visual").first().getAttribute("data-concept"),
      );
      assert.equal(await p.locator(".katex-error").count(), 0);
      const old = await svg.getAttribute("aria-label");
      await p.locator('input[aria-label="parameter 0"]').fill("0");
      assert.notEqual(await svg.getAttribute("aria-label"), old, "lesson " + j);
    }
    assert.equal(concepts.size, 16);
    await p.locator("summary").first().click();
    for (const g of await p
      .locator("[aria-label=Gate] option")
      .allTextContents()) {
      await p.locator("[aria-label=Gate]").selectOption(g);
      await p.locator("details progress").first().waitFor();
    }
    for (const [width, height] of [
      [360, 800],
      [390, 844],
      [768, 1024],
      [1366, 768],
      [1920, 1080],
    ]) {
      await p.setViewportSize({ width, height });
      for (const path of [
        "Academy",
        "BB84",
        "PQC",
        "Progress",
        "Classroom",
        "",
      ]) {
        await p.goto("http://127.0.0.1:3100/#/" + path);
        await p.waitForSelector(
          {
            Academy: "#prediction",
            BB84: "table",
            PQC: ".study",
            Progress: "textarea",
            Classroom: "input[name=email]",
          }[path] || ".wire",
        );
        if (lang === "zh-CN" && [390, 768, 1366].includes(width)) {
          await p.waitForTimeout(path ? 80 : 600);
          await p.screenshot({
            path: "docs/" + (path || "Studio") + "-" + width + ".jpg",
          });
        }
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          lang + " " + width + " " + path,
        );
        if (
          (width === 360 && path === "Academy") ||
          (width === 1366 && !path)
        ) {
          await p.waitForTimeout(400);
          await p.screenshot({ path: "docs/" + lang + width + ".jpg" });
        }
      }
    }
    console.log(lang, "16 lessons, 17 gates, 5 sizes");
  }
} finally {
  await browser.close();
}
