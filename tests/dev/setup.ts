// بيئة اختبارات قاعدة التطوير: تحميل المفاتيح وحارس يمنع أي قاعدة أخرى.
import { readFileSync } from "node:fs";

for (const file of [".env.development", ".dev.vars"]) {
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}
if (!process.env.SUPABASE_URL?.includes("ysqpmqulbeawzcatauqq")) throw new Error("dev database only");
if (!process.env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("missing service role key");
