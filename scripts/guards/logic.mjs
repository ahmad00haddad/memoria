// حارس المنطق: يقارن كل ملف ts/tsx متغيّر مع نسخة مرجعية (الافتراضي origin/main).
// المسموح: قيم className/style والنصوص المعروضة. أي فرق ثاني يُطبع ويفشل الفحص.
// الاستعمال: node scripts/guards/logic.mjs [ref] [--allow=ملف,ملف] [--rename]
// --rename: المرجع قبل تغيير الاسم. منبدّل الاسم بالمرجع نفسه (rename-brand.mjs) وبعدها منقارن بنفس القواعد، بدون أي استثناء.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import ts from "typescript";

// كلاسات تغيّر السلوك لا الشكل: ظهور، نقر، طباعة، تثبيت، قارئ الشاشة
const BEHAVIOUR = /(?:^|:)(?:hidden|block|inline|inline-block|inline-flex|flex|grid|contents|invisible|visible|collapse|sr-only|not-sr-only|no-print|fixed|absolute|sticky|relative|static|select-none|select-all|touch-.+|pointer-events-.+|overflow-.+|z-.+|opacity-0|-?order-.+)$|^(?:print|disabled|aria-.+|data-.+|group-.+|peer-.+):|^(?:group|peer)(?:\/.+)?$/;
const AR = /[\u0600-\u06FF]/;
const TEXT_ATTRS = new Set(["alt", "title", "placeholder", "aria-label"]);

const strings = (node) => {
  const out = [];
  const go = (n) => {
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || n.kind === ts.SyntaxKind.TemplateHead || n.kind === ts.SyntaxKind.TemplateMiddle || n.kind === ts.SyntaxKind.TemplateTail) out.push(n.text);
    ts.forEachChild(n, go);
  };
  go(node);
  return out;
};

/** يحوّل الملف لقائمة «بصمات» بالترتيب. الشكل والنصوص تتحوّل لعلامة ثابتة. */
export function fingerprint(code, name = "x.tsx") {
  const sf = ts.createSourceFile(name, code, ts.ScriptTarget.Latest, true, name.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out = [];
  const texts = [];
  const push = (n, v) => out.push({ v, line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1 });

  // داخل className/style: الشروط تبقى، والنصوص نأخذ منها كلاسات السلوك فقط
  const look = (n) => {
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || n.kind === ts.SyntaxKind.TemplateHead || n.kind === ts.SyntaxKind.TemplateMiddle || n.kind === ts.SyntaxKind.TemplateTail) {
      const b = n.text.split(/\s+/).filter((c) => BEHAVIOUR.test(c)).sort().join(" ");
      push(n, `class:${b}`);
      return;
    }
    if (n.getChildCount(sf) === 0) { push(n, `${ts.SyntaxKind[n.kind]}:${n.getText(sf)}`); return; }
    n.getChildren(sf).forEach(look);
  };
  // style={{...}}: الأسماء والقيم شكل، إلا التي تخفي أو تعطّل
  const style = (n) => {
    if (ts.isPropertyAssignment(n)) {
      const k = n.name.getText(sf).replace(/["']/g, "");
      if (["display", "visibility", "pointerEvents", "position", "overflow", "zIndex", "opacity"].includes(k)) push(n, `style:${k}=${n.initializer.getText(sf)}`);
      return;
    }
    ts.forEachChild(n, style);
  };

  const walk = (n) => {
    if (n.kind === ts.SyntaxKind.JSDoc) return;
    if (ts.isJsxAttribute(n)) {
      const k = n.name.getText(sf);
      if (k === "className" || k.endsWith("ClassName") || k === "class") { push(n, `@${k}`); if (n.initializer) look(n.initializer); return; }
      if (k === "style") { push(n, "@style"); if (n.initializer) style(n.initializer); return; }
      if (TEXT_ATTRS.has(k) && n.initializer && ts.isStringLiteral(n.initializer)) { push(n, `@${k}=text`); texts.push(n.initializer.text); return; }
    }
    if (ts.isJsxText(n)) {
      const v = n.text.replace(/\s+/g, " ").trim();
      if (v) { push(n, "text"); texts.push(v); }
      return;
    }
    // المفتاح العربي داخل t("…") نص معروض؛ يراقبه حارس الترجمة
    if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && AR.test(n.text)) { push(n, "text"); texts.push(n.text); return; }
    const kids = n.getChildren(sf).filter((c) => c.kind !== ts.SyntaxKind.JSDoc);
    if (kids.length === 0) {
      if (n.kind !== ts.SyntaxKind.EndOfFileToken && n.getText(sf) !== "") push(n, ts.isStringLiteral(n) ? `str:${n.text}` : n.getText(sf));
      return;
    }
    kids.forEach(walk);
  };
  walk(sf);
  return { out, texts };
}

/** يرجع أول الفروقات بالمنطق، والنصوص المتغيّرة للمراجعة. */
export function compare(before, after, name) {
  const a = fingerprint(before, name), b = fingerprint(after, name);
  const diffs = [];
  let i = 0, j = 0;
  while ((i < a.out.length || j < b.out.length) && diffs.length < 20) {
    if (a.out[i]?.v === b.out[j]?.v) { i++; j++; continue; }
    // أقرب نقطة يرجع عندها التطابق (3 بصمات متتالية)
    let best = null;
    for (let d = 1; d < 400 && !best; d++) for (let x = 0; x <= d; x++) {
      const y = d - x;
      if ([0, 1, 2].every((k) => a.out[i + x + k]?.v === b.out[j + y + k]?.v)) { best = [x, y]; break; }
    }
    const [x, y] = best ?? [a.out.length - i, b.out.length - j];
    diffs.push({
      line: (b.out[j] ?? b.out.at(-1))?.line ?? 0,
      before: a.out.slice(i, i + x).map((k) => k.v).join(" ").slice(0, 160),
      after: b.out.slice(j, j + y).map((k) => k.v).join(" ").slice(0, 160),
    });
    i += x; j += y;
  }
  const count = (l) => l.reduce((m, t) => m.set(t, (m.get(t) ?? 0) + 1), new Map());
  const ca = count(a.texts), cb = count(b.texts);
  const gone = [...ca].filter(([t, n]) => (cb.get(t) ?? 0) < n).map(([t]) => t);
  const added = [...cb].filter(([t, n]) => (ca.get(t) ?? 0) < n).map(([t]) => t);
  return { diffs, gone, added };
}
export { strings };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const ref = args.find((a) => !a.startsWith("--")) ?? "origin/main";
  const allow = (args.find((a) => a.startsWith("--allow=")) ?? "").slice(8).split(",").filter(Boolean);
  const { renameText } = args.includes("--rename") ? await import("../rename-brand.mjs") : { renameText: (s) => s };
  const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 64e6 });
  const base = git("merge-base", ref, "HEAD").trim();
  const files = git("diff", "--name-status", "--no-renames", base, "--", "src").trim().split("\n").filter(Boolean).map((l) => l.split("\t"));
  const untracked = git("ls-files", "--others", "--exclude-standard", "--", "src").trim().split("\n").filter(Boolean).map((f) => ["A", f]);
  let bad = 0, checked = 0;
  for (const [st, f] of [...files, ...untracked]) {
    if (!/\.tsx?$/.test(f) || /\.test\.ts$|routeTree\.gen\.ts$/.test(f)) continue;
    checked++;
    const skip = allow.includes(f);
    if (st !== "M" || !existsSync(f)) { console.log(`${skip ? "○" : "✖"} ${f}: file ${st === "A" ? "added" : "deleted"} — manual review`); if (!skip) bad++; continue; }
    const r = compare(renameText(git("show", `${base}:${f}`)), readFileSync(f, "utf8").replace(/\r\n/g, "\n"), f); // git بيخزّن الأسطر بـLF، فنهاية السطر على ويندوز مش فرق
    if (r.diffs.length) {
      console.log(`${skip ? "○ (allowed)" : "✖"} ${f}`);
      for (const d of r.diffs) console.log(`   line ${d.line}\n     - ${d.before || "(nothing)"}\n     + ${d.after || "(nothing)"}`);
      if (!skip) bad++;
    }
    for (const t of r.gone) console.log(`   text - ${t.slice(0, 120)}`);
    for (const t of r.added) console.log(`   text + ${t.slice(0, 120)}`);
  }
  console.log(`\nlogic guard: ${checked} changed file(s), ${bad} with logic differences (base ${base.slice(0, 7)})`);
  process.exit(bad ? 1 : 0);
}
