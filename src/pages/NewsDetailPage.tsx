import { useParams, Link } from "react-router-dom";
import NewsCard, { NewsMeta } from "@/components/news/NewsCard";
import { newsTakeaways, isQuoteParagraph, sortNewsByDate, headingOf } from "@/lib/newsFormat";
import { newsItems, newsCategories } from "@/data/news";
import SEO from "@/components/SEO";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ShareButton from "@/components/ShareButton";
import { ArrowLeft, BookOpen, ArrowRight } from "lucide-react";

const NewsDetailPage = () => {
  const { newsId } = useParams();
  const item = newsItems.find((n) => n.id === newsId);

  if (!item) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <SEO title="Yangilik topilmadi | Med1.uz" description="Ushbu yangilik mavjud emas." path={`/news/${newsId ?? ""}`} noindex /><h1 className="text-2xl font-bold text-foreground mb-4">Yangilik topilmadi</h1>
          <Link to="/news" className="text-primary hover:underline">Yangiliklar sahifasiga qaytish</Link>
        </div>
        <Footer />
      </div>
    );
  }

  const category = newsCategories.find((c) => c.id === item.categoryId);
  const takeaways = newsTakeaways(item);
  const related = sortNewsByDate(newsItems).filter((n) => n.categoryId === item.categoryId && n.id !== item.id).slice(0, 3);
  const renderParagraph = (paragraph: string, index: number) => {
    const articlePath = paragraph.match(/^To‘liq maqola:\s*(\/articles\/\S+)$/)?.[1];
    if (articlePath) {
      return (
        <Link key={index} to={articlePath} className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
          To‘liq maqolani o‘qish <ArrowRight className="h-4 w-4" />
        </Link>
      );
    }
    const heading = headingOf(paragraph);
    if (heading) return <h2 key={index} className="pt-4 font-serif text-2xl font-semibold text-foreground">{heading}</h2>;
    return isQuoteParagraph(paragraph) ? <blockquote key={index} className="border-l-4 border-primary bg-primary/5 px-5 py-4 font-serif text-lg leading-relaxed">{paragraph}</blockquote> : <p key={index} className="text-foreground leading-[1.9]">{paragraph}</p>;
  };

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title={`${item.title} | Med1.uz Yangiliklar`}
        description={(item.content?.[0] ?? item.title).slice(0, 155)}
        path={`/news/${item.id}`}
        ogType="article"
        ogImage={item.image}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "NewsArticle",
          headline: item.title,
          image: item.image,
          datePublished: item.date,
          articleSection: category?.title,
          publisher: { "@type": "Organization", name: "Med1.uz", url: "https://med1.uz" },
          mainEntityOfPage: `https://med1.uz/news/${item.id}`,
        }}
      />
      <Header />
      <section className="bg-hero-gradient py-12 md:py-16">
        <div className="container mx-auto px-4">
          <Link to="/news" className="inline-flex items-center gap-2 text-primary-foreground/70 hover:text-primary-foreground mb-4 text-sm">
            <ArrowLeft className="w-4 h-4" /> Yangiliklar
          </Link>
          <div className="flex items-center gap-2 mb-3">
            <span className="bg-white/20 backdrop-blur-sm text-primary-foreground text-xs font-semibold px-3 py-1 rounded-full">
              {category?.icon} {category?.title}
            </span>
            {item.isBreaking && (
              <span className="bg-destructive text-destructive-foreground text-xs font-bold px-3 py-1 rounded-full">
                TEZKOR
              </span>
            )}
          </div>
          <h1 className="font-serif text-3xl md:text-5xl font-semibold leading-tight text-primary-foreground animate-fade-up max-w-3xl">
            {item.title}
          </h1>
          <NewsMeta item={item} className="mt-5 text-primary-foreground/70 max-lg:pl-6" />
        </div>
      </section>

      <main className="container mx-auto px-4 py-10">
        <div className="max-w-3xl mx-auto">
          <div className="rounded-2xl overflow-hidden mb-8 border border-border">
            <img src={item.image} alt={item.title} className="aspect-video w-full object-cover" />
          </div>
          <p className="text-muted-foreground mb-8 text-lg leading-relaxed">{item.summary}</p>
          {takeaways.length > 0 && <aside className="mb-8 rounded-3xl border border-primary/20 bg-primary/5 p-5"><h2 className="font-serif text-xl font-semibold">30 soniyalik xulosa</h2><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">{takeaways.map(t => <li key={t}>{t}</li>)}</ul></aside>}
          {item.features && <section className="mb-8"><h2 className="mb-4 font-serif text-2xl font-semibold">Yangilanishdagi imkoniyatlar</h2><div className="grid gap-3 sm:grid-cols-2">{item.features.map((f, i) => <Link key={`${f.title}-${i}`} to={f.path} className="flex flex-col rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary"><span className="text-xs font-bold text-primary">{String(i + 1).padStart(2, "0")}</span><h3 className="mt-2 font-semibold">{f.title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.text}</p><span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs font-semibold text-primary">Maqolani o‘qish <ArrowRight className="h-3 w-3" /></span></Link>)}</div></section>}
          <div className="space-y-5">
            {item.content.map(renderParagraph)}
          </div>

          {item.steps && item.steps.length > 0 && (
            <section className="mt-10 rounded-3xl border border-border bg-card p-5 sm:p-7">
              <h2 className="font-serif text-2xl font-semibold text-foreground">Qadam-baqadam</h2>
              <ol className="mt-5 space-y-4">
                {item.steps.map((step, i) => (
                  <li key={i} className="flex gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
                    <span className="pt-1 leading-relaxed text-foreground">{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {item.faq && item.faq.length > 0 && (
            <section className="mt-10">
              <h2 className="font-serif text-2xl font-semibold text-foreground">Savol-javob</h2>
              <dl className="mt-4 divide-y divide-border rounded-3xl border border-border bg-card px-5 sm:px-7">
                {item.faq.map(([q, a]) => (
                  <div key={q} className="py-5">
                    <dt className="font-semibold text-foreground">{q}</dt>
                    <dd className="mt-2 leading-relaxed text-muted-foreground">{a}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {item.links && item.links.length > 0 && (
            <nav className="mt-8 grid gap-2 sm:grid-cols-2" aria-label="Yangilikdagi xizmatlar">
              {item.links.map(link => (
                <Link key={link.path} to={link.path} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary">
                  {link.label}<ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
              ))}
            </nav>
          )}

          <ShareButton title={item.title} className="mt-8" />

          <div className="mt-8 p-4 rounded-xl bg-accent border border-border">
            <p className="text-xs text-muted-foreground flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Ma’lumot manbasi: med1.uz. Ushbu yangilik ma’lumot uchun; mavzuli tasvirlar illustrativ.
            </p>
          </div>

          {related.length > 0 && (
            <div className="mt-12">
              <h3 className="font-heading text-lg font-bold text-foreground mb-4">O'xshash yangiliklar</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {related.map(rel => <NewsCard key={rel.id} item={rel} />)}
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default NewsDetailPage;
