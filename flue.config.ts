import { defineConfig } from "@flue/runtime/config";

export default defineConfig({
  target: "cloudflare",
  app: "./workers/app.ts",
  agents: "workers/agents/**/*.ts",
  providers: [],
});
