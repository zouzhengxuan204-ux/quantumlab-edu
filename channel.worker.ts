import { noisy, sample } from "@ql/engine";
self.onmessage = ({ data: { v, q, kind, p } }) => {
  const { density, ...result } = noisy(v, q, kind, p);
  postMessage({
    ...result,
    counts: sample(
      result.prob.map((x) => [Math.sqrt(x), 0]),
      1000,
    ),
  });
};
