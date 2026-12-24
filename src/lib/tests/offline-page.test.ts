import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";

// Cloudflare يحوّل /offline.html إلى /offline. المتصفح يرفض ردّاً محوَّلاً لفتح صفحة، فيظهر خطأ بدل صفحة «غير متصل».
it("the offline page is served without the redirect mark", async () => {
  const stored = new Response("offline page", { headers: { "content-type": "text/html" } });
  Object.defineProperty(stored, "redirected", { value: true });
  const handlers: Record<string, (event: unknown) => void> = {};
  runInNewContext(readFileSync("public/sw.js", "utf8"), {
    self: { location: { origin: "https://site.test" }, addEventListener: (type: string, fn: (event: unknown) => void) => (handlers[type] = fn) },
    caches: { match: async (key: unknown) => (key === "/offline.html" ? stored : undefined) },
    fetch: async () => { throw new TypeError("offline"); },
    URL, Response, console,
  });
  let answer: Promise<Response> | undefined;
  handlers.fetch({ request: new Request("https://site.test/faq"), respondWith: (r: Promise<Response>) => (answer = r) });
  const response = await answer!;
  expect(response.redirected).toBe(false);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("text/html");
  expect(await response.text()).toBe("offline page");
});
