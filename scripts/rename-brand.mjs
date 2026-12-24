// تبديل اسم الموقع: Memoria / ميموريا / MEMORIA  ←  Halesse / هالِس / HALESSE
// بخطوة واحدة: النصوص بالكود + مفاتيح الترجمة العربية + قيمها. آمن للتشغيل من جديد على نسخة أحدث (المرة الثانية ما بتغيّر إشي).
//
//   node scripts/rename-brand.mjs                        يعدّل مجلد العمل
//   node scripts/rename-brand.mjs --check [قبل] [بعد]    يثبت إن الفرق هو الاسم وبس.
//                                                        الافتراضي: HEAD مقابل مجلد العمل. بعد الحفظ: --check HEAD~1 HEAD
//
// ما بيلمس: docs، ملفات قاعدة البيانات، الروابط والإيميلات، wrangler.jsonc، رسومات اللوجو القديم (public/brand)،
// وكل memoria بحروف صغيرة (تخزين المتصفح، أحداث، أعمدة، UID التقويم، اسم الـWorker).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const AR_NAME = "\u0647\u0627\u0644\u0650\u0633"; // الكسرة تحت اللام دايماً، وبدون ياء
const OLD_AR = /ميموريا/g;
const OLD_EN = /Memoria|MEMORIA|MIMORIA/g; // MIMORIA: غلطة قديمة بالترجمة الإنجليزية
const TO_EN = { Memoria: "Halesse", MEMORIA: "HALESSE", MIMORIA: "HALESSE" };

const EN = "src/i18n/en.json";
const KEYS = "scripts/i18n/keys.json";
/** نصوص مخزّنة بقاعدة البيانات بالاسم القديم وبتنعرض مترجمة: مفتاحها القديم بيضل إلى جانب الجديد. */
export const KEEP_KEYS = ["أول عربون عبر ميموريا"];

/** اسم داخل معرّف أو رابط ما بيتبدّل: MemoriaJoBot، MEMORIA_PHASE_2، @Memoria. أما ‎\nMemoria فنص. */
export const renameText = (s) => s.replace(OLD_AR, AR_NAME).replace(OLD_EN, (m, i, str) => {
  const prev = str[i - 1] ?? "", next = str[i + m.length] ?? "";
  const escape = /[nrt]/.test(prev) && str[i - 2] === "\\";
  return (/[A-Za-z0-9_@]/.test(prev) && !escape) || /[A-Za-z0-9_]/.test(next) ? m : TO_EN[m];
});

const toLF = (s) => s.replace(/\r\n/g, "\n");
/** en.json وkeys.json: المفتاح والقيمة. مفتاحين صاروا واحد بقيمتين مختلفتين = توقف. */
export function renameDict(dict, file = "") {
  const out = {};
  const put = (k, v) => {
    if (k in out && JSON.stringify(out[k]) !== JSON.stringify(v)) throw new Error(`${file}: two entries become one with different values: ${k.slice(0, 90)}`);
    out[k] = v;
  };
  for (const [k, v] of Object.entries(dict)) {
    const nv = typeof v === "string" ? renameText(v) : v;
    if (KEEP_KEYS.includes(k)) { put(k, nv); if (renameText(k) in dict) continue; }
    put(renameText(k), nv);
  }
  return out;
}

export function renameFile(file, code) {
  if (file !== EN && file !== KEYS) return renameText(code);
  const dict = JSON.parse(code);
  const nl = code.includes("\r\n") ? "\r\n" : "\n";
  const text = (d) => (JSON.stringify(d, null, 1) + "\n").replace(/\n/g, nl);
  if (text(dict) !== code) {
    // دمج فرعين أضافوا نفس المفتاح بيتركه مكرّر: منسمّيه ومنوقف، والاختيار لصاحب الدمج
    const keys = [...code.matchAll(/^ ("(?:[^"\\]|\\.)*"):/gm)].map((m) => m[1]);
    const twice = keys.filter((k, i) => keys.indexOf(k) !== i);
    throw new Error(`${file}: ${twice.length ? `duplicate keys, keep one of each: ${twice.join(", ")}` : "unexpected layout; rewrite it with JSON.stringify(dict, null, 1)"}`);
  }
  return text(renameDict(dict, file));
}

// whatsapp-default-templates بيقارن نص هجرة فيها الاسم القديم، والسكربت ما بيلمس الهجرات. إذا تغيّرت الهجرة بيتغيّر الفحص معها
const SKIP = /^public\/brand\/|^tests\/e2e\/contrast\.ts$|^src\/lib\/tests\/whatsapp-default-templates\.test\.ts$|routeTree\.gen\.ts$|\.(png|jpe?g|webp|gif|ico|mp4|woff2?|ttf|pdf)$/i;
const inScope = (f) => !SKIP.test(f) && (/^(src|public)\//.test(f) || /^tests\/.*\.(ts|mjs)$/.test(f) || [KEYS, "scripts/i18n/translate.mjs", "scripts/i18n/check.mjs"].includes(f));

// ─────────────────────────────── الفحص ───────────────────────────────
const holes = (s) => (s.match(/\{\d+\}/g) ?? []).sort().join();
/** ما بتتغيّر أبداً: أسماء تقنية وروابط، ونصوص الكود بيعتمد عليها (ملحق الخطة). */
const FROZEN = /[\w.:@/-]*memoria[\w.:@/-]*|MemoriaJoBot|\{\{\w+\}\}|\[(?:اسم العميل|التاريخ|الموقع|البداية|النهاية|المجموع|العربون|رسوم الساعة الإضافية|مستوى الخصوصية|سياسة العربون)\]|"حذف"|مرحباً \{0\}|حُجز قبل تأكيد|محاولات كثيرة/g;
const LEFT = /[A-Za-z0-9_@]*(?:Memoria|MEMORIA|MIMORIA)[A-Za-z0-9_]*|ميموريا/g;
const BAD_AR = /ه[\u064B-\u0652]*ا[\u064B-\u0652]*ل(?!\u0650\u0633)[\u064B-\u0652]*[يى]?[\u064B-\u0652]*س(?![\u0621-\u064A])/g; // هالس بلا كسرة، هاليس

export async function verify(before, after) {
  const errors = [];
  const fail = (m) => errors.push(m);
  const gender = await import("../src/lib/gender-text.ts");
  const { literals, norm } = await import("./guards/i18n.mjs"); // هون مش فوق: الحارس بيستورد هالملف كمان
  let files = 0, brandTexts = 0, resolved = 0, frozen = 0;

  // 1) كل ملف = نسخته القديمة بعد تبديل الاسم، ولا حرف زيادة. وخارج النطاق ما تغيّر إشي.
  for (const f of new Set([...before.keys(), ...after.keys()])) {
    const a = before.get(f), b = after.get(f);
    if (a === undefined || b === undefined) { fail(`${f}: file ${a === undefined ? "added" : "deleted"}`); continue; }
    if (!inScope(f)) { if (a !== b) fail(`${f}: changed, but it is outside the rename`); continue; }
    if (a !== b) files++;
    if (toLF(renameFile(f, a)) !== toLF(b)) fail(`${f}: differs from its old version by more than the name`);
    if (toLF(renameFile(f, b)) !== toLF(b)) fail(`${f}: a second run would change it again`);
    // 2) النصوص المجمّدة: نفسها، بنفس الترتيب
    const fa = a.match(FROZEN) ?? [], fb = b.match(FROZEN) ?? [];
    frozen += fa.length;
    if (fa.join("\n") !== fb.join("\n")) fail(`${f}: a frozen string changed`);
    // 3) الاسم القديم ما ضل، والاسم العربي دايماً بالكسرة
    b.split("\n").forEach((line, i) => {
      for (const m of line.match(LEFT) ?? []) if (m !== "MemoriaJoBot" && !/^MEMORIA_/.test(m) && !(f === EN || f === KEYS ? KEEP_KEYS.some((k) => line.includes(JSON.stringify(k) + ":")) : false)) fail(`${f}:${i + 1}: old name left: ${m}`);
      if (BAD_AR.test(line)) fail(`${f}:${i + 1}: Arabic name without its kasra`);
      BAD_AR.lastIndex = 0;
    });
  }

  // 4) مفاتيح الترجمة: القديمة بعد التبديل = الجديدة بالضبط، ونفس القيم والخانات
  for (const f of [EN, KEYS]) {
    const A = JSON.parse(before.get(f)), B = JSON.parse(after.get(f));
    const want = new Set([...Object.keys(A).map(renameText), ...KEEP_KEYS.filter((k) => k in A)]);
    for (const k of want) if (!(k in B)) fail(`${f}: key missing: ${k.slice(0, 90)}`);
    for (const k of Object.keys(B)) if (!want.has(k)) fail(`${f}: unexpected key: ${k.slice(0, 90)}`);
    for (const [k, v] of Object.entries(A)) {
      const nk = renameText(k);
      if (nk !== k) brandTexts++;
      if (holes(k) !== holes(nk) || (typeof v === "string" && holes(v) !== holes(B[nk] ?? ""))) fail(`${f}: placeholders changed: ${k.slice(0, 90)}`);
      if (typeof v === "string" ? B[nk] !== renameText(v) : JSON.stringify(B[nk]) !== JSON.stringify(v)) fail(`${f}: value changed by more than the name: ${k.slice(0, 90)}`);
    }
  }

  // 5) كل نص بالكود كان إله ترجمة لازم يضل إله نفس الترجمة. 6) وتحويل المذكّر بيعطي نفس النتيجة قبل التبديل وبعده.
  const index = (d) => new Map(Object.entries(d).map(([k, v]) => [norm(k), v]));
  const A = index(JSON.parse(before.get(EN))), B = index(JSON.parse(after.get(EN)));
  const sameGender = (s, where) => {
    for (const fn of ["secondToMale", "thirdToMale", "thirdToMaleEn"]) if (gender[fn](renameText(s)) !== renameText(gender[fn](s))) fail(`${where}: ${fn} reads the new name differently: ${s.slice(0, 90)}`);
  };
  for (const [f, code] of before) {
    if (!/^src\/.*\.tsx?$/.test(f) || !inScope(f) || !after.has(f)) continue;
    const now = literals(after.get(f), f);
    for (const l of literals(code, f)) {
      const nl = renameText(l);
      if (!now.has(nl)) fail(`${f}: text lost: ${l.slice(0, 90)}`);
      if (nl !== l) sameGender(l, f);
      if (!A.has(l)) continue;
      resolved++;
      if (B.get(nl) !== renameText(A.get(l))) fail(`${f}: translation lost or changed: ${l.slice(0, 90)}`);
    }
  }
  for (const [k, v] of A) { sameGender(k, EN); sameGender(v, EN); }
  return { errors, files, brandTexts, resolved, frozen };
}

// ─────────────────────────────── التشغيل ───────────────────────────────
const git = (...a) => execFileSync("git", ["-c", "core.quotepath=off", ...a], { encoding: "utf8", maxBuffer: 512e6 });
const lines = (s) => s.split("\n").filter(Boolean);
const TEXT = /\.(tsx?|mjs|cjs|js|jsx|json|jsonc|html|css|svg|webmanifest|txt|md|sql|toml|xml)$/i;

/** كل الملفات النصية بنسخة git (أو مجلد العمل)، ما عدا الأرشيفات الكبيرة. */
function snapshot(ref) {
  const all = lines(ref ? git("ls-tree", "-r", "--name-only", ref) : git("ls-files", "-co", "--exclude-standard")).filter((f) => TEXT.test(f) && !/^(docs|graphify-out)\//.test(f));
  if (!ref) return new Map(all.filter((f) => existsSync(f)).map((f) => [f, toLF(readFileSync(f, "utf8"))]));
  const buf = execFileSync("git", ["cat-file", "--batch"], { input: all.map((f) => `${ref}:${f}`).join("\n") + "\n", maxBuffer: 512e6 });
  const out = new Map();
  let p = 0;
  for (const f of all) {
    const e = buf.indexOf(10, p), size = Number(buf.toString("utf8", p, e).split(" ").at(-1));
    out.set(f, toLF(buf.toString("utf8", e + 1, e + 1 + size)));
    p = e + 1 + size + 1;
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.includes("--check")) {
    const [from = "HEAD", to] = args.filter((a) => !a.startsWith("--"));
    const r = await verify(snapshot(from), snapshot(to));
    r.errors.slice(0, 60).forEach((e) => console.log(`✖ ${e}`));
    if (r.errors.length > 60) console.log(`… and ${r.errors.length - 60} more`);
    console.log(`rename check (${from} → ${to ?? "working tree"}): ${r.files} files changed, ${r.brandTexts} translation keys renamed, ${r.resolved} translated texts still resolve, ${r.frozen} frozen strings untouched, ${r.errors.length} problem(s)`);
    process.exit(r.errors.length ? 1 : 0);
  }
  const todo = [];
  for (const f of lines(git("ls-files", "-co", "--exclude-standard")).filter((x) => inScope(x) && TEXT.test(x) && existsSync(x))) {
    const code = readFileSync(f, "utf8"), next = renameFile(f, code);
    if (next !== code) todo.push([f, next]);
  }
  for (const [f, next] of todo) writeFileSync(f, next); // بعد ما نجح الكل، حتى ما يضل المجلد نصف مبدّل
  console.log(`renamed ${todo.length} file(s). Now run: node scripts/rename-brand.mjs --check`);
}
