import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { APP_RELEASE, isUnseenRelease } from '@/data/appUpdates';
import { APP_ARTICLES, appArticleNewsId } from '@/data/appUpdateArticles';
export default function AppUpdates() {
  const [open,setOpen]=useState(false);
  const [fresh,setFresh]=useState(()=>isUnseenRelease(localStorage.getItem('medall_updates_seen')));
  const seen=()=>{ localStorage.setItem('medall_updates_seen',APP_RELEASE.version);setFresh(false); };
  return <>
    <Button variant="outline" onClick={()=>{setOpen(true);seen();}} className="gap-2"><Sparkles className="h-4 w-4"/>Yangiliklar {fresh&&<span className="rounded bg-medical-green px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">NEW</span>}</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[88vh] overflow-y-auto"><DialogTitle>Med ALL yangiliklari</DialogTitle><DialogDescription>{APP_RELEASE.version} · har bir yangilik haqida batafsil maqola</DialogDescription><div className="divide-y divide-border">{APP_RELEASE.items.map(item=>{ const article=APP_ARTICLES[item.title]; return <Link key={item.title} to={article?`/news/${appArticleNewsId(article.slug)}`:item.path} onClick={()=>setOpen(false)} className="flex gap-3 py-3 text-left">{article&&<img src={article.image} alt="" loading="lazy" className="h-16 w-24 shrink-0 rounded-xl object-cover"/>}<span className="min-w-0"><span className="block font-semibold leading-snug text-foreground">{item.title}</span><span className="mt-1 block text-xs leading-relaxed text-muted-foreground line-clamp-3">{item.text}</span><span className="mt-1 block text-xs font-semibold text-primary">Batafsil o‘qish</span></span></Link>; })}</div></DialogContent></Dialog>
  </>;
}