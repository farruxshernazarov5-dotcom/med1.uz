import { Link } from "react-router-dom";
import { ArrowRight, Newspaper } from "lucide-react";
import NewsCard from "@/components/news/NewsCard";
import { newsItems } from "@/data/news";
import { sortNewsByDate } from "@/lib/newsFormat";
const latest = sortNewsByDate(newsItems).slice(0, 5);
export default function HomeNewsSection() {
  return <section className="py-10"><div className="container mx-auto px-4">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><p className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary"><Newspaper className="h-4 w-4" />Med1.uz tahririyati</p><h2 className="font-serif text-2xl font-semibold">So‘nggi yangiliklar</h2></div><Link to="/news" className="inline-flex items-center gap-2 text-sm font-semibold text-primary">Barchasi <ArrowRight className="h-4 w-4" /></Link></div>
    {latest[0] && <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]"><NewsCard item={latest[0]} /><div className="divide-y divide-border rounded-3xl border border-border bg-card px-5">{latest.slice(1).map(n => <NewsCard key={n.id} item={n} variant="compact" />)}</div></div>}
  </div></section>;
}
