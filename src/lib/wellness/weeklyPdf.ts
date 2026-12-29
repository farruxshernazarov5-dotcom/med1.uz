import reportFontUrl from "dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url";
import { saveDeviceFiles } from "@/lib/deviceFiles";

export type WeeklyReport = { name: string; period: string; lines: [string, string][]; days: string[][]; workouts: string[][] };
const clean = (t: string) => t.replace(/[‘’ʻʼ`]/g, "'").replace(/\u00A0/g, " ");

/** Builds the report for the doctor and hands it to the system share sheet (app) or the browser download. */
export async function shareWeeklyReport(r: WeeklyReport): Promise<"shared" | "downloaded"> {
  const [{ jsPDF }, { default: autoTable }, font] = await Promise.all([import("jspdf"), import("jspdf-autotable"), fetch(reportFontUrl)]);
  if (!font.ok) throw new Error("PDF shriftini yuklab bo'lmadi");
  const bytes = new Uint8Array(await font.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.addFileToVFS("Wellness.ttf", btoa(binary));
  doc.addFont("Wellness.ttf", "wellness", "normal");
  doc.addFont("Wellness.ttf", "wellness", "bold");
  doc.setFont("wellness", "normal");
  doc.setFontSize(16); doc.setTextColor(11, 27, 58); doc.text("Med ALL — parhez va harakat hisoboti", 14, 18);
  doc.setFontSize(10); doc.setTextColor(70, 80, 95); doc.text(clean(`${r.name} · ${r.period}`), 14, 25);
  const table = (head: string[], body: string[][], startY: number) => {
    autoTable(doc, { startY, margin: { left: 14, right: 14 }, head: [head], body: body.map((row) => row.map(clean)), theme: "grid", styles: { font: "wellness", fontSize: 9, cellPadding: 2 }, headStyles: { fillColor: [14, 124, 107], font: "wellness" } });
    return (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  };
  let y = table(["Ko'rsatkich", "Qiymat"], r.lines, 31);
  if (r.days.length) y = table(["Kun", "kkal", "XE", "Tuz, g", "Qand, g", "Oqsil, g", "Suv, ml", "Vazn, kg", "Qand, mmol/l"], r.days, y);
  if (r.workouts.length) y = table(["Mashq", "Sana", "Davomiyligi", "O'rtacha puls", "Maks. puls", "kkal"], r.workouts, y);
  doc.setFontSize(8.5); doc.setTextColor(110, 120, 135);
  doc.text(doc.splitTextToSize("Hisobot bemorning o'zi kiritgan kundalik asosida tuzilgan. Kaloriya va tarkib taxminiy; hisobot tashxis emas va shifokor ko'rigini almashtirmaydi.", 180), 14, Math.min(y, 280));
  return saveDeviceFiles([{ blob: doc.output("blob"), filename: `medall-parhez-hisobot-${new Date().toISOString().slice(0, 10)}.pdf` }], "Parhez va harakat hisoboti");
}
