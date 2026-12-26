import { DoorRow } from "@/components/site/DoorScene";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { DoorHead } from "@/components/site/DoorScene";
import { BLOG_POSTS } from "@/content/blog";
import { SITE_URL } from "@/content/site-url";
import { t, tx } from "@/i18n";

const URL = `${SITE_URL}/blog`;
const TITLE = "مدوّنة هالِس — نصائح لتصوير الأعراس والمناسبات";
const DESC = "مقالات عملية تساعدك على اختيار مصوّرة الأعراس وتجهيز يوم المناسبة وفهم تكلفة التصوير في الأردن.";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { property: "og:locale", content: "ar_JO" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Halesse", item: SITE_URL },
            { "@type": "ListItem", position: 2, name: t("المدوّنة"), item: URL },
          ],
        }),
      },
    ],
  }),
  component: BlogIndex,
});

function BlogIndex() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container-editorial max-w-3xl py-8 sm:py-16">
        <DoorHead title={t("المدوّنة")}>{tx(DESC)}</DoorHead>
        <ul>
          {BLOG_POSTS.map((p, i) => (
            <li key={p.slug} className="border-b border-border">
              <Link to="/blog/$slug" params={{ slug: p.slug }} className="group block">
                <DoorRow n={i + 1} title={<h2>{tx(p.title)}</h2>}>{tx(p.excerpt)}</DoorRow>
              </Link>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </div>
  );
}
