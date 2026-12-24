import { describe, expect, it } from "vitest";
import { bookingIdFromLink, isIosUA, isPhoneUA, pushLink, waLink } from "@/lib/push-message";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";

describe("phone only", () => {
  it("accepts phones, refuses computers and unknown devices", () => {
    expect([IPHONE, ANDROID].map(isPhoneUA)).toEqual([true, true]);
    expect([WINDOWS, MAC, "", null, undefined].map(isPhoneUA)).toEqual([false, false, false, false, false]);
  });
  it("tells iPhone from Android", () => {
    expect([isIosUA(IPHONE), isIosUA(ANDROID)]).toEqual([true, false]);
  });
});

describe("links", () => {
  const id = "3f2b8c1e-1111-4222-8333-944455556666";
  it("reads the booking id only from a booking page", () => {
    expect(bookingIdFromLink(`/dashboard/bookings/${id}`)).toBe(id);
    expect(bookingIdFromLink(`/dashboard/bookings/${id}?tab=pay`)).toBe(id);
    expect(["/dashboard/bookings", `/track/${id}`, `/dashboard/bookings/${id}/x`, null].map(bookingIdFromLink)).toEqual([null, null, null, null]);
  });
  it("opens the notifications page when the link is missing or external", () => {
    expect(pushLink("/admin/reports")).toBe("/admin/reports");
    expect([null, "", "https://evil.test", "//evil.test", "/\\evil.test"].map(pushLink)).toEqual(Array(5).fill("/notifications"));
  });
  it("builds WhatsApp links from local and international numbers", () => {
    expect(["0791234567", "+962 79 123 4567", "00962791234567"].map(waLink)).toEqual(Array(3).fill("https://wa.me/962791234567"));
    expect([null, "123"].map(waLink)).toEqual([null, null]);
  });
});
