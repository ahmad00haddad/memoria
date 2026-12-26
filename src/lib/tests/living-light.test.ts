import { describe, expect, it } from "vitest";
import { lightNow } from "../living-light";

describe("lightNow", () => {
  it("follows the hour in Amman, not the visitor's", () => {
    const at = (utcHour: number) => lightNow(new Date(Date.UTC(2026, 11, 26, utcHour)));
    expect([at(2), at(6), at(13), at(16), at(23)]).toEqual(["dawn", "day", "dusk", "night", "night"]);
  });
});
