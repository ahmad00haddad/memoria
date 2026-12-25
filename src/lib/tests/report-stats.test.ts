import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { computeReportStats } from "../report-stats";

const row = (event_date: string, total_price: number, status = "confirmed") =>
  ({ event_date, total_price, status, service: "photography", deposit_amount: 0, created_at: "2026-01-01T00:00:00Z" }) as any;

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date("2026-06-15T12:00:00")); });
afterEach(() => { vi.useRealTimers(); });

test("this month leaves out later months, and is compared with last month", () => {
  const s = computeReportStats([row("2026-05-10", 100), row("2026-06-20", 200), row("2026-07-03", 900)], "365");
  expect(s.thisMonthRevenue).toBe(200);
  expect(s.revenueGrowth).toBe(100);
  expect(s.upcomingRevenue).toBe(1100);
});

test("the 12 month chart does not shrink with a short range", () => {
  const s = computeReportStats([row("2026-01-10", 300, "completed"), row("2026-06-01", 200)], "30");
  expect(s.monthly).toHaveLength(12);
  expect(s.monthly.reduce((a, m) => a + m.revenue, 0)).toBe(500);
  expect(s.totalRevenue).toBe(200);
});
