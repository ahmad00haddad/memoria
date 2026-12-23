// حارس التباين يمسك الخطأ المزروع، وما يشتكي من نص سليم أو نص ضعيف قديم.
import { test, expect } from "@playwright/test";
import { weakText, worse } from "./contrast";

test("contrast guard catches a planted bad pair", async ({ page }) => {
  await page.setContent(`<body style="background:#FAF7F2;font-size:16px">
    <p style="color:#2E2622">نص سليم</p>
    <p style="color:#735643">نص ثانوي</p>
    <p style="color:#C9AC92">شمبانيا على عاجي</p>
    <div style="background:#2E2622"><p style="color:#C9AC92">شمبانيا على داكن</p></div>
    <p style="color:#2E2622;opacity:.3">باهت</p>
    <h1 style="color:#8A6A54;font-size:30px">عنوان</h1></body>`);
  const now = await weakText(page);
  expect(Object.keys(now).sort()).toEqual(["باهت", "شمبانيا على عاجي"].sort());
  expect(now["شمبانيا على عاجي"]).toBeCloseTo(2.01, 1);
  expect(worse(now, now)).toEqual([]);
  expect(worse({ "باهت": 1 }, now)).toHaveLength(1);
  expect(worse({ ...now, "باهت": 4 }, now)).toHaveLength(1);
});
