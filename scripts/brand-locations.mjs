// List every place the old brand name appears, sorted by what to do with it -> docs/brand-name-locations.md
// usage: node scripts/brand-locations.mjs   (read-only for the site; rerun any time to refresh the list)
import fs from "node:fs";
import path from "node:path";

const NAME = /ميموريا|memoria/i;
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", ".output", ".wrangler", "graphify-out", ".venv", "tools", ".tanstack", ".claude", "Lost videos", ".temp"]);
const SKIP_PATHS = /^docs\/(brand|logo-concepts)\//; // the new identity's own files
const SKIP_FILES = /package-lock\.json$|routeTree\.gen\.ts$|brand-name-locations\.md$|RENAME_PLAN_HALESSE\.md$|brand-locations\.mjs$|rename-brand\.mjs$|guards\.test\.mjs$|\.(png|jpe?g|webp|gif|ico|mp4|woff2?|ttf|zip|pdf)$/i;

const ARCHIVE = /^(docs|memoria-reel|\.lovable)\/|^(AUDIT_REPORT|ROADMAP|README)\.md$|^apply_ux\.js$|^supabase\/migrations\//;
const TOOLING = /^(scripts|tests|\.github|supabase\/tests)\/|\/tests\/|\.test\.ts$/;
const LINK = /[\w:/.@-]*(?:memoria-(?:production|jo)\.[\w.-]+|memoriaa\.zbooni\.com|@memoria\.jo|memoria\.app\/|@memoria_jo|MemoriaJoBot)[\w/.-]*/g;
const TECH = /[\w.:@/-]*(?:__memoria|memoria)[\w.:@/-]*/g; // lower-case forms are identifiers, never shown to people
const SHOWN = /Memoria|MEMORIA|ميموريا/;
const COMMENT = /^(\/\/|\/?\*|\{\/\*|<!--|#|--)/;

const GROUPS = {
  text: "1. بيتغيّر: نصوص بيشوفها الناس",
  i18n: "2. بيتغيّر مع النصوص بنفس اللحظة: الترجمة",
  link: "3. بيتغيّر مع الدومين والحسابات: روابط وعناوين",
  tech: "4. ما بيتغيّر: أسماء تقنية",
  note: "5. اختياري: تعليقات بالكود وأدوات وفحوصات",
};
const hits = Object.fromEntries(Object.keys(GROUPS).map((k) => [k, {}]));
const archive = {};
const add = (g, rel, line) => (hits[g][rel] ??= []).push(line);

(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    const rel = path.relative(".", p).split(path.sep).join("/");
    const st = fs.statSync(p);
    if (st.isDirectory()) { if (!SKIP_DIRS.has(f)) walk(p); continue; }
    if (SKIP_FILES.test(rel) || SKIP_PATHS.test(rel) || st.size > 2_000_000) continue;
    fs.readFileSync(p, "utf8").split(/\r?\n/).forEach((raw, i) => {
      if (!NAME.test(raw)) return;
      const s = raw.trim();
      const line = `${i + 1}: ${s.slice(0, 160)}`;
      if (ARCHIVE.test(rel)) { archive[rel] = (archive[rel] ?? 0) + 1; return; }
      if (rel === "src/i18n/en.json" || rel === "scripts/i18n/keys.json") return add("i18n", rel, line);
      if (TOOLING.test(rel) || COMMENT.test(s)) return add("note", rel, line);
      const code = s.replace(/(^|\s)\/\/ .*$/, "").replace(/\{?\/\*.*?\*\/\}?/g, "");
      if (!NAME.test(code)) return add("note", rel, line);
      // one line can need two different treatments, so it may be listed twice
      const noLinks = code.replace(LINK, "");
      if (noLinks !== code) add("link", rel, line);
      const rest = noLinks.replace(TECH, "");
      if (rest !== noLinks) add("tech", rel, line);
      if (SHOWN.test(rest)) add("text", rel, line);
    });
  }
})(".");

const count = (o) => Object.values(o).reduce((n, v) => n + (Array.isArray(v) ? v.length : v), 0);
const rows = Object.entries(GROUPS).map(([k, t]) => `| ${t} | ${Object.keys(hits[k]).length} | ${count(hits[k])} |`);
rows.push(`| 6. أرشيف: ما بينلمس | ${Object.keys(archive).length} | ${count(archive)} |`);
const date = new Date().toLocaleDateString("en-CA");
let md = `# أماكن الاسم القديم "ميموريا / Memoria"\n\nتاريخ التوليد: ${date} · للتحديث: \`node scripts/brand-locations.mjs\`\n\nالخطة: [RENAME_PLAN_HALESSE.md](RENAME_PLAN_HALESSE.md)\n\n`;
md += `| القسم | ملفات | أسطر |\n|---|---|---|\n${rows.join("\n")}\n\n> السطر اللي فيه نوعين (مثلاً نص ورابط) بينعد بالقسمين.\n\n`;
for (const [k, t] of Object.entries(GROUPS)) {
  md += `# ${t}\n\n`;
  for (const f of Object.keys(hits[k]).sort()) md += `## ${f}\n\n\`\`\`\n${hits[k][f].join("\n")}\n\`\`\`\n\n`;
}
md += `# 6. أرشيف: ما بينلمس\n\nمستندات قديمة، فيديوهات، وملفات قاعدة بيانات تنفّذت.\n\n${Object.keys(archive).sort().map((f) => `- ${f} (${archive[f]})`).join("\n")}\n`;
fs.writeFileSync("docs/brand-name-locations.md", md);
console.log(rows.join("\n"));
