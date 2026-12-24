import { describe, expect, it } from "vitest";
import { offerEmailHtml } from "@/lib/offer-email";

describe("offer e-mail", () => {
  const mail = { title: "عنوان", subject: "", body: "<p>نص</p>", label: "افتحي", url: "https://example.com/x" };
  it("writes a real text direction, not code", () => {
    expect(offerEmailHtml(mail, "rtl")).toMatch(/^<div dir="rtl" /);
    expect(offerEmailHtml(mail, "ltr")).toMatch(/^<div dir="ltr" /);
    expect(offerEmailHtml(mail, "rtl")).not.toMatch(/getLang|dirOf|[{}]/);
  });
});
