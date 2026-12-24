// حارس الترجمة: كل نص عربي كان إله ترجمة بالنسخة المرجعية لازم يضل إله ترجمة، وبنفس الخانات {0}.
// ونص جديد أو معدّل بدون ترجمة = فشل. الاستعمال: node scripts/guards/i18n.mjs [ref] [--rename]
// --rename: المرجع قبل تغيير الاسم. منبدّل الاسم بالمرجع نفسه (rename-brand.mjs) وبعدها منقارن بنفس القواعد، بدون أي استثناء.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const AR = /[\u0600-\u06FF]/;
export const norm = (s) => s.replace(/\s+/g, " ").trim();
const ph = (s) => (s.match(/\{\d+\}/g) ?? []).sort().join();

export function literals(code, name = "x.tsx") {
  const sf = ts.createSourceFile(name, code, ts.ScriptTarget.Latest, true, name.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out = new Set();
  const go = (n) => {
    if (((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isJsxText(n)) && AR.test(n.text))) out.add(norm(n.text));
    ts.forEachChild(n, go);
  };
  go(sf);
  return out;
}

const index = (dict) => new Map(Object.entries(dict).map(([k, v]) => [norm(k), v]));

/** before/after = { files: Map<path, code>, dict } */
export function check(before, after) {
  const A = index(before.dict), B = index(after.dict);
  const all = (m) => { const s = new Map(); for (const [f, c] of m) for (const l of literals(c, f)) if (!s.has(l)) s.set(l, f); return s; };
  const la = all(before.files), lb = all(after.files);
  const errors = [];
  for (const [l, f] of lb) {
    if (la.has(l)) { if (A.has(l) && !B.has(l)) errors.push(`lost translation: ${l.slice(0, 90)} (${f})`); }
    else if (!B.has(l)) errors.push(`new text without translation: ${l.slice(0, 90)} (${f})`);
  }
  for (const [k, v] of B) if (A.get(k) !== v && v && ph(k) !== ph(v)) errors.push(`placeholders differ: ${k.slice(0, 90)}`);
  // ترجمة شالها أحد ونصّها ما زال يُبنى وقت التشغيل (قوالب، قاعدة البيانات): لازم مفتاح بديل
  const removed = [...A.keys()].filter((k) => !B.has(k) && !la.has(k)); // لم يكن نصاً حرفياً بالكود
  for (const k of removed) errors.push(`runtime key removed: ${k.slice(0, 90)}`);
  return { errors, literals: lb.size };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const ref = args.find((a) => !a.startsWith("--")) ?? "origin/main";
  const brand = args.includes("--rename") ? await import("../rename-brand.mjs") : { renameText: (s) => s, renameDict: (d) => d };
  const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 256e6 });
  const base = git("merge-base", ref, "HEAD").trim();
  const isCode = (f) => /^src\/.*\.tsx?$/.test(f) && !/\.test\.ts$|routeTree/.test(f);
  const now = new Map(readdirSync("src", { recursive: true }).map((f) => `src/${String(f).replaceAll("\\", "/")}`).filter(isCode).map((f) => [f, readFileSync(f, "utf8")]));
  const changed = git("diff", "--name-status", "--no-renames", base, "--", "src").trim().split("\n").filter(Boolean).map((l) => l.split("\t"));
  const old = new Map(now);
  for (const f of git("ls-files", "--others", "--exclude-standard", "--", "src").trim().split("\n").filter(Boolean)) old.delete(f);
  for (const [st, f] of changed) { if (!isCode(f)) continue; if (st === "A") old.delete(f); else old.set(f, git("show", `${base}:${f}`)); }
  for (const [f, c] of old) old.set(f, brand.renameText(c));
  const r = check({ files: old, dict: brand.renameDict(JSON.parse(git("show", `${base}:src/i18n/en.json`))) }, { files: now, dict: JSON.parse(readFileSync("src/i18n/en.json", "utf8")) });
  r.errors.forEach((e) => console.log(`✖ ${e}`));
  console.log(`translation guard: ${r.literals} Arabic texts, ${r.errors.length} problem(s) (base ${base.slice(0, 7)})`);
  process.exit(r.errors.length ? 1 : 0);
}
