// قالب واتساب يُحفظ برموز {{…}} لا بأسماء الحقول المترجمة، وإلا وصلت العروس «[اسم العميلة]» حرفياً.
import { test, expect, open } from "./fixtures";
import { db, readSeed } from "./db";

test("WhatsApp fields are saved as codes in English and for a male photographer", async ({ page }) => {
  const s = readSeed();
  const setGender = async (gender: string) => {
    expect((await db.from("profiles").update({ gender }).eq("id", s.lookId)).error).toBeNull();
    expect((await db.auth.admin.updateUserById(s.lookId, { user_metadata: { gender } })).error).toBeNull();
  };
  await db.from("whatsapp_templates").delete().eq("photographer_id", s.lookId);
  expect((await db.from("whatsapp_templates").insert({ photographer_id: s.lookId, name: "t", category: "welcome", body: "x {{client_name}}" })).error).toBeNull();
  const body = async () => (await db.from("whatsapp_templates").select("body").eq("photographer_id", s.lookId)).data[0].body as string;
  await setGender("male");
  try {
    await open(page, "/login");
    await page.getByRole("button", { name: "أو بالبريد الإلكتروني" }).click();
    await page.locator('input[name="email"]').fill(s.lookEmail);
    await page.locator('input[name="password"]').fill(s.lookPassword);
    await page.getByRole("button", { name: "دخول", exact: true }).click();
    await page.waitForURL(/\/dashboard/);
    for (const [lang, label, field, saveName, code] of [["en", "[Client Name]", "+ Booking tracking link", "Save", "{{tracking_url}}"], ["ar", "[اسم العميلة]", "+ قيمة العربون", "حفظ", "{{deposit_amount}}"]]) {
      await page.goto(`/dashboard/whatsapp-templates?lang=${lang}`);
      const area = page.locator("textarea").first();
      await expect(area).toHaveValue(new RegExp(label.replace(/[[\]]/g, "\\$&")));
      await page.getByRole("button", { name: field }).first().click();
      await area.press("End");
      await area.pressSequentially(" ok");
      await page.getByRole("button", { name: saveName, exact: true }).click();
      await expect.poll(body).toContain(code);
      expect(await body()).toContain("{{client_name}}");
      expect(await body()).not.toContain("[");
    }
  } finally {
    await setGender("female");
    await db.from("whatsapp_templates").delete().eq("photographer_id", s.lookId);
  }
});
