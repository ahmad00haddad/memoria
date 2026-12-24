import { cleanup, counts, dropSeed, readSeed } from "./db";
import { SLOT } from "./env.mjs";

export default async function () {
  const { before } = readSeed();
  await cleanup();
  dropSeed();
  if (SLOT) return; // مسارات ثانية تكتب بنفس الوقت، فالعدد الكلي لا يعني شيئاً. الفحص الكامل بالتشغيل العادي
  const after = await counts();
  const diff = Object.keys(before).filter((k) => before[k] !== after[k]).map((k) => `${k} ${before[k]} -> ${after[k]}`);
  if (diff.length) throw new Error(`dev database not back to its starting state: ${diff.join(", ")}`);
}
