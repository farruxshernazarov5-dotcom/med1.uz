import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Barcode, Camera, ImagePlus, Loader2, Mic, Search, Square, X } from "lucide-react";
import { toast } from "sonner";
import ClickHealthConsent from "@/components/click/ClickHealthConsent";
import { supabase } from "@/integrations/supabase/client";
import { PnGate, PnPage } from "@/components/mobile/wellness/pn";
import { PORTION_FACTORS, parseFoodText, portionLabel, searchFoods, type Food, type Nutrients, type PortionKind } from "@/lib/wellness/foodCatalog";
import { MEAL_LABEL, MEAL_ORDER, addFit, fmt, foodItem, mealByHour, scale, sum, targetsFor, type MealItem, type MealType } from "@/lib/wellness/nutrition";
import { foodById } from "@/lib/wellness/foodCatalog";
import { useDiet, useWellnessActions } from "@/lib/wellness/wellnessData";

type Mode = "photo" | "voice" | "barcode";
type Draft = { key: string; name: string; kind: PortionKind; grams: number; base: Nutrients; factor: number };
type Recognition = { lang: string; interimResults: boolean; start: () => void; stop: () => void; onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void; onend: () => void; onerror: () => void };

let seq = 0;
const fromFood = (food: Food, factor = 1): Draft => ({ key: `${food.id}-${++seq}`, name: food.name, kind: food.kind, grams: food.grams, base: food, factor });
const toItem = (d: Draft): MealItem => ({ name: d.name, portion: portionLabel(d.kind, d.factor, d.grams), ...scale(d.base, d.factor) });
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : 0);

async function toDataUrl(file: File) {
  const img = new Image(); img.src = URL.createObjectURL(file); await img.decode();
  const k = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas"); c.width = img.naturalWidth * k; c.height = img.naturalHeight * k;
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src);
  return c.toDataURL("image/jpeg", 0.82);
}

const TILES: { id: Mode; label: string; icon: typeof Camera; grad: string; on: string }[] = [
  { id: "photo", label: "Surat", icon: Camera, grad: "from-pn-food to-pn-food-2", on: "border-pn-food/60 bg-pn-food/15 shadow-[0_0_28px_hsl(var(--pn-food)/0.45)]" },
  { id: "voice", label: "Ovoz", icon: Mic, grad: "from-pn-protein to-pn-ai", on: "border-pn-protein/60 bg-pn-protein/15 shadow-[0_0_28px_hsl(var(--pn-protein)/0.45)]" },
  { id: "barcode", label: "Shtrix-kod", icon: Barcode, grad: "from-pn-food-2 to-pn-fat", on: "border-pn-fat/60 bg-pn-fat/15 shadow-[0_0_28px_hsl(var(--pn-fat)/0.45)]" },
];
const WAVE = [3, 6, 9, 4, 7, 5, 8, 3, 6, 4, 2, 5, 3];
const card = "rounded-[24px] border border-pn-ink/10 bg-pn-ink/5";
const field = "h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-pn-mute";

function Add() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const diet = useDiet();
  const actions = useWellnessActions();
  const meal = (MEAL_ORDER.includes(params.get("meal") as MealType) ? params.get("meal") : mealByHour(new Date().getHours())) as MealType;
  const mode = (["photo", "voice", "barcode"].includes(params.get("mode") ?? "") ? params.get("mode") : "voice") as Mode;
  const set = (key: string, value: string) => setParams((prev) => { const next = new URLSearchParams(prev); next.set(key, value); return next; }, { replace: true });

  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [query, setQuery] = useState("");
  const [said, setSaid] = useState("");
  const [typed, setTyped] = useState("");
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState<"" | "photo" | "barcode" | "save">("");
  const [note, setNote] = useState("");
  const [code, setCode] = useState("");
  const rec = useRef<Recognition | null>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const scanRef = useRef<HTMLInputElement>(null);
  useEffect(() => () => rec.current?.stop(), []);

  const matches = useMemo(() => searchFoods(query), [query]);
  const items = drafts.map(toItem);
  const total = sum(items);
  const t = targetsFor(diet.tableNo);
  const fit = addFit(items, t, meal, diet.tableNo);
  const add = (list: Draft[]) => setDrafts((d) => [...d, ...list]);

  const understand = (text: string) => {
    const found = parseFoodText(text);
    setSaid(text);
    if (!found.length) { setNote("Bu gapdan taom topilmadi. Taom nomini aniqroq ayting yoki qidiruvdan tanlang."); return; }
    setNote(""); add(found.map((f) => fromFood(f.food, f.factor)));
  };
  const Speech = typeof window !== "undefined" ? ((window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: new () => Recognition }).webkitSpeechRecognition) : undefined;
  const listen = () => {
    if (listening) { rec.current?.stop(); return; }
    if (!Speech) return;
    const r = new Speech(); rec.current = r;
    r.lang = "uz-UZ"; r.interimResults = false;
    r.onresult = (e) => understand(e.results[0][0].transcript);
    r.onerror = () => { setListening(false); setNote("Ovoz eshitilmadi. Mikrofon ruxsatini tekshiring yoki matn bilan yozing."); };
    r.onend = () => setListening(false);
    setNote(""); setListening(true); r.start();
  };

  const scanPhoto = async (file?: File) => {
    if (!file) return;
    setBusy("photo"); setNote("");
    try {
      const { data, error } = await supabase.functions.invoke("ai-food-scan", { body: { image: await toDataUrl(file), goal: "general" } });
      if (error || data?.error) throw new Error(data?.error || "Surat tahlil qilinmadi. Internetni tekshirib, qayta urinib ko‘ring.");
      const found = ((data.items ?? []) as Record<string, unknown>[]).filter((i) => num(i.kcal) > 0 || num(i.grams) > 0);
      if (!found.length) { setNote(String(data.verdict || "Suratda taom aniqlanmadi. Yaqinroqdan, yorug‘ joyda qayta oling.")); return; }
      add(found.map((i) => ({ key: `ai-${++seq}`, name: String(i.name ?? "Taom").slice(0, 60), kind: "gramm" as const, grams: Math.round(num(i.grams)) || 100, factor: 1, base: { kcal: num(i.kcal), protein: num(i.protein), fat: num(i.fat), carbs: num(i.carbs), sugar: num(i.sugar), salt: num(i.salt) } })));
      if (data.credits > 0) toast.success(`${data.credits} Med Coin yechildi`);
    } catch (e) { setNote(e instanceof Error ? e.message : "Surat tahlil qilinmadi."); }
    finally { setBusy(""); }
  };

  const lookup = async (raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 14) { setNote("Shtrix-kod 8–14 ta raqamdan iborat bo‘ladi."); return; }
    setBusy("barcode"); setNote("");
    try {
      const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${digits}.json?fields=product_name,brands,nutriments`);
      const json = res.ok ? await res.json() : null;
      const p = json?.status === 1 ? json.product : null;
      const nm = p?.nutriments ?? {};
      if (!p || nm["energy-kcal_100g"] == null) { setNote("Bu mahsulot ochiq bazada topilmadi. Qidiruvdan o‘xshash taomni tanlang yoki qadoqni suratga oling."); return; }
      add([{ key: `bc-${++seq}`, name: [p.product_name, p.brands].filter(Boolean).join(" · ").slice(0, 60) || `Mahsulot ${digits}`, kind: "gramm", grams: 100, factor: 1, base: { kcal: num(nm["energy-kcal_100g"]), protein: num(nm.proteins_100g), fat: num(nm.fat_100g), carbs: num(nm.carbohydrates_100g), sugar: num(nm.sugars_100g), salt: num(nm.salt_100g) } }]);
      setCode("");
    } catch { setNote("Mahsulot bazasiga ulanib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring."); }
    finally { setBusy(""); }
  };
  const scanBarcode = async (file?: File) => {
    if (!file) return;
    const Detector = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => { detect: (s: ImageBitmap) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
    if (!Detector) { setNote("Bu qurilma suratdan shtrix-kodni o‘qiy olmaydi. Kod raqamlarini qo‘lda kiriting."); return; }
    try {
      const hits = await new Detector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e"] }).detect(await createImageBitmap(file));
      if (!hits.length) { setNote("Suratda shtrix-kod ko‘rinmadi. Yaqinroqdan oling yoki raqamlarini kiriting."); return; }
      setCode(hits[0].rawValue); await lookup(hits[0].rawValue);
    } catch { setNote("Shtrix-kod o‘qilmadi. Raqamlarini qo‘lda kiriting."); }
  };

  const swap = () => { if (fit?.swapIndex == null) return; setDrafts((d) => d.map((x, i) => (i === fit.swapIndex ? fromFood(foodById("salat")!) : x))); };
  const save = async () => {
    setBusy("save");
    try { await actions.addMeal(meal, items, mode); toast.success(`${MEAL_LABEL[meal]} kundalikka qo‘shildi`); navigate("/nutrition", { replace: true }); }
    catch { toast.error("Saqlanmadi. Internetni tekshirib, qayta urinib ko‘ring — tanlangan taomlar o‘chmadi."); setBusy(""); }
  };

  return (
    <>
      <div role="tablist" aria-label="Ovqat vaqti" className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 no-scrollbar">
        {MEAL_ORDER.map((m) => <button key={m} role="tab" aria-selected={m === meal} onClick={() => set("meal", m)} className={`min-h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold ${m === meal ? "border-pn-food bg-pn-food text-pn-ink" : "border-pn-ink/15 bg-pn-ink/5 text-pn-mute"}`}>{MEAL_LABEL[m]}</button>)}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {TILES.map(({ id, label, icon: Icon, grad, on }) => (
          <button key={id} type="button" aria-pressed={mode === id} onClick={() => { set("mode", id); setNote(""); }} className={`flex h-24 flex-col items-center justify-center gap-2 rounded-[24px] border text-sm ${mode === id ? `${on} font-semibold` : "border-pn-ink/10 bg-pn-ink/5 font-medium"}`}>
            <span className={`grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br ${grad}`}><Icon className="h-5 w-5" strokeWidth={1.8} /></span>{label}
          </button>
        ))}
      </div>

      <div className="relative mt-3">
        <label className={`flex items-center gap-2 px-4 ${card}`}>
          <Search className="h-4 w-4 shrink-0 text-pn-mute" /><span className="sr-only">Taom qidirish</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Taom qidirish: osh, somsa, lag‘mon..." className={field} enterKeyHint="search" />
          {query && <button type="button" aria-label="Tozalash" onClick={() => setQuery("")} className="grid h-9 w-9 place-items-center text-pn-mute"><X className="h-4 w-4" /></button>}
        </label>
        {query && (
          <ul className="absolute inset-x-0 top-full z-10 mt-1 max-h-64 overflow-y-auto rounded-[20px] border border-pn-ink/15 bg-pn-card p-1 shadow-xl">
            {matches.length ? matches.map((f) => (
              <li key={f.id}><button type="button" onClick={() => { add([fromFood(f)]); setQuery(""); setNote(""); }} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl px-3 text-left text-sm active:bg-pn-ink/10"><span>{f.name} <span className="text-pn-mute">· {portionLabel(f.kind, 1, f.grams)}</span></span><span className="shrink-0 text-pn-mute">{fmt(f.kcal)} kkal</span></button></li>
            )) : <li className="px-3 py-3 text-sm text-pn-mute">Katalogda topilmadi. Suratga olib yoki shtrix-kod bilan qo‘shing.</li>}
          </ul>
        )}
      </div>

      {mode === "voice" && (
        <section className="mt-4 rounded-[24px] border border-pn-ink/10 bg-gradient-to-br from-pn-protein/20 to-pn-card p-5" aria-label="Ovoz bilan qo‘shish">
          <div className="flex items-center gap-3">
            <div className="flex h-9 flex-1 items-center gap-1" aria-hidden>{WAVE.map((h, i) => <span key={i} className={`w-1 rounded-full ${listening ? "animate-pulse" : ""} ${i < 4 ? "bg-pn-protein" : i < 6 ? "bg-pn-ai" : i < 8 ? "bg-pn-food-2" : "bg-pn-ink/20"}`} style={{ height: h * 4, animationDelay: `${i * 80}ms` }} />)}</div>
            {Speech && <button type="button" onClick={listen} aria-pressed={listening} className="inline-flex h-11 items-center gap-2 rounded-full bg-pn-protein px-4 text-sm font-semibold text-pn-ink active:scale-95">{listening ? <><Square className="h-4 w-4 fill-current" />To‘xtatish</> : <><Mic className="h-4 w-4" />Gapirish</>}</button>}
          </div>
          <p className="mt-3 text-base font-medium leading-snug">{listening ? "Tinglayapman…" : said ? `«${said}»` : "Masalan: «Bir kosa lag‘mon va bitta somsa yedim»"}</p>
          <form className={`mt-3 flex items-center gap-2 pl-4 pr-1 ${card}`} onSubmit={(e) => { e.preventDefault(); if (typed.trim()) { understand(typed.trim()); setTyped(""); } }}>
            <label className="sr-only" htmlFor="said">Nima yeganingizni yozing</label>
            <input id="said" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={Speech ? "yoki yozing" : "Nima yeganingizni yozing"} className={field} />
            <button type="submit" disabled={!typed.trim()} className="h-10 rounded-full bg-pn-ink/10 px-4 text-xs font-semibold disabled:opacity-40">Aniqlash</button>
          </form>
          {!Speech && <p className="mt-2 text-xs text-pn-mute">Bu qurilmada ovozni tanish ishlamaydi — matn bilan yozing.</p>}
        </section>
      )}

      {/* Inputs stay mounted so the picked photo survives the camera round-trip. */}
      <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void scanPhoto(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { void scanPhoto(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={scanRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void scanBarcode(e.target.files?.[0]); e.target.value = ""; }} />
      {mode === "photo" && (
        <section className="mt-4 overflow-hidden rounded-[24px] border border-pn-ink/10 bg-gradient-to-br from-pn-food/20 to-pn-card" aria-label="Surat bilan qo‘shish">
          <ClickHealthConsent serviceId="ai-fitness" frame={(node) => <div className="rounded-[24px] bg-background p-3 text-foreground">{node}</div>}>
            <div className="p-5">
              <p className="text-base font-medium leading-snug">Taom yoki qadoq yorlig‘ini suratga oling — Med AI tarkibini taxminlaydi.</p>
              <p className="mt-1 text-xs text-pn-mute">Surat faqat tahlil uchun yuboriladi. Tahlil AI Fitnes tarifi bo‘yicha Med Coin sarflashi mumkin.</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button type="button" disabled={busy === "photo"} onClick={() => camRef.current?.click()} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-pn-food text-sm font-semibold text-pn-ink disabled:opacity-60">{busy === "photo" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}Suratga olish</button>
                <button type="button" disabled={busy === "photo"} onClick={() => fileRef.current?.click()} className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-pn-ink/20 bg-pn-ink/5 text-sm font-semibold disabled:opacity-60"><ImagePlus className="h-4 w-4" />Galereya</button>
              </div>
              {busy === "photo" && <p role="status" className="mt-3 text-sm text-pn-mute">Surat tahlil qilinmoqda…</p>}
            </div>
          </ClickHealthConsent>
        </section>
      )}
      {mode === "barcode" && (
        <section className="mt-4 rounded-[24px] border border-pn-ink/10 bg-gradient-to-br from-pn-fat/20 to-pn-card p-5" aria-label="Shtrix-kod bilan qo‘shish">
          <p className="text-base font-medium leading-snug">Qadoqdagi shtrix-kod raqamlarini kiriting yoki suratga oling.</p>
          <form className={`mt-3 flex items-center gap-2 pl-4 pr-1 ${card}`} onSubmit={(e) => { e.preventDefault(); void lookup(code); }}>
            <label className="sr-only" htmlFor="barcode">Shtrix-kod raqami</label>
            <input id="barcode" inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Masalan: 4780000000000" className={field} />
            <button type="submit" disabled={busy === "barcode" || !code.trim()} className="inline-flex h-10 items-center gap-1 rounded-full bg-pn-fat px-4 text-xs font-semibold text-pn-deep disabled:opacity-40">{busy === "barcode" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}Topish</button>
          </form>
          <button type="button" onClick={() => scanRef.current?.click()} className="mt-2 inline-flex h-11 items-center gap-2 rounded-full border border-pn-ink/20 bg-pn-ink/5 px-4 text-sm font-semibold"><Camera className="h-4 w-4" />Kodni suratga olish</button>
          <p className="mt-2 text-xs text-pn-mute">Mahsulot tarkibi Open Food Facts ochiq bazasidan olinadi; u yerga faqat kod raqami yuboriladi.</p>
        </section>
      )}
      {note && <p role="alert" className="mt-3 rounded-2xl border border-pn-xe/40 bg-pn-xe/10 px-4 py-3 text-sm text-pn-xe">{note}</p>}

      <div className="flex items-baseline justify-between px-1 pb-2 pt-5"><h2 className="text-sm font-semibold uppercase tracking-wide">Aniqlangan taomlar</h2><span className="text-xs font-medium text-pn-food">{drafts.length ? `${drafts.length} ta taom` : ""}</span></div>
      {!drafts.length ? <p className={`p-5 text-sm text-pn-mute ${card}`}>Hali taom tanlanmagan. Ovoz, surat, shtrix-kod yoki qidiruv bilan qo‘shing — porsiyani keyin o‘zgartirasiz.</p> : (
        <ul className="overflow-hidden rounded-[24px] border border-pn-ink/10 bg-gradient-to-b from-pn-card to-pn-navy">
          {drafts.map((d) => {
            const factors = [...new Set([...PORTION_FACTORS[d.kind], d.factor])].sort((a, b) => a - b);
            return (
              <li key={d.key} className="border-b border-pn-ink/10 p-4 last:border-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 text-sm font-semibold">{d.name} · {portionLabel(d.kind, d.factor, d.grams)}{d.kind !== "gramm" && ` (${Math.round(d.grams * d.factor)} g)`}</p>
                  <span className="flex shrink-0 items-center gap-1"><span className="text-sm font-semibold">{fmt(d.base.kcal * d.factor)} <span className="text-xs font-normal text-pn-mute">kkal</span></span>
                    <button type="button" aria-label={`${d.name}ni olib tashlash`} onClick={() => setDrafts((list) => list.filter((x) => x.key !== d.key))} className="grid h-9 w-9 place-items-center rounded-full text-pn-mute"><X className="h-4 w-4" /></button></span>
                </div>
                <div role="radiogroup" aria-label={`${d.name} porsiyasi`} className="mt-3 grid rounded-2xl bg-pn-ink/5 p-1 text-xs font-medium" style={{ gridTemplateColumns: `repeat(${factors.length}, minmax(0, 1fr))` }}>
                  {factors.map((f) => <button key={f} type="button" role="radio" aria-checked={f === d.factor} onClick={() => setDrafts((list) => list.map((x) => (x.key === d.key ? { ...x, factor: f } : x)))} className={`grid h-9 place-items-center rounded-xl ${f === d.factor ? "bg-pn-food font-semibold text-pn-ink" : ""}`}>{portionLabel(d.kind, f, d.grams)}</button>)}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {fit && (
        <section className={`mt-4 rounded-[24px] border p-5 ${fit.tone === "ok" ? "border-pn-ok/40 bg-pn-ok/10" : "border-pn-xe/45 bg-gradient-to-br from-pn-xe/30 to-pn-sport-2/10 shadow-[0_0_30px_hsl(var(--pn-xe)/0.18)]"}`} aria-live="polite">
          <p className={`text-sm font-semibold ${fit.tone === "ok" ? "text-pn-ok" : "text-pn-xe"}`}>{fit.title}</p>
          <p className="mt-1.5 text-sm leading-snug">{fit.text} {fit.swapText}</p>
          {fit.swapIndex != null && <button type="button" onClick={swap} className="mt-3 inline-flex h-10 items-center rounded-full bg-pn-xe px-4 text-xs font-semibold text-pn-deep">Almashtirish</button>}
        </section>
      )}
      {drafts.length > 0 && (
        <dl className="mt-4 grid grid-cols-4 gap-2 text-center">
          {([["Oqsil", total.protein, "border-pn-food/35 bg-pn-food/10 text-pn-food"], ["Yog‘", total.fat, "border-pn-xe/35 bg-pn-xe/10 text-pn-xe"], ["Uglevod", total.carbs, "border-pn-protein/40 bg-pn-protein/15 text-pn-protein"], ["Tuz", total.salt, "border-pn-food-2/35 bg-pn-food-2/10 text-pn-food-2"]] as const).map(([label, value, tone]) => (
            <div key={label} className={`rounded-[20px] border py-3 ${tone}`}><dd className="text-base font-semibold">{fmt(value, label === "Tuz" ? 1 : 0)} g</dd><dt className="text-[11px] text-pn-mute">{label}</dt></div>
          ))}
        </dl>
      )}
      <p className="mt-4 px-2 text-center text-xs text-pn-mute">Kaloriya va tarkib taxminiy; porsiya hajmiga qarab farq qiladi.</p>

      <div className="fixed inset-x-0 bottom-20 z-20 mx-auto max-w-md px-4 lg:bottom-6">
        <button type="button" disabled={!drafts.length || busy === "save"} onClick={save} className="flex h-14 w-full items-center justify-center gap-2 rounded-[24px] bg-gradient-to-r from-pn-food to-pn-food-2 text-base font-semibold text-pn-ink shadow-[0_8px_28px_hsl(var(--pn-food)/0.45)] disabled:opacity-50">
          {busy === "save" && <Loader2 className="h-5 w-5 animate-spin" />}{drafts.length ? `Kundalikka qo‘shish · ${fmt(total.kcal)} kkal` : "Avval taom tanlang"}
        </button>
      </div>
    </>
  );
}

export default function NutritionAddPage() {
  const [params] = useSearchParams();
  const meal = (MEAL_ORDER.includes(params.get("meal") as MealType) ? params.get("meal") : mealByHour(new Date().getHours())) as MealType;
  return <PnPage deep close fallback="/nutrition" title={`${MEAL_LABEL[meal]} qo‘shish`}><PnGate next="/nutrition/add"><Add /></PnGate></PnPage>;
}
