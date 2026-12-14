import { chromium } from "@playwright/test";
import { simulate } from "@ql/engine";
import { spawn } from "node:child_process";
import { once } from "node:events";
const srv = process.env.QL_RUNNING
  ? null
  : spawn(process.execPath, ["--import", "tsx", "server.ts"], {
      stdio: ["ignore", "pipe", "inherit"],
    });
try {
  if (srv)
    await Promise.race([
      once(srv.stdout, "data"),
      once(srv, "exit").then(() => {
        throw Error("port busy");
      }),
    ]);
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    for (const width of [1366, 390]) {
      let p = await b.newPage({
        viewport: { width, height: width === 390 ? 844 : 768 },
      });
      p.on("pageerror", (e) => console.log(e.message));
      await p.goto("http://127.0.0.1:3100/#/Academy");
      await p.waitForSelector("article svg");
      console.log(
        "academy",
        width,
        await p.evaluate(() => [
          performance.now(),
          performance
            .getEntriesByType("resource")
            .filter((x) => x.name.includes(".js"))
            .reduce((s, x) => s + x.encodedBodySize, 0),
          performance.memory?.usedJSHeapSize,
        ]),
      );
      let start = performance.now();
      await p.goto("http://127.0.0.1:3100/#/");
      await p.waitForSelector(".sphere canvas,.sphere svg");
      console.log("sphere ready", performance.now() - start);
      console.log(
        "loopback",
        await p.evaluate(async () => {
          let t = performance.now();
          await (await fetch("/api/v1/algorithms")).json();
          return performance.now() - t;
        }),
      );
      await p.waitForTimeout(800);
      if (await p.locator(".sphere canvas").count()) {
        const rect = await p.locator(".sphere canvas").boundingBox();
        await p.mouse.move(rect.x + 100, rect.y + 100);
        await p.mouse.down();
        const begin = performance.now();
        await p.mouse.move(rect.x + 200, rect.y + 140, { steps: 20 });
        await p.mouse.up();
        console.log("20 orbit pointer steps ms", performance.now() - begin);
      }
      await p.screenshot({ path: "../work/profile" + width + ".jpg" });
      await p.close();
    }
  } finally {
    await b.close();
  }
} finally {
  srv?.kill();
}
for (let n = 1; n <= 5; n++) {
  const input = {
    n,
    ops: Array.from({ length: 64 }, (_, k) => ({
      gate: ["H", "RX", "Y", "T"][k % 4],
      q: k % n,
      t: 0.2,
    })),
  };
  for (let i = 0; i < 30; i++) simulate(input);
  let start = performance.now();
  for (let i = 0; i < 500; i++) simulate(input);
  console.log(n, (performance.now() - start) / 500);
}
