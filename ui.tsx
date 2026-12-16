import type { C } from "@ql/engine";

import katex from "katex";
import "katex/dist/katex.min.css";
export const fmt = ([a, b]: C) =>
  +a.toFixed(3) +
  (Math.abs(b) > 0.0005 ? (b > 0 ? "+" : "") + +b.toFixed(3) + "i" : "");
export function MathView({ s }: { s: string }) {
  return (
    <div
      className="math"
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(s, { throwOnError: false }),
      }}
    />
  );
}
export function download(name: string, s: string) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([s]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
