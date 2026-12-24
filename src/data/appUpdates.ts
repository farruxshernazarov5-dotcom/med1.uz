export interface AppUpdateItem {
  title: string;
  text: string;
  path: string;
}

/** Single product-release catalogue used by the mobile NEW dialog and /news. */
export const APP_RELEASE = {
  version: '2026.12.17',
  releasedAt: '2026-12-17',
  newsId: 'med-all-release-2026-12-15',
  items: [
    { title: 'Bosh ekran vidjeti', text: 'Android bosh ekraniga Med ALL vidjetini qo‘shing: salomatlik bali, keyingi dori vaqti va bugungi qabul vaqti ko‘rinadi. “Ichdim” tugmasi ilovani ochmasdan belgilaydi. Maxfiylik uchun dori va shifokor nomlari ko‘rsatilmaydi. Yangi Android versiyasi talab qilinadi.', path: '/mobile-appointments?panel=reminders' },
    { title: 'Uyqu indeksi', text: 'Smart soat yoki braslet ulansa, uyqu davomiyligi, samaradorligi, fazalari va tungi puls asosida 100 ballik indeks avtomatik hisoblanadi. Soat bo‘lmasa, kechagi uyquni qo‘lda kiritish mumkin. Indeks tashxis emas.', path: '/sleep' },
    { title: 'Qo‘ng‘iroq paytida qulf', text: 'Telefon jiringlaganda yoki telefon/video qo‘ng‘iroq davom etayotganda ilova qizil ekran bilan qulflanadi va qo‘ng‘iroq tugagach o‘zi ochiladi. Oddiy chiqib-kirishda ekran endi miltillamaydi. Yangi Android versiyasi talab qilinadi.', path: '/mobile-profile?section=security' },
    { title: 'Qaytganda bosh sahifa', text: 'Ilovadan chiqib qayta kirganda bosh sahifa ochiladi. To‘lov, kirish, kamera, yozilayotgan xabar va bildirishnoma orqali ochilgan sahifa saqlanadi.', path: '/' },
    { title: 'To‘liq salomatlik spidometri', text: 'Spidometr ekran kengligiga moslandi. Uyqu, puls, qadamlar, SpO2, bosim, HRV va kaloriya kartalari faqat haqiqiy qiymatlarni ko‘rsatadi va ishlaydigan ichki sahifalarga o‘tadi.', path: '/' },
    { title: 'Butun ilovada skrinshot himoyasi', text: 'Android skrinshot va ekran yozib olish himoyasi barcha sahifalarda yoqiladi; bir sahifadan chiqish himoyani o‘chirib qo‘ymaydi.', path: '/mobile-profile?section=security' },
    { title: 'Gapiradigan xabarlarning yangi ovoz kanali', text: 'Yopiq ilova xabarlari uchun Android ovoz kanallari yangilandi. Qurilmada bildirishnoma ruxsati va Med ALL ovozli xabar kanalining ovozi yoqilgan bo‘lishi kerak.', path: '/mobile-profile?section=notifications' },
    { title: 'Har ochilishda bosh sahifa', text: 'Ilova oxirgi tasodifiy sahifani avtomatik tiklamaydi; yangi ochilishda bosh sahifa chiqadi. Bildirishnoma va maxsus havola belgilangan sahifani ochishda davom etadi.', path: '/' },
    { title: 'Ob-havo va magnit maydon tavsiyalari', text: 'Harorat, UV, AQI yoki Kp normadan oshganda barcha faol ogohlantirishlar uchun alohida tavsiyalar bosh sahifa va to‘liq ob-havo oynasida ko‘rsatiladi.', path: '/?open=weather' },
    { title: 'Simptomdan AI xizmatiga', text: 'Bosh sahifada beshta tezkor simptom tanlovi va izoh yozish oynasi. Kirgan foydalanuvchi tayyor so‘rovni AI Orchestrator sahifasida tekshirib, o‘zi yuboradi.', path: '/symptom-checker' },
    { title: 'Vital AI va Med Reels bosh sahifada', text: 'Kamera o‘lchoviga tezkor kirish va ommaviy mutaxassis materiallari karuseli qo‘shildi. Video faqat tanlanganda ochiladi; mavjud menyular saqlandi.', path: '/ai-vital-signs' },
    { title: 'Do‘stlarni taklif qilish', text: 'Bosh sahifadagi kartadan mavjud shaxsiy referral havolasini ulashish va bonus shartlarini ko‘rish mumkin.', path: '/referral' },
    { title: 'Premium salomatlik markazi', text: 'Harakatlanuvchi salomatlik spidometri, rangli menyular va Open-Meteo/NOAA ma’lumotlari bilan ob-havo, AQI, Kp hamda 10 kunlik prognoz to‘liq ekranda ochiladi. Chapdagi Business paneli saqlanadi; faqat pastdagi takroriy rollar bloki olib tashlangan.', path: '/' },
    { title: 'Mobil bosh sahifa', text: 'Joylashuv, salomatlik darajasi, ob-havo, e’lonlar, bugungi reja, testlar va oila bloki endi Android ilovasi bilan birga telefon brauzerida ham ochiladi. Kompyuter ko‘rinishi o‘zgarmadi.', path: '/' },
    { title: 'A4 va 80 mm cheklar', text: 'Rasmiy muhrning ilovada yuklanishi, uzun ID va rekvizitlarning A4 chegarasida chiqishi tuzatildi.', path: '/mobile-profile?section=documents' },
    { title: 'Android kirish va aloqa', text: 'Barmoq izi oynasi takroran ochilmaydi; Google xatosida Chrome avtomatik ochilmaydi; internet holati haqiqiy HTTPS aloqa orqali tekshiriladi. Yangi Android versiyasi talab qilinadi.', path: '/mobile-profile?section=security' },
    { title: 'Yopiq ilovadagi bildirishnomalar', text: 'Qurilma ulanish holati va qayta ulash tugmasi qo‘shildi. Xabarlar uchun Android ruxsati va internet zarur.', path: '/mobile-profile?section=notifications' },
    { title: 'Avans kartaning gapiradigan xabari', text: 'Tasdiqlangan to‘ldirishda MED ALL hisob to‘ldirilganini ovoz chiqarib aytadi.', path: '/mobile-profile?section=cash_wallet' },
    { title: 'AI patologiya o‘choqlari', text: 'Radiologiya topilmalari tegishli tasvirda raqamli, taxminiy ramkalar bilan alohida ko‘rsatiladi.', path: '/ai-radiology' },
    { title: 'SpineScan AI', text: 'Umurtqa tekshiruvida sakkiz bosqich, proyeksiyalar va ko‘rinadigan tasvir qatlamlari.', path: '/ai-radiology/spine' },
    { title: 'BoneScan AI', text: 'Suyak-skelet tekshiruvida kortikal chegara, bo‘g‘im va yumshoq to‘qima bosqichlari.', path: '/ai-radiology/bone' },
    { title: 'Bola AI', text: 'Yoshga mos savollar, bola holati va xavf belgilariga e’tibor.', path: '/ai-baby-care' },
    { title: 'Eslatmalar', text: 'Vaqtlar, turlar va 10 daqiqadan keyin qayta eslatish.', path: '/mobile-profile?section=notifications' },
    { title: 'Med Reels', text: 'Shifokor va mutaxassislarning foto-video materiallari.', path: '/reels' },
    { title: 'Oila salomatligi', text: 'Har bir oila a’zosi uchun alohida ko‘rsatkich va tarix.', path: '/mobile-profile?section=family&detail=tracking' },
    { title: 'Gapiradigan xabarlar', text: 'Yangi xabar va o‘tkazma uchun MED ALL ovozi.', path: '/mobile-profile?section=notifications' },
  ] satisfies AppUpdateItem[],
};
export const isUnseenRelease = (seen: string | null) => seen !== APP_RELEASE.version;
