// نزرع أخطاء مقصودة ونتأكد أن الحرّاس يمسكونها. node --test scripts/guards/
import test from "node:test";
import assert from "node:assert/strict";
import { compare } from "./logic.mjs";
import { check } from "./i18n.mjs";
import { AR_NAME, KEEP_KEYS, renameDict, renameFile, renameText } from "../rename-brand.mjs";

const base = `export function A({ on, go }: any) {
  const [x, setX] = useState(0);
  return <button id="a" onClick={go} disabled={!on} aria-label="حفظ" className={\`bg-gold p-2 \${on ? "text-ivory hidden" : "text-charcoal"}\`} style={{ color: "red" }}>{t("احفظي")}</button>;
}`;
const diff = (from, to) => { assert.ok(base.includes(from), from); return compare(base, base.replace(from, to), "a.tsx").diffs.length; };

test("look and text changes pass", () => {
  assert.equal(diff("bg-gold p-2", "bg-clay p-4 rounded-full"), 0);
  assert.equal(diff('color: "red"', 'color: "blue", padding: 4'), 0);
  assert.equal(diff('t("احفظي")', 't("احفظي الآن")'), 0);
  assert.equal(diff('aria-label="حفظ"', 'aria-label="تخزين"'), 0);
  assert.deepEqual(compare(base, base.replace("احفظي", "خزّني"), "a.tsx").added, ["خزّني"]);
});
for (const [name, from, to] of [
  ["handler", "onClick={go}", "onClick={() => {}}"],
  ["disabled", "disabled={!on}", "disabled={on}"],
  ["disabled removed", " disabled={!on}", ""],
  ["id", 'id="a"', 'id="b"'],
  ["hook", "useState(0)", "useState(1)"],
  ["class condition", '${on ? "text', '${!on ? "text'],
  ["hidden class removed", "text-ivory hidden", "text-ivory"],
  ["pointer events", "bg-gold p-2", "bg-gold p-2 pointer-events-none"],
  ["print class", "bg-gold p-2", "bg-gold p-2 print:hidden"],
  ["style hides", 'color: "red"', 'color: "red", display: "none"'],
  ["translation call removed", '{t("احفظي")}', "{x}"],
  ["element added", "</button>", "<i /></button>"],
]) test(`catches: ${name}`, () => assert.ok(diff(from, to) > 0));

const files = (s) => new Map([["src/a.tsx", s]]);
const code = `t("احجزي {0}"); t("مرحبا")`;
const dict = { "احجزي {0}": "Book {0}", "مرحبا": "Hi", "وقت التشغيل": "Runtime" };
const errs = (c, d) => check({ files: files(code), dict }, { files: files(c), dict: d }).errors.length;
test("translation guard", () => {
  assert.equal(errs(code, dict), 0);
  assert.equal(errs(code.replace("مرحبا", "أهلاً"), { ...dict, "أهلاً": "Hello" }), 0);
  assert.equal(errs(code.replace("مرحبا", "أهلاً"), dict), 1); // نص جديد بلا ترجمة
  assert.equal(errs(code, { "احجزي {0}": "Book {0}", "وقت التشغيل": "Runtime" }), 1); // ترجمة ضاعت
  assert.equal(errs(code, { ...dict, "احجزي {0}": "Book" }), 1); // خانة ناقصة
  assert.equal(errs(code, { "احجزي {0}": "Book {0}", "مرحبا": "Hi" }), 1); // مفتاح وقت التشغيل
});

test("rename: names change, identifiers and links do not", () => {
  assert.equal(renameText("ميموريا · Memoria · MEMORIA · لميموريا وMemoria"), `${AR_NAME} · Halesse · HALESSE · ل${AR_NAME} وHalesse`);
  assert.ok(AR_NAME.includes("\u0650") && !AR_NAME.includes("ي"));
  assert.equal(renameText('"a\\nMemoria"'), '"a\\nHalesse"'); // بعد \\n بالكود
  for (const s of ["MemoriaJoBot", "@Memoria", "docs/MEMORIA_PHASE_2.md", "memoria_lang", "memoria-production.x.workers.dev", "تسليم فلاش ميموري"]) assert.equal(renameText(s), s);
  assert.equal(renameText(renameText("Memoria ميموريا")), renameText("Memoria ميموريا"));
});
test("rename: stored notification key stays, clashing entries stop", () => {
  const [k] = KEEP_KEYS;
  assert.deepEqual(renameDict({ [k]: "through Memoria" }), { [k]: "through Halesse", [renameText(k)]: "through Halesse" });
  assert.throws(() => renameDict({ "عبر Memoria": "a", "عبر Halesse": "b" }));
  assert.throws(() => renameFile("src/i18n/en.json", '{"a": "1", "a": "2"}'));
});
test("guards stay as strict after the rename", () => {
  const old = `<b id="x">{t("عبر Memoria")}</b>; const n = "Memoria"; if (a) go();`, now = renameText(old), d = { "عبر Memoria": "via Memoria" };
  const texts = (c, dict) => check({ files: files(renameText(old)), dict: renameDict(d) }, { files: files(c), dict }).errors.length;
  assert.equal(compare(renameText(old), now, "a.tsx").diffs.length, 0);
  assert.ok(compare(old, now, "a.tsx").diffs.length > 0); // بدون العلم بيضل يشتكي
  assert.ok(compare(renameText(old), now.replace("if (a)", "if (!a)"), "a.tsx").diffs.length > 0);
  assert.ok(compare(renameText(old), now.replace('id="x"', 'id="y"'), "a.tsx").diffs.length > 0);
  assert.equal(texts(now, renameDict(d)), 0);
  assert.equal(texts(now, d), 1); // المفتاح ما تبدّل
  assert.equal(texts(now.replace("عبر Halesse", "عن Halesse"), renameDict(d)), 1); // نص تغيّر أكثر من الاسم
});
