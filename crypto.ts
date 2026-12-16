import * as crypto from "node:crypto";
import { z } from "zod";
import os from "node:os";
export const input = z
  .object({
    name: z.enum([
      "ml-kem-512",
      "ml-kem-768",
      "ml-kem-1024",
      "ml-dsa-44",
      "ml-dsa-65",
      "ml-dsa-87",
    ]),
    changed: z.boolean(),
    message: z.string().max(500),
    runs: z.number().int().min(1).max(25),
  })
  .strict();
export function bench(data: unknown) {
  const { name, changed, message, runs } = input.parse(data),
    samples: Record<string, number[]> = {};
  function time<T>(key: string, fn: () => T) {
    let start = performance.now(),
      x = fn();
    (samples[key] ??= []).push(performance.now() - start);
    return x;
  }
  function once() {
    const { publicKey, privateKey } = time("keygen", () =>
      crypto.generateKeyPairSync(name as "ml-kem-768"),
    );
    const sizes = {
      spki: publicKey.export({ format: "der", type: "spki" }).length,
      pkcs8: privateKey.export({ format: "der", type: "pkcs8" }).length,
    };
    if (name.startsWith("ml-kem")) {
      const { ciphertext, sharedKey } = time("encapsulate", () =>
        crypto.encapsulate(publicKey),
      );
      if (changed) ciphertext[0] ^= 1;
      const other = time("decapsulate", () =>
        crypto.decapsulate(privateKey, ciphertext),
      );
      return {
        ...sizes,
        ciphertext: ciphertext.length,
        match: crypto.timingSafeEqual(sharedKey, other),
      };
    }
    const sig = time("sign", () =>
        crypto.sign(null, Buffer.from(message), privateKey),
      ),
      bytes = Buffer.from(message + (changed ? "!" : ""));
    return {
      ...sizes,
      signature: sig.length,
      match: time("verify", () => crypto.verify(null, bytes, publicKey, sig)),
    };
  }
  once();
  for (const k in samples) samples[k] = [];
  const results = Array.from({ length: runs }, once);
  return {
    name,
    changed,
    runs,
    ...results[0],
    agreements: results.filter((x) => x.match).length,
    at: new Date(),
    runtime: process.version,
    openssl: process.versions.openssl,
    platform: os.platform() + " " + os.arch(),
    ms: Object.entries(samples).map(([op, v]) => {
      v.sort((a, b) => a - b);
      let mean = v.reduce((a, b) => a + b) / runs;
      return {
        op,
        mean,
        median: (v[Math.floor(runs / 2)] + v[Math.floor((runs - 1) / 2)]) / 2,
        sd: Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / runs),
        p95: v[Math.ceil(0.95 * runs) - 1],
      };
    }),
  };
}
export const available = input.shape.name.options.filter((name) => {
  try {
    return bench({ name, message: "test", runs: 1, changed: false }).match;
  } catch {
    return false;
  }
});
