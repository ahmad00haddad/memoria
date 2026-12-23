import { cleanup, counts, dropSeed, readSeed } from "./db";

export default async function () {
  const { before } = readSeed();
  await cleanup();
  dropSeed();
  const after = await counts();
  const diff = Object.keys(before).filter((k) => before[k] !== after[k]).map((k) => `${k} ${before[k]} -> ${after[k]}`);
  if (diff.length) throw new Error(`dev database not back to its starting state: ${diff.join(", ")}`);
}
