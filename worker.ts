import { sample } from "@ql/engine";
self.onmessage = ({ data: [v, n, same] }) =>
  self.postMessage(sample(v, n, same));
