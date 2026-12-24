import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const DIR = "supabase/migrations";
const files = readdirSync(DIR).filter((f) => f.endsWith(".sql")).sort();
const read = (f: string) => readFileSync(`${DIR}/${f}`, "utf8").replace(/\r\n/g, "\n");
const seedFn = (sql: string) => sql.match(/CREATE OR REPLACE FUNCTION (?:public\.)?seed_default_whatsapp_templates[\s\S]*?AS \$\$([\s\S]*?)\$\$;/)?.[1];
const versions = files.map((f) => seedFn(read(f))).filter((b): b is string => !!b);

describe("default WhatsApp templates", () => {
  it("the latest seed function uses the current site name", () => {
    expect(versions.at(-1)).not.toContain("EliteCapture");
    expect(versions.at(-1)).toContain("تحديث من ميموريا بخصوص حجزك");
  });
  it("only the name and the restored owner check differ", () => {
    const guard = /  --[^\n]*\n  IF _photographer_id IS DISTINCT FROM auth\.uid\(\) AND NOT public\.has_role\(auth\.uid\(\), 'admin'\) THEN\n    RAISE EXCEPTION 'forbidden';\n  END IF;\n\n?/;
    expect(versions.at(-1)).toMatch(guard); // لا قوالب في حساب شخص آخر
    expect(versions.at(-1)!.replace(guard, "")).toBe(versions.at(-2)!.replace("EliteCapture", "ميموريا"));
  });
  it("saved templates are corrected only on an exact match", () => {
    const sql = read(files.find((f) => f.includes("whatsapp_general_template_name"))!);
    const old = versions.at(-2)!.match(/'([^']*EliteCapture[^']*)'/)![1];
    const update = sql.slice(sql.indexOf("UPDATE public.whatsapp_templates"));
    expect(update).toBe(`UPDATE public.whatsapp_templates\nSET body = '${old.replace("EliteCapture", "ميموريا")}'\nWHERE body = '${old}';\n\nCOMMIT;\n`);
  });
});
