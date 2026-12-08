import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// تكامل على قاعدة التطوير فقط (npm run test:dev). يحتاج SUPABASE_SERVICE_ROLE_KEY في .dev.vars.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { environment: "node", include: ["tests/dev/**/*.test.ts"], setupFiles: ["tests/dev/setup.ts"], testTimeout: 60_000, fileParallelism: false },
});
