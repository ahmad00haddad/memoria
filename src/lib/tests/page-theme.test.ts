import { describe, expect, it } from "vitest";
import { DEFAULT_PAGE_SETTINGS as d, paletteVars, resolveMode } from "../page-settings";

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
});
