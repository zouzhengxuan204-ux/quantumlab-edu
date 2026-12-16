import { defineConfig } from "vite";
// Browser settings come from the validated public subset exposed by Fastify.
export default defineConfig({
  envPrefix: "QL_PUBLIC_",
  publicDir: false,
  build: { manifest: true, sourcemap: false },
});
