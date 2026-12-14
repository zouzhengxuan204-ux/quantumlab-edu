import { chromium } from "@playwright/test";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const url = "http://127.0.0.1:3100";
assert.equal(process.env.VITE_SUPABASE_URL, "http://127.0.0.1:56321");
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_BROWSERS_PATH ? undefined : "msedge",
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(9000);
  const email = "ql" + randomUUID() + "@example.com",
    pass = randomUUID() + "Aa1!";
  const btn = (name) => page.getByRole("button", { name, exact: true }).click();
  const fill = (type, value) => page.locator("[name=" + type + "]").fill(value);
  async function confirm(type) {
    for (let i = 0; i < 24; i++) {
      const box = "http://127.0.0.1:56324/api/v1/";
      const messages = (await (await fetch(box + "messages")).json()).messages;
      for (const message of messages.filter((m) =>
        m.To.some((t) => t.Address === email),
      )) {
        const html = (await (await fetch(box + "message/" + message.ID)).json())
          .HTML;
        const link = html
          .match(/href="([^"]*verify[^"]*)"/)?.[1]
          .replaceAll("&amp;", "&");
        if (!link || new URL(link).searchParams.get("type") !== type) continue;
        assert.equal(new URL(link).origin, process.env.VITE_SUPABASE_URL);
        await page.goto(link).catch(() => {
          throw Error("Verification navigation failed");
        });
        return;
      }
      await page.waitForTimeout(300);
    }
    throw Error("Local mail missing for " + type);
  }
  await page.goto(url + "/#/Classroom");
  await btn("Register");
  await fill("email", email);
  await fill("password", pass);
  await btn("Continue");
  await page.getByText("Check your email.").waitFor();
  await confirm("signup");
  await page.waitForTimeout(1700);
  await page.goto(url + "/#/Classroom");
  await btn("Logout");
  console.log("UI registration, link confirmation and logout passed");
  await btn("Forgot password");
  await fill("email", email);
  await btn("Continue");
  await confirm("recovery");
  await page.waitForTimeout(1600)
  console.log("Recovery screen",await page.evaluate(()=>[location.search.includes('recover=1'),document.querySelector('h1,h2')?.textContent,document.querySelectorAll('[name=password]').length,document.querySelectorAll('[name=email]').length]))
  await fill("password", pass + "B");
  await btn("Continue");
  await btn("Logout");
  await page.goto(url + "/#/Classroom");
  await btn("Login");
  await fill("email", email);
  await fill("password", pass + "B");
  await btn("Continue");
  await btn("Logout");
  console.log("recovery link, password change and new login passed");
} finally {
  await browser.close();
}
