import RadiologySubmodulePage from "@/components/ai/RadiologySubmodulePage";

export default function AIRadiologyChestCTPage() {
  return (
    <RadiologySubmodulePage
      functionName="ai-radiology-chest-ct"
      serviceId="ai-radiology-chest-ct"
      chestCtWorkstation
      title="AI Radiologiya · Ko'krak KT"
      subtitle="ThoraxScan AI · 8 bosqich · KT / HRCT / KT angiografiya"
      description="O'pka parenximasi, mediastinum, yurak, aorta va koronar tomirlar bo'yicha KT tahlili. Nodul, ILD, PE, aorta anevrizmasi va mediastinal massalarni aniqlashga yordam beradi."
      gradient="from-blue-600 to-indigo-700"
      allowedScanTypes={["ct"]}
      defaultScan="ct"
      bodyParts={["To‘liq ko‘krak qafasi", "O'pka parenximasi", "Plevra va bo‘shliqlar", "Traxeya va bronxlar", "Mediastinum", "Yurak-tomirlar", "Koronar tomirlar", "Aorta", "Limfa tugunlari", "Suyak va diafragma"]}
      clinicalPlaceholder="Kontrast bilanmi? Klinik shubha (PE, o'sma, ILD) va h.k."
    />
  );
}
