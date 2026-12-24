import { describe, expect, it } from "vitest";
import { DEFAULT_PAGE_SETTINGS as d, paletteVars, resolveMode, sanitizePageSettings, THEMES } from "../page-settings";

describe("photographer page theme", () => {
  it("untouched default follows the site", () => {
    expect(resolveMode(d, true)).toBe("dark");
    expect(resolveMode(d, false)).toBe("light");
  });
  it("a chosen theme or mode wins over the site", () => {
    expect(resolveMode({ ...d, theme: "petra" }, true)).toBe("light");
    expect(resolveMode({ ...d, theme: "navy" }, false)).toBe("dark");
    expect(resolveMode({ ...d, mode: "light" }, true)).toBe("light");
  });
  it("default cover matches the page tone", () => {
    expect(paletteVars(d, "light")["--charcoal"]).toContain("0.930");
    expect(paletteVars(d, "dark")["--charcoal"]).toContain("0.130");
  });
  it("the Halesse theme is an extra choice, last in the list, never a default", () => {
    expect(Object.keys(THEMES)).toEqual(["ivory", "petra", "rose", "olive", "mineral", "film", "henna", "velvet", "navy", "ink", "halesse"]);
    expect(sanitizePageSettings({}).theme).toBe("ivory");
    const s = sanitizePageSettings({ theme: "halesse" });
    expect(s.theme).toBe("halesse");
    expect(resolveMode(s, true)).toBe("light");
  });
});
