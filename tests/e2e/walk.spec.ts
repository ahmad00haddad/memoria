import { test, expect, open } from "./fixtures";
import { FIXED } from "./db";

// The door between the search page and a photographer's page is a layer only: it always leaves, and never takes the clicks.
const layers = () => [...document.body.children].filter((e) => (e as HTMLElement).style.zIndex .startsWith("9000") || (e as HTMLElement).style.zIndex === "8999").length;

test("walking through a photographer's door and back leaves nothing behind", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/search?lang=ar&q=" + FIXED);
  const door = page.locator(`[data-door="${FIXED}"]`);
  await expect(door.locator("img").first()).toBeVisible();
  await expect.poll(() => door.locator("img").first().evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  await page.waitForTimeout(1200);
  await door.click({ noWaitAfter: true });
  await expect.poll(() => page.evaluate(layers), { intervals: [30] }).toBeGreaterThan(0);
  await expect(page).toHaveURL(new RegExp(`/photographers/${FIXED}`));
  await expect(page.locator("#top[data-pf-page]")).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => page.evaluate(layers), { timeout: 6000 }).toBe(0);
  await page.goBack();
  await expect(door).toBeVisible();
  await expect.poll(() => page.evaluate(layers), { timeout: 6000 }).toBe(0);
});

test("reduced motion goes straight to the page", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/search?lang=ar&q=" + FIXED);
  const door = page.locator(`[data-door="${FIXED}"]`);
  await expect(door).toBeVisible();
  await page.waitForTimeout(1200);
  await door.click({ noWaitAfter: true });
  await page.waitForTimeout(150);
  expect(await page.evaluate(layers)).toBe(0);
  await expect(page).toHaveURL(new RegExp(`/photographers/${FIXED}`));
});
