import type { ReactNode } from "react";
import type { RadiologyFinding } from "@/lib/radiologyFindings";
import { findingsForImage } from "@/lib/radiologyFindings";
import { cn } from "@/lib/utils";

interface Props {
  src: string;
  alt: string;
  imageIndex: number;
  findings?: RadiologyFinding[];
  showFindings?: boolean;
  imageClassName?: string;
  children?: ReactNode;
}

/** The wrapper shrinks to the rendered image, so boxes do not drift into object-fit letterboxing. */
export default function RadiologyImageWithFindings({ src, alt, imageIndex, findings = [], showFindings = true, imageClassName, children }: Props) {
  const marked = showFindings ? findingsForImage(findings, imageIndex) : [];
  return (
    <div className="relative inline-block max-h-full max-w-full" data-testid="radiology-image-with-findings">
      <img src={src} alt={alt} className={cn("block max-h-full max-w-full object-contain", imageClassName)} draggable={false} />
      {children}
      {marked.map((finding, index) => {
        const region = finding.region!;
        const tone = finding.severity === "severe" ? "border-destructive bg-destructive/10" : finding.severity === "moderate" ? "border-secondary bg-secondary/10" : "border-primary bg-primary/10";
        return (
          <div
            key={`${finding.location}-${index}`}
            className={cn("pointer-events-none absolute rounded-md border-2", tone)}
            style={{ left: `${region.x * 100}%`, top: `${region.y * 100}%`, width: `${region.width * 100}%`, height: `${region.height * 100}%` }}
            aria-label={`AI taxminiy o‘choq ${index + 1}: ${finding.location}`}
            data-testid="radiology-finding-marker"
          >
            <span className="absolute left-0 top-0 max-w-48 truncate rounded-br-md bg-background/95 px-1.5 py-0.5 text-[10px] font-semibold text-foreground shadow-sm">
              O‘choq {index + 1}
            </span>
          </div>
        );
      })}
    </div>
  );
}
