// Halesse Service Worker — PWA caching + offline support
// Version: 5.0 (wedding redesign; never cache cross-origin/API responses)

const CACHE_NAME = "memoria-v11";
const OFFLINE_PAGE = "/offline.html";

// الملفات الأساسية التي تُحفظ دائماً في الـ cache (App Shell)
const APP_SHELL = [
  "/",
  "/offline.html",
  "/search",
  "/app",
  "/for-clients",
  "/for-photographers",
  "/guide",
  "/pricing",
];

// قواعد الـ caching
const CACHE_STRATEGIES = {
  // صور المعرض — Cache First (سريع + offline) مع تحديث في الخلفية
  images: /\.(jpg|jpeg|png|webp|gif|svg|ico)(\?.*)?$/i,
  // ملفات static — Cache First (لا تتغيّر كثيراً)
  static: /\.(css|js|woff|woff2|ttf|otf|eot)(\?.*)?$/i,
  // API calls — Network First (بيانات حديثة مطلوبة)
  api: /\/(api|rest\/v1|auth\/v1)\//,
};

// ===== Install Event — تحميل App Shell =====
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("[SW] Installing app shell...");
      // نستخدم addAll بشكل متساهل — لا نفشل إن لم تُوجد بعض الصفحات
      return Promise.allSettled(APP_SHELL.map((url) => cache.add(url)));
    }).then(() => self.skipWaiting())
  );
});

// ===== Activate Event — حذف الـ caches القديمة =====
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => {
            console.log("[SW] Deleting old cache:", key);
            return caches.delete(key);
          })
      )
    ).then(() => self.clients.claim())
  );
});

// ===== Fetch Event — استراتيجيات الـ caching =====
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // تجاهل الطلبات غير HTTP
  if (!request.url.startsWith("http")) return;

  // تجاهل Chrome extensions وغيرها
  if (url.protocol !== "https:" && url.hostname !== "localhost") return;

  // Only our own origin. Supabase REST/auth responses carry private data and
  // tokens and must never be written to Cache Storage.
  if (url.origin !== self.location.origin) return;

  // 1) API / server functions — always network, never cached
  if (CACHE_STRATEGIES.api.test(request.url) || url.pathname.startsWith("/_serverFn")) return;

  // 2) POST requests — دائماً Network (لا نُخزّن mutations)
  if (request.method !== "GET") return;

  // 3) الصور — Cache First مع تحديث في الخلفية (Stale While Revalidate)
  if (CACHE_STRATEGIES.images.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  // 4) ملفات static (JS, CSS, خطوط) — يتركها الـ SW للمتصفح مباشرة.
  //    أسماؤها فيها hash وCloudflare يخزّنها سنة (immutable)، فالـ cache تبع المتصفح يكفي.
  //    اعتراضها كان يرجّع 503 إذا فشل fetch داخل الـ SW (حصل على Brave) فتعلق الصفحة على "جارٍ التحميل".
  if (CACHE_STRATEGIES.static.test(url.pathname)) return;

  // 5) صفحات HTML — Network First مع offline fallback
  event.respondWith(networkFirstWithOffline(request));
});

// ===== استراتيجية: Network First =====
async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    return cached || new Response(JSON.stringify({ error: "offline" }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }
}

// ===== استراتيجية: Cache First =====
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    // After a deploy a removed chunk can come back as the HTML app shell with
    // 200; caching that under a .js URL would break the page until cleared.
    const type = response.headers.get("content-type") || "";
    if (response.ok && !type.includes("text/html")) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response("", { status: 503 });
  }
}

// ===== استراتيجية: Stale While Revalidate =====
async function staleWhileRevalidate(request) {
  const cached = await caches.match(request);
  const fetchPromise = fetch(request).then((response) => {
    if (response.ok) {
      const cache = caches.open(CACHE_NAME);
      cache.then((c) => c.put(request, response.clone()));
    }
    return response;
  }).catch(() => cached);

  return cached || fetchPromise;
}

// صفحات خاصة (بيانات حجز/حساب/إدارة): لا تُخزَّن أبداً في الجهاز
const PRIVATE_PATH = /^\/(track|dashboard|admin|contracts|offer|ask|review|onboarding|notifications|recover|reset-password|forgot-password)(\/|$)/;

// Cloudflare يحوّل /offline.html إلى /offline، والمتصفح يرفض فتح صفحة محفوظة جاءت من تحويل (ERR_FAILED).
// نسخة جديدة من نفس المحتوى تُزيل علامة التحويل.
function withoutRedirect(response) {
  if (!response.redirected) return response;
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers: response.headers });
}

// ===== استراتيجية: Network First + Offline Page =====
async function networkFirstWithOffline(request) {
  const isPrivate = PRIVATE_PATH.test(new URL(request.url).pathname);
  try {
    const response = await fetch(request);
    if (response.ok && !isPrivate) {
      const cache = await caches.open(CACHE_NAME);
      // نُخزّن صفحات الـ HTML العامة فقط
      if (request.headers.get("accept")?.includes("text/html")) {
        cache.put(request, response.clone());
      }
    }
    return response;
  } catch {
    const cached = isPrivate ? null : await caches.match(request);
    if (cached) return withoutRedirect(cached);
    // Offline page كـ fallback أخير
    const offline = await caches.match(OFFLINE_PAGE);
    return offline ? withoutRedirect(offline) : new Response("أنت غير متصل بالإنترنت", { status: 503 });
  }
}

// ===== Push Notifications (Phase 5 - تُفعَّل عند إعداد VAPID keys) =====
self.addEventListener("push", (event) => {
  if (!event.data) return;
  try {
    const { title, body, icon, badge, url, actions, tag } = event.data.json();
    const acts = Array.isArray(actions) ? actions.slice(0, 2) : [];
    event.waitUntil(
      self.registration.showNotification(title || "Halesse", {
        body: body || "",
        icon: icon || "/app-icon-192.png",
        badge: badge || "/app-icon-192.png",
        dir: "rtl",
        lang: "ar",
        ...(tag ? { tag } : {}),
        data: { url: url || "/", actions: Object.fromEntries(acts.map((a) => [a.action, a.url])) },
        actions: acts.length ? acts.map((a) => ({ action: a.action, title: a.title })) : (url ? [{ action: "open", title: "فتح" }] : []),
      })
    );
  } catch (e) {
    console.error("[SW] Push notification error:", e);
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  // زر داخل الإشعار (فتح الحجز / واتساب) أو الضغط على الإشعار نفسه
  const url = (event.action && event.notification.data?.actions?.[event.action]) || event.notification.data?.url || "/";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url === url && "focus" in client) return client.focus();
      }
      return clients.openWindow(url);
    })
  );
});
