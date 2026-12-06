import RadiologySubmodulePage from "@/components/ai/RadiologySubmodulePage";

export default function AIRadiologyAbdomenPage() {
  return (
    <RadiologySubmodulePage
      functionName="ai-radiology-abdomen"
      serviceId="ai-radiology-abdomen"
      abdomenWorkstation
      title="AI Radiologiya · Qorin bo'shlig'i"
      subtitle="AbdomenScan AI · 8 bosqich · KT / MRT / Rentgen"
      description="Jigar, o't pufagi, oshqozon osti bezi, taloq, buyraklar va ichaklar bo'yicha AI tahlil. Tosh, kista, o'sma, appenditsit va divertikulitni aniqlashga yordam beradi."
      gradient="from-emerald-600 to-teal-700"
      allowedScanTypes={["ct", "mri", "xray"]}
      defaultScan="ct"
      bodyParts={["To‘liq qorin bo‘shlig‘i", "Qorin devori va tomirlar", "Jigar", "O't pufagi + yo'llari", "OOB (pankreas)", "Taloq", "Buyraklar", "Ichaklar", "Appendiks", "Mezenteriya"]}
      clinicalPlaceholder="Og'riq lokalizatsiyasi, laboratoriya (bilirubin, amilaza), simptomlar va h.k."
    />
  );
}
