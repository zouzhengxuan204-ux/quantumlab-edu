import { test, expect } from "vitest";
import { available, bench } from "./crypto.js";
test("reject unknown", () =>
  expect(() => bench({ name: "unknown" })).toThrow());
for (const name of available)
  test(name, () => {
    for (const changed of [false, true]) {
      let r = bench({ name, changed, message: "abc", runs: 2 });
      expect(r.agreements).toBe(changed ? 0 : 2);
      expect(JSON.stringify(r)).not.toMatch(
        /sharedKey|privateKey|BEGIN PRIVATE/,
      );
    }
  });
