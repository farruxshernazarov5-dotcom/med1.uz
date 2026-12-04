import { useEffect, useId, useRef, useState } from "react";
import { FileImage, Images, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { beginExternalPicker, endExternalPicker } from "@/lib/appLock";
import { isNativeApp } from "@/lib/nativeApp";
import { isImageRadiologyFile, MAX_RADIOLOGY_IMAGES, validateRadiologyFile } from "@/lib/radiologyImages";
import { toast } from "@/hooks/use-toast";
import RadiologyCamera from "./RadiologyCamera";

function FileThumbnail({ file }: { file: File }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!isImageRadiologyFile(file)) return;
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return url ? <img src={url} alt={file.name} className="w-14 h-14 shrink-0 object-contain rounded bg-muted" /> : <FileImage className="w-14 h-14 shrink-0 text-primary" />;
}

export default function RadiologyImageUpload({ files, onChange, disabled = false, onPreview }: {
  files: File[]; onChange: (files: File[]) => void; disabled?: boolean; onPreview?: (file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [dragging, setDragging] = useState(false);
  const [pickingGallery, setPickingGallery] = useState(false);
  const native = isNativeApp();
  const add = (incoming: File[]) => {
    if (disabled) return;
    const accepted: File[] = [];
    for (const file of incoming) {
      const error = validateRadiologyFile(file);
      if (error) { toast({ title: file.name, description: error, variant: "destructive" }); continue; }
      if (![...files, ...accepted].some(f => f.name === file.name && f.size === file.size && f.lastModified === file.lastModified)) accepted.push(file);
    }
    if (files.length + accepted.length > MAX_RADIOLOGY_IMAGES) {
      toast({ title: "12 tagacha fayl tanlang", variant: "destructive" }); return;
    }
    onChange([...files, ...accepted]);
  };
  const pickNativeGallery = async () => {
    if (disabled || pickingGallery) return;
    const remaining = MAX_RADIOLOGY_IMAGES - files.length;
    if (remaining <= 0) {
      toast({ title: "12 tagacha fayl tanlang", variant: "destructive" });
      return;
    }
    setPickingGallery(true);
    beginExternalPicker();
    try {
      const { Camera, CameraSource, CameraResultType } = await import("@capacitor/camera");
      const picked: File[] = [];
      if (typeof Camera.pickImages === "function") {
        const res = await Camera.pickImages({ quality: 92, limit: remaining, correctOrientation: true });
        for (let idx = 0; idx < (res.photos?.length ?? 0); idx++) {
          const p = res.photos[idx];
          if (!p?.webPath) continue;
          const blob = await (await fetch(p.webPath)).blob();
          const ext = p.format === "png" ? "png" : "jpg";
          const mime = p.format === "png" ? "image/png" : "image/jpeg";
          picked.push(new File([blob], `gallery-${Date.now()}-${idx + 1}.${ext}`, { type: blob.type || mime }));
        }
      } else {
        const photo = await Camera.getPhoto({
          source: CameraSource.Photos,
          resultType: CameraResultType.Uri,
          quality: 92,
          correctOrientation: true,
        });
        if (photo.webPath) {
          const blob = await (await fetch(photo.webPath)).blob();
          picked.push(new File([blob], `gallery-${Date.now()}.jpg`, { type: blob.type || "image/jpeg" }));
        }
      }
      if (picked.length) add(picked);
    } catch (e) {
      if (!/cancel/i.test(String(e))) {
        toast({ title: "Galereya ochilmadi", description: "Fayl tanlash tugmasi orqali urinib ko'ring.", variant: "destructive" });
      }
    } finally {
      endExternalPicker();
      setPickingGallery(false);
    }
  };
  return (
    <div className="space-y-3">
      <div className={`border-2 border-dashed rounded-lg p-4 ${dragging ? "border-primary bg-primary/5" : "border-border"}`}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); add(Array.from(e.dataTransfer.files)); }}>
        <div className="flex flex-wrap items-center gap-2">
          {native && (
            <Button type="button" variant="outline" size="sm" disabled={disabled || pickingGallery} onClick={() => void pickNativeGallery()}>
              {pickingGallery ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Images className="w-4 h-4 mr-1.5" />}
              Galereya
            </Button>
          )}
          <label
            htmlFor={inputId}
            onClick={() => { if (!disabled) beginExternalPicker(); }}
            className={`inline-flex items-center justify-center rounded-md border border-input bg-background px-3 py-2 text-sm font-medium ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground ${disabled ? "pointer-events-none opacity-50" : "cursor-pointer"}`}
          >
            <Upload className="w-4 h-4 mr-2" /> {files.length ? "Tasvir / PDF qo'shish" : "Tasvirlar tanlash"}
          </label>
          {!disabled && <RadiologyCamera onCapture={file => add([file])} />}
          <span className="text-xs text-muted-foreground">{files.length}/12 · JPG, PNG, WebP, PDF · 10 MB/fayl</span>
        </div>
        <input id={inputId} ref={input} type="file" multiple accept="image/*,application/pdf,.pdf,.jpg,.jpeg,.png,.webp" className="sr-only" disabled={disabled}
          onChange={e => { endExternalPicker(); add(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      </div>
      {files.length > 0 && <ul className="grid gap-2 sm:grid-cols-2">
        {files.map((file, i) => <li key={`${file.name}-${file.lastModified}`} className="flex items-center gap-2 min-w-0 border border-border rounded-lg p-2">
          {onPreview && isImageRadiologyFile(file) ? <Button type="button" variant="ghost" className="p-0 h-14 w-14 shrink-0" aria-label={`${file.name} ko'rish`} onClick={() => onPreview(file)}><FileThumbnail file={file} /></Button> : <FileThumbnail file={file} />}
          <div className="min-w-0 flex-1"><p className="text-sm truncate">{i + 1}. {file.name}</p><p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p></div>
          <Button type="button" variant="ghost" size="icon" disabled={disabled} aria-label={`${file.name} o'chirish`} onClick={() => onChange(files.filter((_, index) => index !== i))}><X className="w-4 h-4" /></Button>
        </li>)}
      </ul>}
    </div>
  );
}