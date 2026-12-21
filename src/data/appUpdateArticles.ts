import widget from "@/assets/news/app/widget.webp";
import sleep from "@/assets/news/app/sleep.webp";
import callLock from "@/assets/news/app/call-lock.webp";
import resumeHome from "@/assets/news/app/resume-home.webp";
import gauge from "@/assets/news/app/gauge.webp";
import screenGuard from "@/assets/news/app/screen-guard.webp";
import voiceChannel from "@/assets/news/app/voice-channel.webp";
import launchHome from "@/assets/news/app/launch-home.webp";
import weatherKp from "@/assets/news/app/weather-kp.webp";
import symptom from "@/assets/news/app/symptom.webp";
import vitalReels from "@/assets/news/app/vital-reels.webp";
import referral from "@/assets/news/app/referral.webp";
import healthCenter from "@/assets/news/app/health-center.webp";
import mobileHome from "@/assets/news/app/mobile-home.webp";
import receipts from "@/assets/news/app/receipts.webp";
import androidLogin from "@/assets/news/app/android-login.webp";
import push from "@/assets/news/app/push.webp";
import walletVoice from "@/assets/news/app/wallet-voice.webp";
import aiMarkers from "@/assets/news/app/ai-markers.webp";
import spine from "@/assets/news/app/spine.webp";
import bone from "@/assets/news/app/bone.webp";
import baby from "@/assets/news/app/baby.webp";
import reminders from "@/assets/news/app/reminders.webp";
import reels from "@/assets/news/app/reels.webp";
import family from "@/assets/news/app/family.webp";
import voice from "@/assets/news/app/voice.webp";

export interface AppUpdateArticle {
  slug: string;
  image: string;
  /** Headline of the article; the short release title stays in the list. */
  headline: string;
  /** Paragraphs; a line starting with "## " is a section heading. */
  body: string[];
}

export const appArticleNewsId = (slug: string) => `med-all-${slug}`;

/** One article per APP_RELEASE item, keyed by the item's title (coverage is test-enforced). */
export const APP_ARTICLES: Record<string, AppUpdateArticle> = {
  "Bosh ekran vidjeti": {
    slug: "bosh-ekran-vidjeti", image: widget,
    headline: "Bosh ekran vidjeti: salomatligingiz ilovani ochmasdan ko‘z oldingizda",
    body: [
      "Endi eng kerakli uchta ma’lumot telefoningizning bosh ekranida turadi. Med ALL vidjeti salomatlik balini, keyingi dori vaqtini va bugungi qabul vaqtini bitta ixcham kartada ko‘rsatadi.",
      "## Nima yangi",
      "Vidjet 4×2 o‘lchamda qo‘shiladi va cho‘zilganda kengaytirilgan ko‘rinishga o‘tadi. Telefonning tungi rejimiga o‘zi moslashadi, shuning uchun kechasi ko‘zni qamashtirmaydi.",
      "Eng qulay tomoni — “Ichdim” tugmasi. Dorini ichgach, ilovani ochmasdan shu tugmani bosasiz va belgi eslatmalar ro‘yxatida ham paydo bo‘ladi.",
      "## Qanday qo‘shiladi",
      "Ilovada Eslatmalar bo‘limini oching va “Vidjetni bosh ekranga qo‘shish” tugmasini bosing. Yoki bosh ekranning bo‘sh joyini bosib turib, vidjetlar ro‘yxatidan Med ALL ni tanlang.",
      "## Bilib qo‘ying",
      "Maxfiylik uchun vidjetda dori va shifokor nomlari ko‘rsatilmaydi — faqat vaqt. Telefoningizni yoningizdagi odam ko‘rsa ham, nima ichayotganingiz va kimga borayotganingiz sir bo‘lib qoladi. Vidjet ilovaning yangi Android versiyasida ishlaydi.",
    ],
  },
  "Uyqu indeksi": {
    slug: "uyqu-indeksi", image: sleep,
    headline: "Uyqu indeksi: kechagi uyquingiz 100 ballik tizimda",
    body: [
      "Yaxshi uxladingizmi? Endi bu savolga his-tuyg‘u emas, raqam javob beradi. Med ALL smart soat yoki braslet ma’lumotlari asosida uyqu indeksini avtomatik hisoblaydi.",
      "## Indeks qanday hisoblanadi",
      "Ball to‘rt mezondan yig‘iladi: uyqu davomiyligi — 40 ball, samaradorligi — 25 ball, uyqu fazalari — 20 ball va tungi tiklanish (puls) — 15 ball. Qurilma o‘lchamagan mezon taxmin qilinmaydi: indeks faqat haqiqatan o‘lchangan qismlardan chiqariladi.",
      "Natija to‘rt toifaga bo‘linadi: 85 va undan yuqori — a’lo, 70–84 — yaxshi, 50–69 — o‘rtacha, 50 dan past — past.",
      "## Qanday ishlatiladi",
      "Bosh sahifadagi “Uyqu indeksi” kartasini bosing. Soatingiz ma’lumotni Health Connect orqali uzatsa, ruxsat bering — keyingi kechalar o‘zi yoziladi. Soat bo‘lmasa, kechagi uyquni qo‘lda kiritish mumkin.",
      "## Bilib qo‘ying",
      "Uyqu indeksi tashxis emas, kundalik kuzatuv vositasi. Ball bir necha kun ketma-ket past chiqsa yoki kunduzi kuchli uyquchanlik sezsangiz, shifokorga murojaat qiling.",
    ],
  },
  "Qo‘ng‘iroq paytida qulf": {
    slug: "qongiroq-paytida-qulf", image: callLock,
    headline: "Qo‘ng‘iroq paytida qulf: suhbat vaqtida tibbiy ma’lumotlaringiz yopiq",
    body: [
      "Telefon jiringlaganda ekrandagi tahlil natijasi yoki tibbiy karta ochiq qolib ketishi mumkin. Endi Med ALL bunday paytda o‘zini o‘zi qulflaydi.",
      "## Nima yangi",
      "Telefon jiringlaganda yoki telefon va video qo‘ng‘iroq davom etayotganda ilova qizil ogohlantirish ekrani bilan yopiladi. Qo‘ng‘iroq tugashi bilan qulf o‘zi ochiladi — qayta kirish yoki tugma bosish shart emas.",
      "Avvalgi versiyada ilovadan oddiy chiqib-kirganda ham ekran qisqa miltillardi. Bu holat olib tashlandi: qulf endi faqat haqiqiy qo‘ng‘iroq paytida ishlaydi.",
      "## Nega muhim",
      "Video qo‘ng‘iroqda ekran ulashilganda yoki telefonni birovga uzatganingizda shaxsiy tibbiy ma’lumotlar tasodifan ko‘rinib qolmaydi.",
      "## Bilib qo‘ying",
      "Funksiya ilovaning yangi Android versiyasini talab qiladi. Xavfsizlik sozlamalari Profil → Xavfsizlik bo‘limida joylashgan.",
    ],
  },
  "Qaytganda bosh sahifa": {
    slug: "qaytganda-bosh-sahifa", image: resumeHome,
    headline: "Ilovaga qaytganda — yana bosh sahifa",
    body: [
      "Ilovadan chiqib, biroz vaqtdan keyin qaytganingizda endi chalkash ichki sahifa emas, tanish bosh sahifa kutib oladi.",
      "## Nima o‘zgardi",
      "Avval ilova qayerda qolgan bo‘lsangiz, o‘sha joydan ochilardi. Endi qaytishda bosh sahifa ko‘rsatiladi: salomatlik bali, bugungi reja va menyular darhol qo‘l ostida.",
      "## Boshlagan ishingiz yo‘qolmaydi",
      "Muhim jarayonlar saqlanadi. To‘lov oynasi, tizimga kirish, kamera bilan o‘lchash, yozilayotgan xabar va bildirishnoma orqali ochilgan sahifa o‘z joyida qoladi — ularni qaytadan boshlashga to‘g‘ri kelmaydi.",
      "## Bilib qo‘ying",
      "Bu o‘zgarish faqat mobil ilovaga tegishli. Sayt brauzerda avvalgidek ishlaydi.",
    ],
  },
  "To‘liq salomatlik spidometri": {
    slug: "toliq-salomatlik-spidometri", image: gauge,
    headline: "Salomatlik spidometri endi butun ekran kengligida",
    body: [
      "Bosh sahifadagi salomatlik spidometri kattalashdi va o‘qilishi osonlashdi. Bir qarashda umumiy holatingizni ko‘rasiz.",
      "## Nima yangi",
      "Spidometr ekranning chapidan o‘ngigacha yoyildi. Uning ostida uyqu, puls, qadamlar, SpO2, qon bosimi, HRV va kaloriya kartalari joylashgan.",
      "Har bir karta faqat haqiqiy o‘lchangan qiymatni ko‘rsatadi. Ma’lumot bo‘lmasa, karta o‘ylab topilgan raqam bilan to‘ldirilmaydi.",
      "## Qanday ishlatiladi",
      "Istalgan kartani bosing — tegishli ichki sahifa ochiladi: o‘sha ko‘rsatkichni kiritish, tarixini ko‘rish yoki qurilma ulash mumkin.",
      "## Bilib qo‘ying",
      "Bal qancha ko‘p ko‘rsatkich kiritilsa, shuncha ishonchli bo‘ladi. U umumiy yo‘nalishni ko‘rsatadi va shifokor xulosasini almashtirmaydi.",
    ],
  },
  "Butun ilovada skrinshot himoyasi": {
    slug: "skrinshot-himoyasi", image: screenGuard,
    headline: "Skrinshot himoyasi endi ilovaning har bir sahifasida",
    body: [
      "Tibbiy ma’lumot — eng shaxsiy ma’lumot. Shuning uchun Android ilovasida skrinshot va ekranni yozib olish himoyasi barcha sahifalarga kengaytirildi.",
      "## Nima o‘zgardi",
      "Avval himoya ayrim sahifalardagina yoqilar, sahifadan chiqqanda esa o‘chib qolishi mumkin edi. Endi u butun ilova bo‘ylab doimiy ishlaydi: bir sahifadan chiqish himoyani o‘chirib qo‘ymaydi.",
      "## Nega muhim",
      "Tahlil natijasi, retsept yoki to‘lov ma’lumotingiz tasodifiy skrinshot, ekran yozuvi yoki so‘nggi ilovalar ro‘yxatidagi ko‘rinish orqali boshqalar qo‘liga tushib qolmaydi.",
      "## Bilib qo‘ying",
      "Himoya Android ilovasida ishlaydi; sayt brauzerida u qo‘llanmaydi. Hujjatni kimgadir yuborish kerak bo‘lsa, ilovadagi rasmiy yuklab olish va ulashish tugmalaridan foydalaning.",
    ],
  },
  "Gapiradigan xabarlarning yangi ovoz kanali": {
    slug: "yangi-ovoz-kanali", image: voiceChannel,
    headline: "Gapiradigan xabarlar: ilova yopiq bo‘lsa ham ovoz to‘g‘ri chiqadi",
    body: [
      "Ilova yopiq turganda keladigan ovozli xabarlar uchun Android ovoz kanallari yangilandi. Endi har bir xabar turi o‘z ovozi bilan eshitiladi.",
      "## Nima o‘zgardi",
      "Android har bir bildirishnoma kanalining ovozini kanal yaratilgan paytda belgilab qo‘yadi. Shu sababli eski kanallarda ovoz chiqmay qolgan qurilmalar uchun yangi kanallar tayyorlandi.",
      "## Ovoz chiqmasa nimani tekshirish kerak",
      "Birinchidan, telefonda Med ALL uchun bildirishnoma ruxsati yoqilgan bo‘lsin. Ikkinchidan, telefon sozlamalaridagi Med ALL ovozli xabar kanalida ovoz o‘chirilmagan bo‘lsin. Uchinchidan, telefon “Bezovta qilinmasin” rejimida emasligiga ishonch hosil qiling.",
      "## Bilib qo‘ying",
      "Sozlamalar Profil → Bildirishnomalar bo‘limida. O‘zgarish ilovaning yangi Android versiyasi o‘rnatilgach kuchga kiradi.",
    ],
  },
  "Har ochilishda bosh sahifa": {
    slug: "har-ochilishda-bosh-sahifa", image: launchHome,
    headline: "Ilova har safar bosh sahifadan ochiladi",
    body: [
      "Med ALL ni yangidan ochganingizda endi oxirgi tasodifiy sahifa emas, bosh sahifa chiqadi.",
      "## Nima o‘zgardi",
      "Ilova avval yopilgan joyini eslab qolar va keyingi safar o‘sha sahifani tiklardi. Bu ko‘pincha chalkashlik tug‘dirardi. Endi yangi ochilish har doim bosh sahifadan boshlanadi.",
      "## Nimalar avvalgidek ishlaydi",
      "Bildirishnomani bossangiz, u belgilagan sahifa ochiladi. Maxsus havola orqali kirsangiz, havoladagi sahifaga o‘tasiz. Ya’ni aniq maqsad bilan kirganingizda ilova sizni o‘sha yerga olib boradi.",
      "## Bilib qo‘ying",
      "Hisobingizdan chiqib ketmaysiz: tizimga kirgan holatingiz saqlanadi, faqat boshlang‘ich ekran o‘zgardi.",
    ],
  },
  "Ob-havo va magnit maydon tavsiyalari": {
    slug: "ob-havo-va-magnit-maydon", image: weatherKp,
    headline: "Ob-havo, havo sifati va magnit bo‘roni: endi har biriga alohida tavsiya",
    body: [
      "Issiq, chang yoki magnit bo‘roni kayfiyat va salomatlikka ta’sir qiladi. Med ALL endi ko‘rsatkich me’yordan oshganda nima qilish kerakligini ham aytadi.",
      "## Nima yangi",
      "Harorat, ultrabinafsha (UV) indeksi, havo sifati (AQI) yoki geomagnit faollik (Kp) me’yordan oshganda, har bir faol ogohlantirish uchun alohida tavsiya ko‘rsatiladi. Bir vaqtda bir nechta ko‘rsatkich oshgan bo‘lsa, barchasi ro‘yxatda chiqadi.",
      "## Qayerda ko‘rinadi",
      "Tavsiyalar bosh sahifada va to‘liq ekranli ob-havo oynasida joylashgan. Joylashuv yonidagi harorat yoki Kp belgisini bossangiz, batafsil ko‘rinish ochiladi.",
      "## Bilib qo‘ying",
      "Ob-havo va havo sifati ma’lumotlari Open-Meteo, geomagnit ko‘rsatkich esa NOAA manbasidan olinadi. Tavsiyalar umumiy xarakterda; surunkali kasalligingiz bo‘lsa, shifokoringiz ko‘rsatmasiga amal qiling.",
    ],
  },
  "Simptomdan AI xizmatiga": {
    slug: "simptomdan-ai-xizmatiga", image: symptom,
    headline: "Simptomni tanlang — mos AI xizmati o‘zi ochiladi",
    body: [
      "Nimadan boshlashni bilmayapsizmi? Bosh sahifadagi tezkor simptom tanlovi sizni kerakli AI xizmatiga olib boradi.",
      "## Nima yangi",
      "Bosh sahifaga beshta tezkor simptom tugmasi va qisqa izoh yozish oynasi qo‘shildi. Simptomni tanlab, xohlasangiz bir-ikki og‘iz izoh yozasiz.",
      "## Qanday ishlaydi",
      "Tizimga kirgan foydalanuvchi uchun tayyor so‘rov AI Orchestrator sahifasida ochiladi. So‘rovni o‘qib, kerak bo‘lsa tuzatasiz va o‘zingiz yuborasiz — sizning roziligingizsiz hech narsa jo‘natilmaydi.",
      "## Bilib qo‘ying",
      "AI javobi tashxis emas, yo‘naltiruvchi ma’lumot. Ko‘krakda kuchli og‘riq, nafas qisishi yoki hushdan ketish kabi xavfli belgilarda darhol 103 ga qo‘ng‘iroq qiling.",
    ],
  },
  "Vital AI va Med Reels bosh sahifada": {
    slug: "vital-ai-va-med-reels", image: vitalReels,
    headline: "Vital AI va Med Reels bosh sahifaga chiqdi",
    body: [
      "Ikkita sevimli bo‘lim endi bir bosishda: kamera orqali o‘lchash va mutaxassislarning qisqa materiallari bosh sahifadan ochiladi.",
      "## Vital AI — tezkor kirish",
      "Bosh sahifadagi kartani bosib, telefon kamerasi yordamida o‘lchashni darhol boshlashingiz mumkin. Menyular orasidan qidirish shart emas.",
      "## Med Reels karuseli",
      "Shifokor va mutaxassislarning ommaviy materiallari karusel ko‘rinishida chiqadi. Video faqat siz tanlaganingizda ochiladi, shuning uchun internet trafigi behuda sarflanmaydi.",
      "## Bilib qo‘ying",
      "Bosh sahifadagi mavjud menyular va bloklar o‘z joyida qoldi. Kamera o‘lchovi tibbiy asbob o‘rnini bosmaydi — natijani taxminiy ko‘rsatkich sifatida qabul qiling.",
    ],
  },
  "Do‘stlarni taklif qilish": {
    slug: "dostlarni-taklif-qilish", image: referral,
    headline: "Do‘stlaringizni taklif qiling — havola bosh sahifada",
    body: [
      "Yaqinlaringizga Med ALL ni tavsiya qilish osonlashdi: shaxsiy taklif havolangiz endi bosh sahifadagi kartada turadi.",
      "## Nima yangi",
      "Kartadan mavjud shaxsiy referral havolangizni bir bosishda ulashasiz — Telegram, SMS yoki boshqa ilova orqali. Bonus shartlari ham shu yerda ko‘rsatiladi.",
      "## Qanday ishlatiladi",
      "Bosh sahifadagi “Do‘stlarni taklif qilish” kartasini bosing, ulashish usulini tanlang. Batafsil ma’lumot va taklif qilinganlar ro‘yxati Referral sahifasida.",
      "## Bilib qo‘ying",
      "Bonus miqdori va berilish tartibi Referral sahifasidagi amaldagi shartlarga muvofiq hisoblanadi.",
    ],
  },
  "Premium salomatlik markazi": {
    slug: "premium-salomatlik-markazi", image: healthCenter,
    headline: "Premium salomatlik markazi: jonli spidometr va 10 kunlik prognoz",
    body: [
      "Bosh sahifa yangi qiyofa oldi: harakatlanuvchi salomatlik spidometri, rangli menyular va to‘liq ekranda ochiladigan ob-havo markazi.",
      "## Nima yangi",
      "Spidometr salomatlik darajangizni jonli ko‘rsatadi. Asosiy menyular har biri o‘z rangida — kerakli bo‘limni ko‘z bilan tez topasiz.",
      "Ob-havo bo‘limi to‘liq ekranda ochiladi: joriy holat, havo sifati (AQI), geomagnit faollik (Kp) va 10 kunlik prognoz bir joyda.",
      "## Ma’lumot manbalari",
      "Ob-havo va havo sifati Open-Meteo, geomagnit ko‘rsatkich NOAA ma’lumotlariga asoslanadi.",
      "## Bilib qo‘ying",
      "Chapdagi Business paneli saqlangan. Faqat sahifa pastidagi takroriy rollar bloki olib tashlandi.",
    ],
  },
  "Mobil bosh sahifa": {
    slug: "mobil-bosh-sahifa", image: mobileHome,
    headline: "Yagona mobil bosh sahifa: ilovada ham, telefon brauzerida ham",
    body: [
      "Ilovani o‘rnatmagan foydalanuvchilar ham endi o‘sha qulay bosh sahifani ko‘radi. Yangi mobil bosh sahifa Android ilovasi bilan birga telefon brauzerida ham ochiladi.",
      "## Bosh sahifada nimalar bor",
      "Joylashuv, salomatlik darajasi, ob-havo, e’lonlar, bugungi reja, salomatlik testlari va oila bloki — barchasi bitta sahifada, telefon ekraniga moslab joylashtirilgan.",
      "## Qanday ochiladi",
      "Telefon brauzerida med1.uz manziliga kiring — mobil bosh sahifa o‘zi chiqadi. Ilovada esa u har doim boshlang‘ich ekran.",
      "## Bilib qo‘ying",
      "Kompyuterdagi ko‘rinish o‘zgarmadi: katta ekranda sayt avvalgi tartibida ishlaydi.",
    ],
  },
  "A4 va 80 mm cheklar": {
    slug: "a4-va-80mm-cheklar", image: receipts,
    headline: "A4 va 80 mm cheklar: muhr joyida, rekvizitlar sig‘adi",
    body: [
      "To‘lov cheklari chop etishga tayyor ko‘rinishga keltirildi. Ikki muhim kamchilik tuzatildi.",
      "## Nima tuzatildi",
      "Birinchisi — rasmiy muhr: u ilovada ham to‘g‘ri yuklanadi va chekda tushib qolmaydi. Ikkinchisi — uzun ID raqamlari va rekvizitlar: ular endi A4 varaq chegarasidan chiqib ketmaydi.",
      "## Qanday ishlatiladi",
      "Profil → Hujjatlar bo‘limidan kerakli chekni oching va A4 yoki 80 mm (kassa lentasi) formatini tanlang. Chekni yuklab olish yoki ulashish mumkin.",
      "## Bilib qo‘ying",
      "Chekdagi QR kod orqali to‘lov haqiqiyligini tekshirish mumkin; tekshiruv sahifasida to‘lovchining shaxsiy ma’lumotlari ko‘rsatilmaydi.",
    ],
  },
  "Android kirish va aloqa": {
    slug: "android-kirish-va-aloqa", image: androidLogin,
    headline: "Android’da kirish va internet holati: uchta bezovta qiluvchi xato tuzatildi",
    body: [
      "Android ilovasida kirish bilan bog‘liq uchta noqulaylik bartaraf etildi.",
      "## Nima tuzatildi",
      "Barmoq izi oynasi endi takror-takror ochilmaydi — bir marta so‘raladi. Google orqali kirishda xato yuz bersa, Chrome o‘z-o‘zidan ochilib ketmaydi va siz ilovada qolasiz.",
      "Internet holati haqiqiy xavfsiz ulanish orqali tekshiriladi. Shu sababli internet ishlab turganda “Aloqa uzildi” degan noto‘g‘ri xabar chiqmaydi.",
      "## Nega muhim",
      "Kirish tezlashdi va oldindan aytib bo‘ladigan bo‘ldi: ilova sizni boshqa ilovaga chiqarib yubormaydi va aloqa bor-yo‘qligini aniq ko‘rsatadi.",
      "## Bilib qo‘ying",
      "Tuzatishlar ilovaning yangi Android versiyasida ishlaydi. Xavfsizlik sozlamalari Profil → Xavfsizlik bo‘limida.",
    ],
  },
  "Yopiq ilovadagi bildirishnomalar": {
    slug: "yopiq-ilovadagi-bildirishnomalar", image: push,
    headline: "Ilova yopiq bo‘lsa ham xabar keladi: ulanish holati va qayta ulash tugmasi",
    body: [
      "Qabul vaqti yoki tahlil natijasi haqidagi xabarni o‘tkazib yubormaslik uchun endi qurilmangiz xabarlarga ulangan-ulanmaganini o‘zingiz ko‘rasiz.",
      "## Nima yangi",
      "Bildirishnomalar bo‘limida qurilmaning ulanish holati ko‘rsatiladi. Ulanish uzilgan bo‘lsa, “Qayta ulash” tugmasi bilan uni bir bosishda tiklaysiz.",
      "## Xabar kelmasa",
      "Telefonda Med ALL uchun bildirishnoma ruxsati yoqilganini va internet borligini tekshiring. So‘ng Profil → Bildirishnomalar bo‘limida holatni ko‘rib, kerak bo‘lsa qayta ulang.",
      "## Bilib qo‘ying",
      "Ayrim telefonlarda quvvatni tejash rejimi fon xabarlarini kechiktirishi mumkin.",
    ],
  },
  "Avans kartaning gapiradigan xabari": {
    slug: "avans-karta-ovozli-xabari", image: walletVoice,
    headline: "Avans karta to‘ldirildi — Med ALL buni ovoz chiqarib aytadi",
    body: [
      "Hisobingiz to‘ldirilganini bilish uchun endi ekranga qarash shart emas: tasdiqlangan to‘ldirishda Med ALL sizga ovoz bilan xabar beradi.",
      "## Qanday ishlaydi",
      "To‘lov tizimi to‘ldirishni tasdiqlashi bilan avans karta balansi yangilanadi va Med ALL hisob to‘ldirilganini ovoz chiqarib aytadi. Xabar bildirishnomalar ro‘yxatida ham saqlanadi.",
      "## Nega muhim",
      "Pul tushgan-tushmaganini tekshirish uchun ilovani qayta-qayta ochishga hojat qolmaydi. Bu, ayniqsa, ekrandagi mayda yozuvni o‘qish qiyin bo‘lgan foydalanuvchilar uchun qulay.",
      "## Bilib qo‘ying",
      "Ovozli xabar faqat tasdiqlangan to‘lovdan keyin aytiladi. Balans va amallar tarixi Profil → Avans karta bo‘limida.",
    ],
  },
  "AI patologiya o‘choqlari": {
    slug: "ai-patologiya-ochoqlari", image: aiMarkers,
    headline: "AI patologiya o‘choqlarini tasvirning o‘zida belgilab ko‘rsatadi",
    body: [
      "Radiologiya AI xulosasi endi faqat matn emas: topilma tasvirning qaysi qismiga tegishli ekani raqamli ramkalar bilan ko‘rsatiladi.",
      "## Nima yangi",
      "Har bir topilma tegishli tasvirda raqamlangan ramka bilan belgilanadi va xulosadagi shu raqamli band bilan bog‘lanadi. Qaysi yozuv qaysi sohaga taalluqli ekanini qidirib o‘tirmaysiz.",
      "## Nega muhim",
      "Bemor uchun xulosa tushunarliroq bo‘ladi, shifokor esa e’tibor talab qiladigan sohani tezroq ko‘radi.",
      "## Bilib qo‘ying",
      "Ramkalar model ko‘rsatgan taxminiy joylashuvdir — yakuniy tashxis yoki aniq organ segmentatsiyasi emas. Natijani albatta radiolog tekshiradi.",
    ],
  },
  "SpineScan AI": {
    slug: "spinescan-ai", image: spine,
    headline: "SpineScan AI: umurtqa tasvirlarini sakkiz bosqichda ko‘rib chiqish",
    body: [
      "Umurtqa pog‘onasi tekshiruvlari uchun alohida ish stansiyasi — SpineScan AI ishga tushdi.",
      "## Qanday ishlaydi",
      "Tahlil sakkiz bosqichda olib boriladi: tasvir tartib bilan, bosqichma-bosqich ko‘rib chiqiladi. Tekshiruv proyeksiyalari alohida hisobga olinadi, tasvir qatlamlarini esa ko‘rinadigan qilib yoqish yoki o‘chirish mumkin.",
      "## Kimga foydali",
      "Bel yoki bo‘yin og‘rig‘i bilan tekshiruvdan o‘tgan bemorlarga xulosani tushunishda, shifokorlarga esa tasvirni tizimli ko‘rib chiqishda yordam beradi.",
      "## Bilib qo‘ying",
      "SpineScan AI yordamchi vosita. Yakuniy xulosa va davolash rejasini faqat shifokor belgilaydi.",
    ],
  },
  "BoneScan AI": {
    slug: "bonescan-ai", image: bone,
    headline: "BoneScan AI: suyak va bo‘g‘im tasvirlari uchun bosqichma-bosqich tahlil",
    body: [
      "Suyak-skelet tizimi tasvirlari uchun mo‘ljallangan BoneScan AI radiologiya bo‘limiga qo‘shildi.",
      "## Qanday ishlaydi",
      "Tasvir uch yo‘nalishda ketma-ket baholanadi: suyakning kortikal chegarasi, bo‘g‘im sohasi va atrofdagi yumshoq to‘qimalar. Har bir bosqich alohida ko‘rsatiladi.",
      "## Kimga foydali",
      "Jarohatdan keyin rentgenga tushgan yoki bo‘g‘im og‘rig‘i bilan tekshirilgan bemorlar xulosani osonroq tushunadi; travmatolog va radiologlar uchun esa bu qo‘shimcha nazorat ro‘yxati.",
      "## Bilib qo‘ying",
      "AI xulosasi shifokor ko‘rigini almashtirmaydi. Kuchli og‘riq, shish yoki harakat cheklanishida tasvir natijasini kutmasdan shifokorga murojaat qiling.",
    ],
  },
  "Bola AI": {
    slug: "bola-ai", image: baby,
    headline: "Bola AI: farzandingiz yoshiga mos savol va maslahatlar",
    body: [
      "Bir oylik chaqaloq bilan uch yoshli bolaning parvarishi butunlay boshqa. Bola AI endi savollarni farzandingiz yoshiga qarab beradi.",
      "## Nima yangi",
      "Yordamchi bolaning to‘liq yoshini, hozirgi holatini va xavf belgilarini hisobga oladi. Savollar yoshga mos tanlanadi, maslahatlar esa bolaning o‘sish va emlash ma’lumotlari bilan bog‘lanadi.",
      "## Qanday ishlatiladi",
      "Bola AI bo‘limini oching, bolaning yoshi va sizni bezovta qilayotgan holatni kiriting. Yordamchi aniqlashtiruvchi savollar beradi va nimaga e’tibor qaratishni tushuntiradi.",
      "## Bilib qo‘ying",
      "Bola AI pediatr o‘rnini bosmaydi. Yuqori harorat tushmasa, bola nafas olishga qiynalsa, lanj bo‘lib qolsa yoki suyuqlik ichmasa — darhol shifokorga murojaat qiling yoki 103 ga qo‘ng‘iroq qiling.",
    ],
  },
  "Eslatmalar": {
    slug: "eslatmalar", image: reminders,
    headline: "Eslatmalar: dori vaqti endi esdan chiqmaydi",
    body: [
      "Dorini vaqtida ichish — davolanishning yarmi. Eslatmalar bo‘limi yangilandi va moslashuvchan bo‘ldi.",
      "## Nima yangi",
      "Eslatma vaqtlarini o‘zingiz belgilaysiz, eslatma turini tanlaysiz. Hozir qulay bo‘lmasa, “10 daqiqadan keyin” tugmasi bilan uni kechiktirasiz — eslatma yo‘qolib ketmaydi, qayta jiringlaydi.",
      "## Qanday ishlatiladi",
      "Profil → Bildirishnomalar bo‘limida eslatma qo‘shing, vaqt va turini tanlang. Bosh ekran vidjetini qo‘shsangiz, keyingi dori vaqti u yerda ham ko‘rinadi.",
      "## Bilib qo‘ying",
      "Eslatmalar telefonning o‘zida saqlanadi va internet bo‘lmasa ham ishlaydi. Dori dozasi va qabul tartibini faqat shifokoringiz belgilaydi.",
    ],
  },
  "Med Reels": {
    slug: "med-reels", image: reels,
    headline: "Med Reels: shifokorlardan qisqa va tushunarli materiallar",
    body: [
      "Sog‘liq haqidagi ishonchli ma’lumotni uzun maqoladan emas, bir daqiqalik videodan olish mumkin. Med Reels — shifokor va mutaxassislarning foto va video materiallari bo‘limi.",
      "## Nima bor",
      "Bo‘limda mutaxassislar tayyorlagan qisqa video va foto materiallar joylashadi: profilaktika, parvarish, tez-tez beriladigan savollarga javoblar.",
      "## Sifat qanday ta’minlanadi",
      "Material joylash huquqi faqat tasdiqlangan mutaxassislarda. Har bir material ommaga chiqishidan oldin moderatsiyadan o‘tadi.",
      "## Bilib qo‘ying",
      "Reels materiallari umumiy ma’lumot beradi. Shaxsiy holatingiz bo‘yicha maslahat uchun shifokor qabuliga yoziling.",
    ],
  },
  "Oila salomatligi": {
    slug: "oila-salomatligi", image: family,
    headline: "Oila salomatligi: har bir yaqiningiz uchun alohida kuzatuv",
    body: [
      "Ota-onangizning bosimi, farzandingizning harorati — barchasi bitta hisobda, lekin aralashib ketmaydi.",
      "## Nima yangi",
      "Har bir oila a’zosi uchun ko‘rsatkichlar va ularning tarixi alohida yuritiladi. Yangi yozuv to‘liq bo‘lmasa ham, avval kiritilgan o‘lchovlar yo‘qolmaydi — har bir ko‘rsatkichning oxirgi qiymati ko‘rinib turadi.",
      "## Qanday ishlatiladi",
      "Profil → Oila bo‘limida oila a’zosini qo‘shing va uning ko‘rsatkichlarini kiritib boring. Kerakli a’zoni tanlab, o‘zgarishlar tarixini ko‘rasiz.",
      "## Bilib qo‘ying",
      "Oila a’zolarining ma’lumotlari faqat sizning hisobingizda ko‘rinadi.",
    ],
  },
  "Gapiradigan xabarlar": {
    slug: "gapiradigan-xabarlar", image: voice,
    headline: "Gapiradigan xabarlar: Med ALL yangi xabarni ovoz bilan aytadi",
    body: [
      "Ekranga qaramasdan ham muhim xabardan boxabar bo‘lasiz: Med ALL yangi xabar yoki o‘tkazma haqida ovoz chiqarib aytadi.",
      "## Qanday ishlaydi",
      "Yangi xabar yoki o‘tkazma kelganda ilova qisqa, tayyor iborani o‘qib beradi. Maxfiylik uchun ovozli xabarda shaxsiy tafsilotlar aytilmaydi — to‘liq matnni ilovaning o‘zida o‘qiysiz.",
      "## Kimga qulay",
      "Yoshi katta foydalanuvchilar, ko‘rishi zaif insonlar va qo‘li band paytda xabar kutayotganlar uchun.",
      "## Bilib qo‘ying",
      "Ovozli xabarlar Profil → Bildirishnomalar bo‘limida boshqariladi. Ilova yopiq paytda ovoz chiqishi uchun telefonda bildirishnoma ruxsati yoqilgan bo‘lishi kerak.",
    ],
  },
};
