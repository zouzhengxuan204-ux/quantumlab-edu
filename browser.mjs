import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
const srv = process.env.QL_RUNNING
  ? null
  : spawn(process.execPath, ["--import", "tsx", "server.ts"], {
      stdio: ["ignore", "pipe", "inherit"],
    });
try {
  if (srv)
    await Promise.race([
      new Promise((resolve) => srv.stdout.once("data", resolve)),
      new Promise((_, reject) =>
        srv.once("exit", () => reject(Error("server failed"))),
      ),
    ]);
  const browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_BROWSERS_PATH ? undefined : "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    for (const [width, height] of [
      [1440, 960],
      [390, 844],
      [820, 1100],
    ]) {
      const p = await browser.newPage({
        viewport: { width, height },
        hasTouch: width < 1000,
      });
      p.setDefaultTimeout(5000);
      p.on("pageerror", (e) => console.error(e.message));
      await p.goto("http://127.0.0.1:3100");
      await p.waitForSelector(".wire");
      await p.waitForTimeout(1100);
      const btn = (name) =>
        p.getByRole("button", { name, exact: true }).click();
      await p.screenshot({ path: "../work/" + width + ".jpg", quality: 78 });
      if (
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        throw Error("overflow");
      if (width < 1000) await btn("Tools");
      await btn("X");
      if (width < 1000) await btn("Actions ↑");
      await btn("↶ Undo");
      await btn("↷ Redo");
      await btn("Save experiment");
      if (width < 1000) await btn("Actions ↑");
      await btn("Reset");
      if (width < 1000) await btn("Close");
      if (width < 1000) await btn("Tools");
      await btn("Restore");
      if (width < 1000) await btn("Lab");
      await p.locator(".wire span").nth(1).waitFor();
      await btn("Run 1000 shots");
      await p.getByText(/1000 measurements/).waitFor();
      if (width < 1000) await btn("Results");
      console.log(width, await p.locator(".bar b").allTextContents());
      await p.getByText("Academy", { exact: true }).click();
      await p.locator("#prediction").fill("1");
      await btn("Check answer");
      await p.getByText(/^Correct/).waitFor();
      await p.getByText("BB84", { exact: true }).click();
      await btn("Next");
      await btn("Next");
      await p.getByText(/QBER/).waitFor();
      await p.getByText("PQC", { exact: true }).click();
      await btn("Benchmark");
      await btn("Run experiment");
      await p.getByText(/5\/5 successful/).waitFor();
      await p.close();
    }
  } finally {
    await browser.close();
  }
} finally {
  srv?.kill();
}
