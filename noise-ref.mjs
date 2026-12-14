import { noisy, simulate } from "@ql/engine";
import { readFileSync } from "node:fs";
console.log(
  JSON.stringify(
    JSON.parse(readFileSync(0, "utf8")).map(
      ({ c, q, k, p }) => noisy(simulate(c), q, k, p).density,
    ),
  ),
);
