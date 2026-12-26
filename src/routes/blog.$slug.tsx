import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { DoorHead, DoorRow, OpenDoor } from "@/components/site/DoorScene";
import { BLOG_POSTS } from "@/content/blog";
import { SITE_URL } from "@/content/site-url";
import { locale } from "@/i18n";
import { t as tr, tx } from "@/i18n";

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    const { getPost } = await import("@/content/blog");
    const post = getPost(params.slug);
    if (!post) throw notFound();
    return post;
  },
  head: ({ loaderData }) => {
    const p = loaderData;
    if (!p) return {};
    const url = `${SITE_URL}/blog/${p.slug}`;
    return {
      meta: [
        { title: `${p.title} | Halesse` },
        { name: "description", content: p.description },
        { property: "og:title", content: p.title },
        { property: "og:description", content: p.description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { property: "og:locale", content: "ar_JO" },
        { property: "article:published_time", content: p.datePublished },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: p.title,
            description: p.description,
            inLanguage: "ar",
            datePublished: p.datePublished,
            dateModified: p.datePublished,
            mainEntityOfPage: url,
            author: { "@type": "Organization", name: "Halesse" },
            publisher: { "@type": "Organization", name: "Halesse", url: SITE_URL },
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Halesse", item: SITE_URL },
              { "@type": "ListItem", position: 2, name: tr("المدوّنة"), item: `${SITE_URL}/blog` },
              { "@type": "ListItem", position: 3, name: p.title, item: url },
            ],
          }),
        },
      ],
    };
  },
  component: BlogPostPage,
});

function BlogPostPage() {
  const post = Route.useLoaderData();
  const related = BLOG_POSTS.filter((x) => x.slug !== post.slug).slice(0, 3);
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <article className="container-editorial max-w-3xl py-8 sm:py-20">
          <nav className="text-xs text-muted-foreground mb-4">
            <a href="/blog" className="hover:text-gold">{tr("المدوّنة")}</a>
          </nav>
          <DoorHead title={tx(post.title)}>
            <time dateTime={post.datePublished} className="text-xs text-muted-foreground">
              {new Date(post.datePublished).toLocaleDateString(locale("ar-JO"), { year: "numeric", month: "long", day: "numeric" })}
            </time>
          </DoorHead>
          {post.sections.map((s) => (
            <section key={s.h}>
              <h2 className="font-serif text-xl sm:text-2xl mt-7 sm:mt-10 mb-2 sm:mb-3">{tx(s.h)}</h2>
              {s.p.map((t, i) => (
                <p key={i} className="leading-relaxed sm:leading-loose mb-3 sm:mb-4">{tx(t)}</p>
              ))}
              {s.list && (
                <ul className="list-disc ps-6 space-y-1 mb-4 leading-relaxed sm:leading-loose">
                  {s.list.map((li) => (
                    <li key={li}>{tx(li)}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <h2 className="font-serif text-xl mt-8 sm:mt-12 mb-3 sm:mb-4">{tr("مقالات ذات صلة")}</h2>
          <ul>
            {related.map((r, i) => (
              <li key={r.slug} className="border-b border-border">
                <Link to="/blog/$slug" params={{ slug: r.slug }} className="group block"><DoorRow n={i + 1} title={tx(r.title)} /></Link>
              </li>
            ))}
          </ul>
        </article>
        <OpenDoor title={tr("جاهزة للبحث عن مصوّرتك؟")}>
          <Link to="/search" className="inline-flex items-center rounded-full bg-gold px-7 py-3.5 text-charcoal transition hover:opacity-90 active:scale-[0.98]">{tr("تصفّحي المصوّرات")}</Link>
        </OpenDoor>
      </main>
      <Footer afterDoor />
    </div>
  );
}
