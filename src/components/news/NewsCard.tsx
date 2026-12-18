import { Link } from "react-router-dom";
import { ArrowUpRight, Clock, Flame } from "lucide-react";
import { newsCategories, type NewsItem } from "@/data/news";
import { formatNewsDate, readingMinutes } from "@/lib/newsFormat";
import { cn } from "@/lib/utils";

export const newsCategoryOf = (item: NewsItem) => newsCategories.find((c) => c.id === item.categoryId);

export const NewsKicker = ({ item, className }: { item: NewsItem; className?: string }) => {
  const cat = newsCategoryOf(item);
  return (
    <span className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-secondary", className)}>
      {item.isBreaking && (
        <span className="inline-flex items-center gap-1 rounded-full bg-destructive px-2 py-0.5 tracking-wider text-destructive-foreground">
          <Flame className="h-3 w-3" aria-hidden /> Tezkor
        </span>
      )}
      {cat && <span>{cat.title}</span>}
    </span>
  );
};

export const NewsMeta = ({ item, className }: { item: NewsItem; className?: string }) => (
  <span className={cn("flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground", className)}>
    <time dateTime={item.date}>{formatNewsDate(item.date)}</time>
    <span aria-hidden>·</span>
    <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" aria-hidden /> {readingMinutes(item)} daqiqa</span>
  </span>
);

type Variant = "default" | "wide" | "compact";

/** One news teaser. `wide` lays image and text side by side from sm up; `compact` is a thumbnail row. */
const NewsCard = ({ item, variant = "default", className, eager }: { item: NewsItem; variant?: Variant; className?: string; eager?: boolean }) => {
  if (variant === "compact") {
    return (
      <Link to={`/news/${item.id}`} className={cn("group flex gap-3 py-3", className)}>
        <img src={item.image} alt="" loading="lazy" className="h-20 w-24 shrink-0 rounded-xl object-cover sm:w-28" />
        <span className="min-w-0 flex-1">
          <NewsKicker item={item} className="text-[10px]" />
          <span className="mt-1 block font-serif text-[15px] font-semibold leading-snug text-foreground line-clamp-2 group-hover:text-secondary">{item.title}</span>
          <NewsMeta item={item} className="mt-1.5 text-[11px]" />
        </span>
      </Link>
    );
  }
  const wide = variant === "wide";
  return (
    <Link
      to={`/news/${item.id}`}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-secondary/40 hover:shadow-card-hover",
        wide && "sm:flex-row",
        className,
      )}
    >
      <span className={cn("relative block overflow-hidden", wide ? "aspect-[16/10] sm:aspect-auto sm:w-1/2" : "aspect-[16/10]")}>
        <img
          src={item.image}
          alt={item.title}
          loading={eager ? "eager" : "lazy"}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </span>
      <span className={cn("flex flex-1 flex-col p-5", wide && "sm:justify-center sm:p-7")}>
        <NewsKicker item={item} />
        <span className={cn("mt-2 block font-serif font-semibold leading-snug text-foreground group-hover:text-secondary", wide ? "text-xl sm:text-2xl line-clamp-3" : "text-lg line-clamp-3")}>
          {item.title}
        </span>
        <span className="mt-2 block text-sm leading-relaxed text-muted-foreground line-clamp-2">{item.summary}</span>
        <span className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-3 [margin-top:auto] [padding-top:0.75rem]">
          <NewsMeta item={item} />
          <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-secondary" aria-hidden />
        </span>
      </span>
    </Link>
  );
};

export default NewsCard;
