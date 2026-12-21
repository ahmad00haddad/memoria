import { createFileRoute } from "@tanstack/react-router";

// ============================================================================
// sitemap.xml — ديناميكي يشمل جميع المصوّرين المنشورين
// يُستدعى من محركات البحث (Google, Bing) لاكتشاف الصفحات
// ============================================================================

const BASE_URL = process.env.PUBLIC_APP_URL || "https://memoria-production.ahmad000haddad.workers.dev";

// أولويات الصفحات الثابتة
const STATIC_PAGES = [
  { path: "/",                 priority: "1.0", changefreq: "weekly"  },
  { path: "/search",           priority: "0.9", changefreq: "daily"   },
  { path: "/for-clients",      priority: "0.8", changefreq: "monthly" },
  { path: "/for-photographers",priority: "0.8", changefreq: "monthly" },
  { path: "/pricing",          priority: "0.7", changefreq: "monthly" },
  { path: "/guide",            priority: "0.7", changefreq: "monthly" },
  { path: "/app",              priority: "0.6", changefreq: "monthly" },
  { path: "/about",            priority: "0.6", changefreq: "monthly" },
  { path: "/contact",          priority: "0.6", changefreq: "monthly" },
  { path: "/faq",              priority: "0.6", changefreq: "monthly" },
  { path: "/refund-policy",    priority: "0.5", changefreq: "yearly"  },
  { path: "/privacy",          priority: "0.4", changefreq: "yearly"  },
  { path: "/terms",            priority: "0.4", changefreq: "yearly"  },
];

import { CITIES, OCCASIONS } from "@/content/seo";
import { BLOG_POSTS } from "@/content/blog";
import { cityIsReady } from "@/lib/search.functions";

const CONTENT_PAGES = [
  { path: "/blog", priority: "0.6", changefreq: "weekly" },
  ...OCCASIONS.map((o) => ({ path: `/occasion/${o.slug}`, priority: "0.7", changefreq: "monthly" })),
  ...BLOG_POSTS.map((b) => ({ path: `/blog/${b.slug}`, priority: "0.6", changefreq: "monthly" })),
];

function escapeXml(s: string) {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]!)
  );
}

function urlEntry(loc: string, lastmod?: string, changefreq?: string, priority?: string) {
  return `  <url>
    <loc>${escapeXml(loc)}</loc>${lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : ""}${changefreq ? `\n    <changefreq>${changefreq}</changefreq>` : ""}${priority ? `\n    <priority>${priority}</priority>` : ""}
  </url>`;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // جلب جميع المصوّرين المنشورين مع وقت آخر تحديث
        const { data: photographers } = await (supabaseAdmin as any)
          .rpc("get_sitemap_photographers")
          .then((r: any) => r, () => ({ data: [] as any[] }));

        const today = new Date().toISOString().slice(0, 10);

        // مدن فيها عدد كافٍ من المصوّرات فقط
        const ready = await Promise.all(CITIES.map((c) => cityIsReady({ data: { city: c.name } }).catch(() => true)));
        const cityPages = CITIES.filter((_, i) => ready[i]).map((c) => ({ path: `/wedding-photographer/${c.slug}`, priority: "0.7", changefreq: "monthly" }));

        const staticEntries = [...STATIC_PAGES, ...CONTENT_PAGES, ...cityPages].map((p) =>
          urlEntry(`${BASE_URL}${p.path}`, today, p.changefreq, p.priority)
        );

        const photographerEntries = ((photographers ?? []) as any[]).filter((ph) => !/-demo$/.test(ph.username)).map((ph) => {
          const lastmod = ph.updated_at
            ? new Date(ph.updated_at).toISOString().slice(0, 10)
            : today;
          return urlEntry(
            `${BASE_URL}/photographers/${ph.username}`,
            lastmod,
            "weekly",
            "0.85"
          );
        });

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${[...staticEntries, ...photographerEntries].join("\n")}
</urlset>`;

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            // Cache for 12 hours in CDN, 1 hour in browser
            "Cache-Control": "public, max-age=3600, s-maxage=43200, stale-while-revalidate=86400",
          },
        });
      },
    },
  },
});
