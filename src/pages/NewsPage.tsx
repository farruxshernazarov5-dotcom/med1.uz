import { useSearchParams } from "react-router-dom";
import SEO from "@/components/SEO";
import SectionLayout from "@/components/SectionLayout";
import NewsCard from "@/components/news/NewsCard";
import { Newspaper, Search } from "lucide-react";
import { newsCategories, newsItems } from "@/data/news";
import { sortNewsByDate } from "@/lib/newsFormat";

const ordered = sortNewsByDate(newsItems);
export default function NewsPage() {
  const [params, setParams] = useSearchParams();
  const search = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const change = (key: string, value: string) => setParams(prev => { const next = new URLSearchParams(prev); value ? next.set(key, value) : next.delete(key); return next; }, { replace: true });
  const filtered = ordered.filter(n => (!category || n.categoryId === category) && `${n.title} ${n.summary}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()));
  const lead = ordered[0];
  return <>
    <SEO title="Tibbiy yangiliklar | Med1.uz" description="Tibbiyot, ilmiy izlanishlar va MED ALL yangiliklari — mavzular bo‘yicha saralangan maqolalar." path="/news" />
    <SectionLayout title="Tibbiy Yangiliklar" subtitle="Ilm, texnologiya va salomatlik — bir joyda" icon={<Newspaper className="h-7 w-7 text-primary-foreground" />}>
      <div className="mb-8 flex flex-col gap-5 rounded-3xl border border-border bg-card p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Med1.uz · Tahririyat</p><h2 className="mt-2 font-serif text-2xl font-semibold sm:text-3xl">Bilish muhim. O‘qish qulay.</h2></div><label className="relative w-full sm:w-80"><Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" /><input aria-label="Yangilik izlash" placeholder="Yangilik izlash..." value={search} onChange={e => change("q", e.target.value)} className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-3 text-sm" /></label></div>
        <nav aria-label="Yangilik toifalari" className="flex flex-wrap gap-2">{[{ id: "", title: "Barchasi", icon: "" }, ...newsCategories].map(c => <button key={c.id} aria-pressed={category === c.id} onClick={() => change("category", c.id)} className={`rounded-full border px-3 py-2 text-xs font-medium transition-colors ${category === c.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground hover:border-primary"}`}>{c.icon} {c.title}</button>)}</nav>
      </div>
      {!search && !category && lead && <section className="mb-10 grid gap-6 lg:grid-cols-[1.6fr_1fr]" aria-label="Muhim yangiliklar"><NewsCard item={lead} variant="wide" eager /><aside className="rounded-3xl border border-border bg-card px-5 py-4"><h2 className="mb-1 font-serif text-xl font-semibold">Diqqat markazida</h2><p className="mb-2 text-xs text-muted-foreground">Eng yangi materiallar</p><div className="divide-y divide-border">{ordered.slice(1, 4).map(n => <NewsCard key={n.id} item={n} variant="compact" />)}</div></aside></section>}
      <div className="mb-5 flex items-baseline justify-between gap-3"><h2 className="font-serif text-2xl font-semibold">{category ? newsCategories.find(c => c.id === category)?.title : "Barcha maqolalar"}</h2><span className="text-xs text-muted-foreground">{filtered.length} ta material</span></div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{filtered.map(n => <NewsCard key={n.id} item={n} />)}</div>
      {!filtered.length && <p role="status" className="rounded-3xl border border-dashed border-border p-12 text-center text-muted-foreground">Yangilik topilmadi. Boshqa so‘z yoki toifani tanlang.</p>}
      <p className="mt-8 text-xs text-muted-foreground">Ma’lumot manbasi: med1.uz. Mavzuli tasvirlar illustrativ; ular muayyan bemor yoki tadqiqotning hujjatli fotosurati emas.</p>
    </SectionLayout>
  </>;
}
