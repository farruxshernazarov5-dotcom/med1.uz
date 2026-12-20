export const legalStatus: Record<string, string> = { pending: "Tekshiruv kutilmoqda", hidden: "Profil yashirildi", rejected: "Talab rad etildi", restored: "Profil qayta ochildi", resolved: "Ko‘rib chiqildi" };
export const legalKinds: Record<string, string> = { remove: "Profilni olib tashlash", correct: "Ma’lumotni tuzatish", claim: "Bu mening profilim" };
export function legalRequestError(name: string, contact: string, reason: string) {
  if (name.trim().length < 2 || name.trim().length > 120) return "Ism-familiyangizni kiriting (2–120 belgi).";
  if (contact.trim().length < 5 || contact.trim().length > 160) return "Aloqa uchun telefon yoki e-mail kiriting (5–160 belgi).";
  if (reason.trim().length < 10 || reason.trim().length > 2000) return "Talabni kamida 10 belgi bilan tushuntiring (ko‘pi bilan 2000).";
  return "";
}
