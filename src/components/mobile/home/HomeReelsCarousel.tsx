import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Play, ChevronRight, ShieldCheck, Video } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { allowedReelUrl } from "@/lib/reels";
import { reelProfilePath } from "@/lib/homeEngagement";
import { getEmbedUrl } from "@/components/media/mediaLinks";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type HomeReel = { id: string; title: string; description: string; kind: string; url?: string; path?: string; thumbnail?: string; profile: string | null };
async function fetchHomeReels(): Promise<HomeReel[]> {
  const [reels, sources] = await Promise.all([
    supabase.from("medical_reels").select("id,title,description,media_kind,external_url,storage_path").eq("status", "approved").order("created_at", { ascending: false }).limit(6),
    supabase.from("entity_media_links").select("id,title,description,url,thumbnail_url,entity_type,entity_id").eq("is_published", true).eq("kind", "video").order("created_at", { ascending: false }).limit(6),
  ]);
  if (reels.error || sources.error) throw new Error("Materiallar yuklanmadi");
  const items: HomeReel[] = (reels.data ?? []).map(r => ({ id: r.id, title: r.title, description: r.description ?? "", kind: r.media_kind, path: r.storage_path ?? undefined, url: r.external_url && allowedReelUrl(r.external_url) ? r.external_url : undefined, profile: null }));
  const seen = new Set(items.map(i => i.url));
  for (const s of sources.data ?? []) {
    if (seen.has(s.url) || !allowedReelUrl(s.url)) continue;
    seen.add(s.url);
    items.push({ id: `source:${s.id}`, title: s.title || "Mutaxassis videosi", description: s.description ?? "", kind: "social", url: s.url, thumbnail: s.thumbnail_url ?? undefined, profile: reelProfilePath(s.entity_type, s.entity_id) });
  }
  const paths = items.flatMap(i => i.path ? [i.path] : []);
  if (paths.length) {
    const { data, error } = await supabase.functions.invoke("reels-media", { body: { paths } });
    if (error) throw new Error("Materiallar yuklanmadi");
    for (const i of items) if (i.path) i.url = data?.urls?.[i.path];
  }
  return items.slice(0, 8);
}

export default function HomeReelsCarousel() {
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ["home-public-reels"], queryFn: fetchHomeReels, staleTime: 240000 });
  const [selected, setSelected] = useState<HomeReel | null>(null);
  const embed = selected?.url ? getEmbedUrl(selected.url) : null;
  return <section className="px-4" aria-label="Bosh sahifa Med Reels">
    <div className="mb-3 flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-widest text-accent">Mutaxassislardan</p><h2 className="text-lg font-bold">Med Reels</h2></div><Link to="/reels" className="flex items-center text-sm font-semibold text-primary">Barcha materiallar <ChevronRight className="h-4 w-4" /></Link></div>
    {isPending ? <p role="status" className="rounded-3xl bg-muted p-5 text-sm text-muted-foreground">Materiallar yuklanmoqda…</p> : isError ? <div role="alert" className="rounded-3xl border border-border bg-card p-4"><p className="text-sm">Materiallar yuklanmadi.</p><Button variant="outline" size="sm" onClick={() => void refetch()} className="mt-2">Qayta yuklash</Button></div> : !data?.length ? <div className="flex gap-3 rounded-3xl border border-accent/20 bg-accent/5 p-5"><Video className="h-7 w-7 shrink-0 text-accent" /><div><p className="font-semibold">Yangi materiallarni kuting</p><p className="mt-1 text-xs text-muted-foreground">Bu yerda shifokorlarning tasdiqlangan foto va videolari chiqadi.</p></div></div> : <>
      <p className="mb-3 flex items-center gap-1.5 text-xs text-medical-green"><ShieldCheck className="h-4 w-4" />{data.length} ta tasdiqlangan yoki ommaviy material</p>
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">{data.map(r => <article key={r.id} className="w-[72%] shrink-0 snap-start overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <button onClick={() => setSelected(r)} aria-label={`${r.title} — ko‘rish`} className="relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-primary/15 via-accent/15 to-secondary/20 p-4">
          {(r.kind === "photo" && r.url) || r.thumbnail ? <img src={r.kind === "photo" ? r.url : r.thumbnail} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" /> : <Video className="absolute right-4 top-4 h-14 w-14 text-accent/15" />}
          <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-card/90 text-accent shadow-sm"><Play className="h-5 w-5" /></span><span className="relative mt-2 rounded-full bg-card/90 px-3 py-1 text-xs font-semibold">{r.kind === "photo" ? "Foto" : "Videoni ko‘rish"}</span>
        </button><div className="p-3"><h3 className="line-clamp-2 text-sm font-bold">{r.title}</h3><p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{r.description}</p>{r.profile && <Link to={r.profile} className="mt-3 block text-xs font-bold text-primary">Profil va qabul →</Link>}</div>
      </article>)}</div>
    </>}
    <p className="mt-2 text-[11px] text-muted-foreground">Ma’lumot uchun; shifokor maslahatini almashtirmaydi.</p>
    <Dialog open={!!selected} onOpenChange={open => { if (!open) setSelected(null); }}><DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl"><DialogTitle>{selected?.title}</DialogTitle><DialogDescription>{selected?.description || "Mutaxassisning ommaviy materiali"}</DialogDescription>
      {selected?.url ? selected.kind === "photo" ? <img src={selected.url} alt={selected.title} className="max-h-[55dvh] w-full object-contain" /> : selected.path ? <video src={selected.url} controls playsInline preload="metadata" className="max-h-[55dvh] w-full" /> : embed ? <iframe title={selected.title} src={embed} className="h-[50dvh] w-full rounded-xl" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : <Button asChild variant="outline"><a href={selected.url} target="_blank" rel="noopener noreferrer">Manbada ochish</a></Button> : <p role="alert" className="text-sm text-muted-foreground">Fayl hozir ochilmadi. Lentada qayta tekshiring.</p>}
      {selected?.profile && <Button asChild><Link to={selected.profile}>Profil va qabul</Link></Button>}<Button asChild variant="outline"><Link to="/reels">Med Reels lentasiga o‘tish</Link></Button>
    </DialogContent></Dialog>
  </section>;
}