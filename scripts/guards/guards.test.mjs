// نزرع أخطاء مقصودة ونتأكد أن الحرّاس يمسكونها. node --test scripts/guards/
import test from "node:test";
import assert from "node:assert/strict";
import { compare } from "./logic.mjs";
import { check } from "./i18n.mjs";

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
