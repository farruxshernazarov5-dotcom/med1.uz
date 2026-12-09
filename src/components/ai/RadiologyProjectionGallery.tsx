import { useState } from "react";
import { Button } from "@/components/ui/button";
import RadiologyImageWithFindings from "@/components/ai/RadiologyImageWithFindings";
import type { RadiologyFinding } from "@/lib/radiologyFindings";
import { findingsForImage } from "@/lib/radiologyFindings";

export default function RadiologyProjectionGallery({ images, findings = [] }: { images: string[]; findings?: RadiologyFinding[] }) {
  const [selected, setSelected] = useState(0);
  if (!images.length) return null;
  const markerCount = findingsForImage(findings, selected).length;
  return <section className="space-y-2" aria-label="Tahlil qilingan tasvirlar">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-semibold">Tekshirilgan tasvirlar · {images.length}</h3>
      {markerCount > 0 && <span className="text-xs font-medium text-secondary">AI taxminiy o‘choqlar: {markerCount}</span>}
    </div>
    <div className="flex h-72 items-center justify-center rounded-lg bg-muted">
      <RadiologyImageWithFindings src={images[selected] ?? images[0]} alt={`Tekshirilgan proyeksiya ${selected + 1}`} imageIndex={selected} findings={findings} imageClassName="max-h-72" />
    </div>
    {images.length > 1 && <div className="flex gap-2 overflow-x-auto pb-2">
      {images.map((image, i) => <Button key={i} variant={selected === i ? "default" : "outline"} className="h-auto p-1 shrink-0" aria-label={`Proyeksiya ${i + 1}`} onClick={() => setSelected(i)}><img src={image} alt={`Proyeksiya ${i + 1}`} className="w-14 h-14 object-contain rounded" /></Button>)}
    </div>}
    {markerCount > 0 && <p className="text-xs text-muted-foreground">Ramkalar AI ko‘rsatgan taxminiy joylashuv; aniq segmentatsiya yoki yakuniy tashxis emas.</p>}
  </section>;
}
