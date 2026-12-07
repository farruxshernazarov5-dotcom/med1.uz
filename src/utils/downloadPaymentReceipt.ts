import jsPDF from "jspdf";
import QRCode from "qrcode";
import { generateStampDataUrl } from "./generatePaymentStamp";
import logoUrl from "@/assets/logo.webp";
import { getPaymentStatusMeta } from "@/lib/paymentStatus";
import { saveDeviceFiles } from "@/lib/deviceFiles";

export type ReceiptFormat = "a4" | "thermal" | "both";

export interface PaymentReceiptData {
  paymentId: string;
  amount: number;
  currency: string;
  purpose: string;
  purposeLabel: string;
  provider: string;
  status?: string | null;
  referenceId?: string | null;
  paidAt: Date;
  payerName?: string;
  payerEmail?: string;
  serviceName?: string;
  validFrom?: Date;
  validUntil?: Date;
  planName?: string;
  billingCycle?: "monthly" | "yearly" | "one_time" | string;
  /** PDF format: "a4" (standart), "thermal" (80mm chek) yoki "both" (ikkalasi) */
  format?: ReceiptFormat;
  /** Existing invoice verification page; platform payments use the default UUID check. */
  verifyUrl?: string;
}

// Med1.uz brend rangi
const COLORS = {
  primary: [10, 37, 64] as [number, number, number],
  accent: [47, 128, 237] as [number, number, number],
  purple: [123, 97, 255] as [number, number, number],
  text: [30, 41, 59] as [number, number, number],
  muted: [100, 116, 139] as [number, number, number],
  bg: [248, 250, 252] as [number, number, number],
  bgSoft: [240, 247, 255] as [number, number, number],
  border: [226, 232, 240] as [number, number, number],
  green: [34, 197, 94] as [number, number, number],
  greenSoft: [220, 252, 231] as [number, number, number],
  amber: [217, 119, 6] as [number, number, number],
  amberSoft: [254, 243, 199] as [number, number, number],
  red: [220, 38, 38] as [number, number, number],
  redSoft: [254, 226, 226] as [number, number, number],
};

const SLOGAN = "Sog'lig'ingiz — bizning ustuvor vazifamiz";
const PHONES = "+998 99 214-41-03  •  +998 77 000-04-98";
const COMPANY_LINE = "MED-ALL AI SYSTEM MChJ  •  Samarqand  •  STIR: 312972027";
const CONTACT_LINE = `med1.uz  •  info@med1.uz  •  ${PHONES}`;

let _logoCache: string | null = null;
async function getLogoDataUrl(): Promise<string | null> {
  if (_logoCache) return _logoCache;
  try {
    const res = await fetch(logoUrl);
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        _logoCache = reader.result as string;
        resolve(_logoCache);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function buildReceiptNumber(paymentId: string, paidAt: Date): string {
  const year = paidAt.getFullYear();
  const digits = paymentId.replace(/[^0-9]/g, "").slice(0, 6).padStart(6, "0");
  const fallback = paymentId.slice(-6).split("").map(c => c.charCodeAt(0) % 10).join("");
  return `CHK-${year}-${digits || fallback}`;
}

function fmtMoney(n: number, currency: string): string {
  return `${Number(n).toLocaleString("uz-UZ")} ${currency === "UZS" ? "so'm" : currency}`;
}

const cycleLabel: Record<string, string> = {
  monthly: "Oylik obuna",
  yearly: "Yillik obuna",
  one_time: "Bir martalik to'lov",
};

// =====================================================================
// A4 LAYOUT
// =====================================================================
async function renderA4(doc: jsPDF, data: PaymentReceiptData) {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 15;

  const receiptNumber = buildReceiptNumber(data.paymentId, data.paidAt);
  const microId = data.paymentId.slice(-6).toUpperCase();
  const logoData = await getLogoDataUrl();

  // Tashqi ramka
  doc.setDrawColor(...COLORS.accent);
  doc.setLineWidth(0.4);
  doc.roundedRect(8, 8, pageW - 16, pageH - 16, 3, 3, "S");

  // HEADER
  doc.setFillColor(...COLORS.primary);
  doc.rect(8, 8, pageW - 16, 38, "F");
  doc.setFillColor(...COLORS.accent);
  doc.rect(8, 44, pageW - 16, 2, "F");

  if (logoData) {
    const logoSize = 22;
    doc.setFillColor(255, 255, 255);
    doc.circle(margin + logoSize / 2, 14 + logoSize / 2, logoSize / 2 + 1, "F");
    doc.addImage(logoData, "PNG", margin, 14, logoSize, logoSize);
  }

  const textX = margin + (logoData ? 28 : 0);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("Med1.uz", textX, 22);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(180, 215, 255);
  doc.text(SLOGAN, textX, 28);
  doc.setTextColor(220, 230, 245);
  doc.setFontSize(7.5);
  doc.text(COMPANY_LINE, textX, 33.5);
  doc.text(CONTACT_LINE, textX, 38);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  // Receipt identity has a separate band; never shares the company header.
  doc.setTextColor(...COLORS.primary);
  doc.text("ELEKTRON KVITANSIYA", pageW - margin, 52, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(receiptNumber, margin, 52);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(180, 215, 255);
  doc.text(data.paidAt.toLocaleString("uz-UZ"), pageW - margin, 58, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  // Company logo and contact text remain exclusively inside the top header.

  // STATUS BADGE (Muvaffaqiyatli / Kutilmoqda / Bekor qilingan)
  const statusMeta = getPaymentStatusMeta(data.status ?? "paid");
  const badgeBg =
    statusMeta.key === "paid" ? COLORS.greenSoft : statusMeta.key === "cancelled" ? COLORS.redSoft : COLORS.amberSoft;
  const badgeFg =
    statusMeta.key === "paid" ? COLORS.green : statusMeta.key === "cancelled" ? COLORS.red : COLORS.amber;
  let y = 64;
  doc.setFillColor(...badgeBg);
  doc.setDrawColor(...badgeFg);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, y, pageW - margin * 2, 14, 2, 2, "FD");
  doc.setTextColor(...badgeFg);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(statusMeta.receiptBanner, pageW / 2, y + 9, { align: "center" });

  // SUMMA KARTASI
  y += 22;
  doc.setFillColor(...COLORS.bgSoft);
  doc.setDrawColor(...COLORS.accent);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, pageW - margin * 2, 28, 2, 2, "FD");

  doc.setTextColor(...COLORS.muted);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text("TO'LOV SUMMASI", margin + 5, y + 8);
  doc.setTextColor(...COLORS.primary);
  doc.setFont("helvetica", "bold");
  // Summa shriftini matn uzunligiga moslab kichraytiramiz
  const amountText = fmtMoney(data.amount, data.currency);
  const halfW = (pageW - margin * 2) / 2 - 10;
  let amountSize = 24;
  doc.setFontSize(amountSize);
  while (amountSize > 12 && doc.getTextWidth(amountText) > halfW) {
    amountSize -= 1;
    doc.setFontSize(amountSize);
  }
  doc.text(amountText, margin + 5, y + 21);

  doc.setTextColor(...COLORS.muted);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text("TO'LOV TIZIMI", pageW - margin - 5, y + 8, { align: "right" });
  doc.setTextColor(...COLORS.accent);
  doc.setFont("helvetica", "bold");
  // Provider matnini sig'dirish uchun avtomatik shrift
  const providerText =
    data.provider.toLowerCase() === "uzum_nasiya"
      ? "UZUM NASIYA"
      : data.provider.toLowerCase() === "uzum"
      ? "UZUM BANK"
      : data.provider.toLowerCase() === "paynet"
        ? "PAYNET"
        : data.provider.toUpperCase();
  let providerSize = 14;
  doc.setFontSize(providerSize);
  while (providerSize > 8 && doc.getTextWidth(providerText) > halfW) {
    providerSize -= 1;
    doc.setFontSize(providerSize);
  }
  doc.text(providerText, pageW - margin - 5, y + 21, { align: "right" });

  // TAFSILOTLAR
  y += 36;
  doc.setTextColor(...COLORS.primary);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("TRANZAKSIYA TAFSILOTLARI", margin, y);
  y += 4;
  doc.setDrawColor(...COLORS.accent);
  doc.setLineWidth(0.5);
  doc.line(margin, y, margin + 60, y);
  y += 6;

  // Uzun matnni belgilab break qilish (uzluksiz ID/email uchun)
  const softBreak = (s: string, every = 32): string =>
    s.replace(new RegExp(`(\\S{${every}})`, "g"), "$1\u200B");

  const drawRow = (label: string, value: string, opts?: { bold?: boolean; mono?: boolean }) => {
    doc.setTextColor(...COLORS.muted);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text(label, margin, y);
    doc.setTextColor(...COLORS.text);
    doc.setFont("helvetica", opts?.bold ? "bold" : "normal");
    // Mono qiymat (ID, email, reference) uchun kichikroq shrift
    const fontSize = opts?.mono ? 8.5 : 10;
    doc.setFontSize(fontSize);
    const safeValue = opts?.mono ? softBreak(value, 28) : value;
    const valLines = doc.splitTextToSize(safeValue, 115);
    doc.text(valLines, pageW - margin, y, { align: "right" });
    y += Math.max(5, valLines.length * (opts?.mono ? 4 : 4.5));
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.15);
    doc.line(margin, y - 1, pageW - margin, y - 1);
    y += 2;
  };

  if (data.serviceName) drawRow("Xizmat nomi", data.serviceName, { bold: true });
  drawRow("To'lov maqsadi", data.purposeLabel);
  drawRow("To'lov holati", statusMeta.label, { bold: true });
  if (data.planName) drawRow("Tarif rejasi", data.planName);
  if (data.billingCycle) drawRow("To'lov turi", cycleLabel[data.billingCycle] || data.billingCycle);
  drawRow("To'langan sana va vaqt", data.paidAt.toLocaleString("uz-UZ"));
  drawRow("Tranzaksiya identifikatori", data.paymentId, { mono: true });
  if (data.referenceId) drawRow("Provider reference", data.referenceId, { mono: true });
  if (data.payerName) drawRow("To'lovchi", data.payerName);
  if (data.payerEmail) drawRow("Email", data.payerEmail, { mono: true });

  // OBUNA MUDDATI
  if (data.validFrom || data.validUntil) {
    y += 4;
    doc.setFillColor(...COLORS.bgSoft);
    doc.setDrawColor(...COLORS.purple);
    doc.setLineWidth(0.4);
    doc.roundedRect(margin, y, pageW - margin * 2, 22, 2, 2, "FD");
    doc.setTextColor(...COLORS.purple);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("⏱  OBUNA AMAL QILISH MUDDATI", margin + 5, y + 7);
    const from = data.validFrom ? data.validFrom.toLocaleDateString("uz-UZ", { day: "2-digit", month: "long", year: "numeric" }) : "—";
    const until = data.validUntil ? data.validUntil.toLocaleDateString("uz-UZ", { day: "2-digit", month: "long", year: "numeric" }) : "—";
    doc.setTextColor(...COLORS.muted);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text("Boshlanish:", margin + 5, y + 14);
    doc.text("Tugash:", pageW / 2 + 5, y + 14);
    doc.setTextColor(...COLORS.primary);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(from, margin + 5, y + 19);
    doc.text(until, pageW / 2 + 5, y + 19);
    if (data.validUntil) {
      const days = Math.max(0, Math.ceil((data.validUntil.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
      doc.setTextColor(...COLORS.green);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text(`✓  Qolgan: ${days} kun`, pageW - margin - 5, y + 19, { align: "right" });
    }
    y += 26;
  }

  // QR — footer ustida joylashishini ta'minlash uchun chegara qo'yamiz
  y += 8;
  const qrBlockHeight = 48;
  const footerTop = pageH - 22 - 8; // footer chizig'i + 1mm bo'sh joy
  const maxQrY = footerTop - qrBlockHeight - 2;
  if (y > maxQrY) { doc.addPage(); y = 20; }
  const verifyUrl = data.verifyUrl ?? `https://med1.uz/verify?payment_id=${data.paymentId}`;
  try {
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      margin: 1, width: 240,
      color: { dark: "#0A2540", light: "#FFFFFF" },
    });
    doc.setDrawColor(...COLORS.accent);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin - 1, y - 1, 40, 40, 1, 1, "S");
    doc.addImage(qrDataUrl, "PNG", margin, y, 38, 38);
    doc.setTextColor(...COLORS.primary);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text("ONLAYN TASDIQLASH", margin + 44, y + 6);
    doc.setTextColor(...COLORS.muted);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text("QR kodni skanerlang yoki quyidagi", margin + 44, y + 13);
    doc.text("havolaga o'ting:", margin + 44, y + 17.5);
    doc.setTextColor(...COLORS.accent);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    // Uzun URL'ni 2 qatorga sig'dirish uchun softBreak + wrap
    const urlSafe = verifyUrl.replace(/(\S{40})/g, "$1\u200B");
    const urlLines = doc.splitTextToSize(urlSafe, 75);
    doc.text(urlLines.slice(0, 2), margin + 44, y + 23);
    doc.setTextColor(...COLORS.muted);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7);
    doc.text("Med1.uz elektron kvitansiyasi", margin + 44, y + 36);
  } catch (e) {
    console.warn("QR generation failed", e);
  }

  // MUHR
  try {
    const stampPng = await generateStampDataUrl(
      { receiptNumber, paidAt: data.paidAt, microId, amount: data.amount }, 560
    );
    const stampSize = 42;
    const stampX = pageW - margin - stampSize;
    const stampY = y;
    doc.addImage(stampPng, "PNG", stampX, stampY, stampSize, stampSize);
  } catch (e) {
    console.warn("Stamp generation failed", e);
  }

  // FOOTER
  const footerY = pageH - 22;
  doc.setFillColor(...COLORS.accent);
  doc.rect(8, footerY - 8, pageW - 16, 1, "F");
  doc.setFillColor(...COLORS.primary);
  doc.rect(8, footerY - 7, pageW - 16, 15, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("med1.uz/dashboard — AI shifokor, e-retsept, tahlillar va onlayn navbat",
    pageW / 2, footerY - 2, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(180, 215, 255);
  doc.text("MED-ALL AI SYSTEM MChJ tomonidan elektron tarzda yaratilgan • Yuridik kuchga ega",
    pageW / 2, footerY + 2, { align: "center" });
  doc.text(`Hujjat ID: ${data.paymentId}  •  ${PHONES}  •  med1.uz`,
    pageW / 2, footerY + 6, { align: "center" });
}

// =====================================================================
// THERMAL (80mm) LAYOUT — kichik chek
// Avtomatik balandlik: kontentga qarab dinamik o'sadi
// =====================================================================
async function drawThermalContent(doc: jsPDF, data: PaymentReceiptData, logoData: string | null,
  receiptNumber: string, microId: string, qrDataUrl: string | null, stampPng: string | null): Promise<number> {
  const W = 80;
  const M = 4;
  const innerW = W - M * 2;
  let y = M + 2;

  // LOGO + brend
  if (logoData) {
    const sz = 14;
    doc.addImage(logoData, "PNG", (W - sz) / 2, y, sz, sz);
    y += sz + 5;
  }
  doc.setTextColor(...COLORS.primary);
  doc.setFont("helvetica", "bold"); doc.setFontSize(14);
  doc.text("Med1.uz", W / 2, y, { align: "center" }); y += 4;
  doc.setFont("helvetica", "normal"); doc.setFontSize(6.5); doc.setTextColor(...COLORS.muted);
  const sloganLines = doc.splitTextToSize(SLOGAN, innerW);
  doc.text(sloganLines, W / 2, y, { align: "center" });
  y += sloganLines.length * 3 + 1;
  doc.setFontSize(6);
  doc.text("MED-ALL AI SYSTEM MChJ", W / 2, y, { align: "center" }); y += 2.8;
  doc.text("STIR: 312972027  •  Samarqand", W / 2, y, { align: "center" }); y += 2.8;
  doc.text(PHONES, W / 2, y, { align: "center" }); y += 2.8;
  doc.text("med1.uz  •  info@med1.uz", W / 2, y, { align: "center" }); y += 4;

  // Ajratuvchi
  doc.setDrawColor(...COLORS.border); doc.setLineDashPattern([0.6, 0.6], 0);
  doc.line(M, y, W - M, y); doc.setLineDashPattern([], 0); y += 3.5;

  doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(...COLORS.primary);
  doc.text("ELEKTRON KVITANSIYA", W / 2, y, { align: "center" }); y += 4;
  doc.setFontSize(10);
  doc.text(receiptNumber, W / 2, y, { align: "center" }); y += 4;
  doc.setFont("helvetica", "normal"); doc.setFontSize(7); doc.setTextColor(...COLORS.muted);
  doc.text(data.paidAt.toLocaleString("uz-UZ"), W / 2, y, { align: "center" }); y += 4;

  // STATUS
  const statusMeta = getPaymentStatusMeta(data.status ?? "paid");
  const badgeBg =
    statusMeta.key === "paid" ? COLORS.greenSoft : statusMeta.key === "cancelled" ? COLORS.redSoft : COLORS.amberSoft;
  const badgeFg =
    statusMeta.key === "paid" ? COLORS.green : statusMeta.key === "cancelled" ? COLORS.red : COLORS.amber;
  doc.setFillColor(...badgeBg); doc.setDrawColor(...badgeFg); doc.setLineWidth(0.3);
  doc.roundedRect(M, y, innerW, 7, 1.5, 1.5, "FD");
  doc.setTextColor(...badgeFg); doc.setFont("helvetica", "bold"); doc.setFontSize(8);
  doc.text(statusMeta.thermalBanner, W / 2, y + 4.7, { align: "center" }); y += 10;

  // SUMMA
  doc.setTextColor(...COLORS.muted); doc.setFont("helvetica", "normal"); doc.setFontSize(7);
  doc.text("TO'LOV SUMMASI", W / 2, y, { align: "center" }); y += 4.5;
  doc.setTextColor(...COLORS.primary); doc.setFont("helvetica", "bold"); doc.setFontSize(15);
  doc.text(fmtMoney(data.amount, data.currency), W / 2, y, { align: "center" }); y += 5;
  doc.setTextColor(...COLORS.accent); doc.setFontSize(9);
  doc.text(
    data.provider.toLowerCase() === "uzum_nasiya" ? "UZUM NASIYA" : data.provider.toLowerCase() === "uzum" ? "UZUM BANK" : data.provider.toLowerCase() === "paynet" ? "PAYNET" : data.provider.toUpperCase(),
    W / 2,
    y,
    { align: "center" },
  ); y += 4;

  doc.setDrawColor(...COLORS.border); doc.setLineDashPattern([0.6, 0.6], 0);
  doc.line(M, y, W - M, y); doc.setLineDashPattern([], 0); y += 3;

  // ROWS
  const row = (label: string, value: string) => {
    doc.setFont("helvetica", "normal"); doc.setFontSize(6.8); doc.setTextColor(...COLORS.muted);
    doc.text(label, M, y);
    doc.setFont("helvetica", "bold"); doc.setFontSize(7.2); doc.setTextColor(...COLORS.text);
    const lines = doc.splitTextToSize(value, innerW - 22);
    doc.text(lines, W - M, y, { align: "right" });
    y += Math.max(3.5, lines.length * 3.2) + 1;
  };

  if (data.serviceName) row("Xizmat", data.serviceName);
  row("Maqsad", data.purposeLabel);
  row("Holat", statusMeta.label);
  if (data.planName) row("Tarif", data.planName);
  if (data.billingCycle) row("Turi", cycleLabel[data.billingCycle] || data.billingCycle);
  row("Sana", data.paidAt.toLocaleString("uz-UZ"));
  row("ID", data.paymentId);
  if (data.referenceId) row("Ref", String(data.referenceId));
  if (data.payerName) row("To'lovchi", data.payerName);
  if (data.payerEmail) row("Email", data.payerEmail);

  // OBUNA
  if (data.validFrom || data.validUntil) {
    y += 1.5;
    doc.setDrawColor(...COLORS.purple); doc.setLineWidth(0.3);
    doc.roundedRect(M, y, innerW, 14, 1, 1, "S");
    doc.setTextColor(...COLORS.purple); doc.setFont("helvetica", "bold"); doc.setFontSize(7);
    doc.text("OBUNA MUDDATI", W / 2, y + 3.5, { align: "center" });
    const from = data.validFrom ? data.validFrom.toLocaleDateString("uz-UZ") : "—";
    const until = data.validUntil ? data.validUntil.toLocaleDateString("uz-UZ") : "—";
    doc.setFont("helvetica", "normal"); doc.setFontSize(6.8); doc.setTextColor(...COLORS.text);
    doc.text(`${from}  →  ${until}`, W / 2, y + 7.5, { align: "center" });
    if (data.validUntil) {
      const days = Math.max(0, Math.ceil((data.validUntil.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
      doc.setTextColor(...COLORS.green); doc.setFont("helvetica", "bold"); doc.setFontSize(7);
      doc.text(`Qolgan: ${days} kun`, W / 2, y + 11.5, { align: "center" });
    }
    y += 16;
  }

  doc.setDrawColor(...COLORS.border); doc.setLineDashPattern([0.6, 0.6], 0);
  doc.line(M, y, W - M, y); doc.setLineDashPattern([], 0); y += 3;

  // QR
  if (qrDataUrl) {
    const qrSize = 28;
    doc.addImage(qrDataUrl, "PNG", (W - qrSize) / 2, y, qrSize, qrSize);
    y += qrSize + 2;
    doc.setTextColor(...COLORS.muted); doc.setFont("helvetica", "normal"); doc.setFontSize(6);
    doc.text("QR orqali tasdiqlang:", W / 2, y, { align: "center" }); y += 2.8;
    doc.setTextColor(...COLORS.accent); doc.setFont("helvetica", "bold"); doc.setFontSize(6);
    const verifyUrl = data.verifyUrl ?? `https://med1.uz/verify?payment_id=${data.paymentId}`;
    const urlLines = doc.splitTextToSize(verifyUrl, innerW);
    doc.text(urlLines, W / 2, y, { align: "center" });
    y += urlLines.length * 2.6 + 2;
  }

  // MUHR
  if (stampPng) {
    const sz = 32;
    doc.addImage(stampPng, "PNG", (W - sz) / 2, y, sz, sz);
    y += sz + 2;
  }

  // Footer
  doc.setDrawColor(...COLORS.border); doc.setLineDashPattern([0.6, 0.6], 0);
  doc.line(M, y, W - M, y); doc.setLineDashPattern([], 0); y += 3;
  doc.setTextColor(...COLORS.primary); doc.setFont("helvetica", "bold"); doc.setFontSize(7);
  doc.text("Rahmat! Sog'lik tilaymiz", W / 2, y, { align: "center" }); y += 3.5;
  doc.setTextColor(...COLORS.muted); doc.setFont("helvetica", "normal"); doc.setFontSize(5.8);
  doc.text("med1.uz/dashboard — AI shifokor, e-retsept", W / 2, y, { align: "center" }); y += 2.5;
  doc.text("Elektron hujjat • Yuridik kuchga ega (Qonun 562)", W / 2, y, { align: "center" }); y += 2.5;
  doc.text(PHONES, W / 2, y, { align: "center" }); y += 2;

  return y + M; // bottom padding
}

async function renderThermal(data: PaymentReceiptData): Promise<jsPDF> {
  const W = 80;
  const receiptNumber = buildReceiptNumber(data.paymentId, data.paidAt);
  const microId = data.paymentId.slice(-6).toUpperCase();
  const logoData = await getLogoDataUrl();

  // Resurslarni oldindan yuklab olamiz (har ikki render uchun)
  let qrDataUrl: string | null = null;
  try {
    qrDataUrl = await QRCode.toDataURL(data.verifyUrl ?? `https://med1.uz/verify?payment_id=${data.paymentId}`, {
      margin: 1, width: 240, color: { dark: "#0A2540", light: "#FFFFFF" },
    });
  } catch {}
  let stampPng: string | null = null;
  try {
    stampPng = await generateStampDataUrl(
      { receiptNumber, paidAt: data.paidAt, microId, amount: data.amount }, 400
    );
  } catch {}

  // 1-bosqich: o'lchov uchun katta qog'oz, kontent balandligini olamiz
  const measureDoc = new jsPDF({ unit: "mm", format: [W, 400] });
  const contentH = await drawThermalContent(measureDoc, data, logoData, receiptNumber, microId, qrDataUrl, stampPng);

  // 2-bosqich: aniq balandlik bilan haqiqiy qog'oz
  const finalDoc = new jsPDF({ unit: "mm", format: [W, contentH] });
  await drawThermalContent(finalDoc, data, logoData, receiptNumber, microId, qrDataUrl, stampPng);

  return finalDoc;
}

// =====================================================================
// PUBLIC API
// =====================================================================
export async function downloadPaymentReceipt(data: PaymentReceiptData): Promise<void> {
  const format: ReceiptFormat = data.format ?? "a4";
  const receiptNumber = buildReceiptNumber(data.paymentId, data.paidAt);

  const files: { blob: Blob; filename: string }[] = [];
  if (format === "a4" || format === "both") {
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    await renderA4(doc, data);
    files.push({ blob: doc.output("blob"), filename: `${receiptNumber}_A4.pdf` });
  }

  if (format === "thermal" || format === "both") {
    const doc = await renderThermal(data);
    files.push({ blob: doc.output("blob"), filename: `${receiptNumber}_chek_80mm.pdf` });
  }

  await saveDeviceFiles(files, "MED ALL to‘lov cheki");
}
