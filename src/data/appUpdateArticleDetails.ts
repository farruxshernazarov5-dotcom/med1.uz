export interface AppArticleDetail {
  /** Ordered how-to steps shown as a numbered list. */
  steps: string[];
  /** Question and answer pairs. */
  faq: [string, string][];
}

/** Step-by-step guide and common questions per APP_RELEASE item title (coverage is test-enforced). */
export const APP_ARTICLE_DETAILS: Record<string, AppArticleDetail> = {
  "Bosh ekran vidjeti": {
    steps: [
      "Med ALL ilovasining eng yangi Android versiyasini o‘rnating.",
      "Ilovada Eslatmalar bo‘limini oching va “Bosh ekran vidjeti” kartasini toping.",
      "Vidjetni bosh ekranga qo‘shing yoki bosh ekranning bo‘sh joyini bosib turib, vidjetlar ro‘yxatidan Med ALL ni tanlang.",
      "Kattaroq ko‘rinish kerak bo‘lsa, vidjet chetidan tortib cho‘zing — kengaytirilgan ko‘rinish ochiladi.",
      "Dorini ichgach, vidjetdagi “Ichdim” tugmasini bosing.",
    ],
    faq: [
      ["Vidjetda dori nomi nega ko‘rinmaydi?", "Bosh ekranni yoningizdagi har kim ko‘rishi mumkin. Shu sababli vidjet faqat vaqtni ko‘rsatadi; dori va shifokor nomlari ilova ichida qoladi."],
      ["“Ichdim” bosilganda ilova ochiladimi?", "Yo‘q. Belgi ilovani ochmasdan qo‘yiladi va eslatmalar ro‘yxatida ham ko‘rinadi. U yerda belgini o‘zgartirish mumkin."],
      ["Vidjetda ma’lumot chiqmasa nima qilish kerak?", "Avval ilovani bir marta ochib, hisobingizga kiring: vidjet ma’lumotni ilovadan oladi. Dori eslatmasi yoki bugungi qabul bo‘lmasa, tegishli qator bo‘sh turadi."],
    ],
  },
  "Uyqu indeksi": {
    steps: [
      "Smart soat yoki brasletingiz ilovasida uyqu ma’lumotini Health Connect bilan ulashishni yoqing.",
      "Med ALL bosh sahifasida “Uyqu indeksi” kartasini bosing.",
      "“Ruxsat berish” tugmasi orqali uyqu ma’lumotini o‘qishga ruxsat bering.",
      "Soat bilan uxlang; ertalab sahifani oching — ma’lumot o‘zi yuklanadi. Kutmasdan yangilash uchun “Hozir tekshirish” tugmasi bor.",
      "Soat bo‘lmasa, uxlagan va uyg‘ongan vaqtingizni qo‘lda kiriting.",
    ],
    faq: [
      ["Indeks nega chiqmayapti?", "Ko‘pincha soat uyquni Health Connect’ga yozmayotgan yoki “Uyqu” ruxsati berilmagan bo‘ladi. Sahifadagi holat kartasi aynan nima yetishmayotganini ko‘rsatadi."],
      ["Qo‘lda kiritilgan uyqu qanday baholanadi?", "Qo‘lda kiritganda faqat davomiylik ma’lum bo‘ladi, shuning uchun baho soddaroq. Fazalar va tungi puls faqat qurilma o‘lchagan bo‘lsa hisobga olinadi."],
      ["Soat fazalarni kech yuborsa-chi?", "Ilova oxirgi 14 kunni qayta o‘qiydi, shuning uchun kech kelgan fazalar ham o‘sha kecha bahosiga qo‘shiladi. Ikki ilova bir kechani yozgan bo‘lsa, u ikki marta sanalmaydi."],
      ["Uyg‘oq yotgan vaqt uyquga qo‘shiladimi?", "Yo‘q. Qurilma uyg‘oq deb belgilagan vaqt uyqu davomiyligidan chiqarib tashlanadi."],
    ],
  },
  "Qo‘ng‘iroq paytida qulf": {
    steps: [
      "Med ALL ilovasining yangi Android versiyasini o‘rnating.",
      "Ilova ochiq turganda telefon jiringlasa, ekran o‘zi yopiladi — hech narsa bosish shart emas.",
      "Qo‘ng‘iroqni tugating: ilova siz to‘xtagan sahifada o‘zi davom etadi.",
    ],
    faq: [
      ["Qulf faqat oddiy qo‘ng‘iroqda ishlaydimi?", "Telefon jiringlayotganda ham, telefon yoki video qo‘ng‘iroq davom etayotganda ham ishlaydi."],
      ["Qo‘ng‘iroqdan keyin qayta kirish kerakmi?", "Yo‘q. Qulf o‘zi ochiladi va ochiq turgan sahifangiz saqlanadi."],
      ["Ilovadan chiqib-kirganda qizil ekran chiqadimi?", "Endi yo‘q. Avvalgi qisqa miltillash olib tashlangan; qulf faqat haqiqiy qo‘ng‘iroqda yoqiladi."],
    ],
  },
  "Qaytganda bosh sahifa": {
    steps: [
      "Ilovadan boshqa ilovaga o‘ting yoki telefonni qulflang.",
      "Med ALL ga qayting — bosh sahifa ochiladi.",
      "Avvalgi bo‘limga pastki menyu yoki bosh sahifadagi kartalar orqali bir bosishda o‘tasiz.",
    ],
    faq: [
      ["To‘lov qilayotganimda ilovadan chiqsam, to‘lov yo‘qoladimi?", "Yo‘q. To‘lov, tizimga kirish, kamera bilan o‘lchash va yozilayotgan xabar sahifalari saqlanadi."],
      ["Bildirishnomani bosib kirsam qaysi sahifa ochiladi?", "Bildirishnoma ko‘rsatgan sahifa ochiladi — bosh sahifaga qaytarilmaysiz."],
      ["Saytda ham shundaymi?", "Yo‘q, bu faqat mobil ilovaga tegishli. Brauzerda sahifa o‘z joyida qoladi."],
    ],
  },
  "To‘liq salomatlik spidometri": {
    steps: [
      "Bosh sahifani oching — spidometr sahifaning yuqori qismida turadi.",
      "Ostidagi kartalardan birini bosing: uyqu, puls, qadamlar, SpO2, bosim, HRV yoki kaloriya.",
      "Ochilgan sahifada ko‘rsatkichni kiriting yoki qurilmani ulang.",
      "Bosh sahifaga qayting — karta va bal yangilanadi.",
    ],
    faq: [
      ["Karta nega bo‘sh turibdi?", "O‘sha ko‘rsatkich hali o‘lchanmagan yoki kiritilmagan. Ilova bo‘sh joyni taxminiy raqam bilan to‘ldirmaydi."],
      ["Bal nimaga asoslanadi?", "Siz kiritgan va qurilmalardan kelgan haqiqiy ko‘rsatkichlarga. Ma’lumot qancha to‘liq bo‘lsa, bal shuncha ishonchli."],
      ["Bal past chiqsa nima qilish kerak?", "Avval qaysi ko‘rsatkich pasaytirganini kartalardan ko‘ring. Bal tashxis emas; shikoyatingiz bo‘lsa, shifokorga murojaat qiling."],
    ],
  },
  "Butun ilovada skrinshot himoyasi": {
    steps: [
      "Med ALL ilovasining yangi Android versiyasini o‘rnating — himoya o‘zi yoqiladi, sozlash shart emas.",
      "Hujjatni kimgadir yuborish kerak bo‘lsa, sahifadagi yuklab olish yoki ulashish tugmasidan foydalaning.",
    ],
    faq: [
      ["Skrinshot qilsam nima bo‘ladi?", "Android skrinshotni olishga yo‘l qo‘ymaydi yoki tasvir qora chiqadi. Ekran yozuvida ham ilova oynasi ko‘rinmaydi."],
      ["O‘z tahlilimni qanday saqlayman?", "Ilovadagi rasmiy yuklab olish tugmasi orqali — fayl telefoningizga saqlanadi yoki tanlagan ilovangizga ulashiladi."],
      ["Saytda himoya bormi?", "Yo‘q. Brauzer skrinshotni taqiqlashga imkon bermaydi, shuning uchun himoya faqat Android ilovasida ishlaydi."],
    ],
  },
  "Gapiradigan xabarlarning yangi ovoz kanali": {
    steps: [
      "Ilovaning yangi Android versiyasini o‘rnating va bir marta oching — yangi kanallar shu paytda yaratiladi.",
      "Telefon sozlamalarida Med ALL bildirishnomalariga ruxsat berilganini tekshiring.",
      "O‘sha yerda Med ALL ovozli xabar kanalining ovozi yoqilganiga ishonch hosil qiling.",
      "Ilovada Profil → Bildirishnomalar bo‘limida ovozli xabarlarni yoqing.",
    ],
    faq: [
      ["Yangilagandan keyin ham ovoz chiqmayapti, nega?", "Telefon ovozsiz yoki “Bezovta qilinmasin” rejimida bo‘lishi, yoki kanal ovozi telefon sozlamalarida o‘chirilgan bo‘lishi mumkin."],
      ["Ilova ochiq va yopiq paytdagi ovoz bir xilmi?", "Ilova ochiq paytda xabar o‘qib beriladi. Yopiq paytda esa Android oldindan yozib qo‘yilgan ovozni ijro etadi."],
    ],
  },
  "Har ochilishda bosh sahifa": {
    steps: [
      "Ilovani to‘liq yoping va qayta oching — bosh sahifa chiqadi.",
      "Kerakli bo‘limga pastki menyu orqali o‘ting.",
    ],
    faq: [
      ["Har safar qayta kirish kerak bo‘ladimi?", "Yo‘q. Hisobingiz saqlanadi; faqat boshlang‘ich ekran o‘zgardi."],
      ["Bildirishnoma orqali ochsam-chi?", "Bildirishnoma yoki maxsus havola belgilagan sahifa ochiladi."],
      ["Bu “Qaytganda bosh sahifa” bilan bir xilmi?", "Ular bir-birini to‘ldiradi: biri ilova yangidan ochilganda, ikkinchisi fonda turgan ilovaga qaytganda ishlaydi."],
    ],
  },
  "Ob-havo va magnit maydon tavsiyalari": {
    steps: [
      "Bosh sahifa tepasida joylashuvingizni tanlang yoki aniqlashga ruxsat bering.",
      "Joylashuv yonidagi harorat yoki Kp belgisini bosing — to‘liq ekranli ob-havo oynasi ochiladi.",
      "Bosh sahifadagi tavsiyalar blokini o‘qing: me’yordan oshgan har bir ko‘rsatkich uchun alohida maslahat chiqadi.",
    ],
    faq: [
      ["Kp nima?", "Kp — Yer magnit maydonining bezovtalanish darajasi. U qancha yuqori bo‘lsa, magnit bo‘roni shuncha kuchli. Ob-havoga sezgir odamlar bunday kunlarda bosh og‘rig‘i yoki holsizlik sezishi mumkin."],
      ["AQI nima?", "AQI — havo sifati indeksi. Yuqori qiymat havoda chang va zararli zarralar ko‘pligini bildiradi; bunday kunlarda ochiq havoda jismoniy yuklamani kamaytirish tavsiya etiladi."],
      ["Tavsiyalar nega ko‘rinmayapti?", "Barcha ko‘rsatkichlar me’yorda bo‘lsa, ogohlantirish chiqmaydi. Blok faqat biror ko‘rsatkich oshganda paydo bo‘ladi."],
      ["Ma’lumot qayerdan olinadi?", "Ob-havo va havo sifati — Open-Meteo, geomagnit ko‘rsatkich — NOAA ma’lumotlari."],
    ],
  },
  "Simptomdan AI xizmatiga": {
    steps: [
      "Hisobingizga kiring.",
      "Bosh sahifadagi simptom tugmalaridan birini tanlang.",
      "Xohlasangiz, izoh oynasiga qachondan beri va qanday bezovta qilayotganini yozing.",
      "AI Orchestrator sahifasida tayyor so‘rovni o‘qing, kerak bo‘lsa tuzating va o‘zingiz yuboring.",
    ],
    faq: [
      ["So‘rov avtomatik yuboriladimi?", "Yo‘q. Tayyor matn faqat oynaga qo‘yiladi; uni yuborish-yubormaslikni o‘zingiz hal qilasiz."],
      ["Yozgan izohim qayerda saqlanadi?", "Izoh faqat keyingi sahifaga uzatiladi. U havola manzilida ko‘rinmaydi va telefon xotirasida saqlab qo‘yilmaydi."],
      ["AI tashxis qo‘yadimi?", "Yo‘q. AI yo‘naltiruvchi ma’lumot beradi. Xavfli belgilarda kutmasdan 103 ga qo‘ng‘iroq qiling."],
    ],
  },
  "Vital AI va Med Reels bosh sahifada": {
    steps: [
      "Bosh sahifada Vital AI kartasini bosing va kameraga ruxsat bering.",
      "O‘lchash paytida ekrandagi ko‘rsatmalarga amal qiling va qimirlamay turing.",
      "Med Reels karuselini suring va qiziq materialni bosing — video shundagina yuklanadi.",
    ],
    faq: [
      ["Kamera o‘lchovi qanchalik aniq?", "U taxminiy ko‘rsatkich beradi va tibbiy asbob o‘rnini bosmaydi. Yorug‘lik va harakat natijaga ta’sir qiladi."],
      ["Reels internetni ko‘p sarflaydimi?", "Videolar oldindan yuklanmaydi; faqat siz tanlagan material ochiladi."],
      ["Karuselda kimning materiallari chiqadi?", "Faqat moderatsiyadan o‘tgan, ommaga ochiq mutaxassis materiallari."],
    ],
  },
  "Do‘stlarni taklif qilish": {
    steps: [
      "Hisobingizga kiring.",
      "Bosh sahifadagi “Do‘stlarni taklif qilish” kartasini bosing.",
      "Ulashish usulini tanlang va havolani yuboring.",
      "Natijani Referral sahifasida kuzating.",
    ],
    faq: [
      ["Havola qayerdan olinadi?", "Kartada sizning mavjud shaxsiy havolangiz ko‘rsatiladi; sahifani ochish yangi havola yaratmaydi."],
      ["Bonus qachon va qancha beriladi?", "Miqdor va shartlar Referral sahifasida ko‘rsatilgan amaldagi qoidalar bo‘yicha hisoblanadi."],
    ],
  },
  "Premium salomatlik markazi": {
    steps: [
      "Bosh sahifani oching: spidometr umumiy holatni ko‘rsatadi.",
      "Rangli menyulardan kerakli bo‘limni tanlang.",
      "Ob-havo qatorini bosing — joriy holat, AQI, Kp va 10 kunlik prognoz to‘liq ekranda ochiladi.",
    ],
    faq: [
      ["Business paneli qayerda?", "Ekranning chap chetidagi tor yorliqda. U bosilganda rollar va e’lonlar doskasi ochiladi."],
      ["Prognoz necha kunlik?", "10 kunlik. Uzoqroq kunlar prognozi taxminiyroq bo‘lishini yodda tuting."],
    ],
  },
  "Mobil bosh sahifa": {
    steps: [
      "Telefon brauzerida med1.uz manzilini oching yoki Med ALL ilovasini ishga tushiring.",
      "Tepadan joylashuvingizni tanlang — ob-havo va e’lonlar shunga moslashadi.",
      "Pastga suring: salomatlik darajasi, bugungi reja, testlar va oila bloki ketma-ket joylashgan.",
    ],
    faq: [
      ["Kompyuterda ham shu ko‘rinish chiqadimi?", "Yo‘q. Katta ekranda sayt avvalgi tartibida ochiladi."],
      ["Ilova bilan brauzer orasida farq bormi?", "Bosh sahifa bir xil. Barmoq izi, vidjet va yopiq ilova xabarlari kabi telefon imkoniyatlari faqat ilovada ishlaydi."],
    ],
  },
  "A4 va 80 mm cheklar": {
    steps: [
      "Profil → Hujjatlar bo‘limini oching.",
      "Kerakli to‘lov chekini tanlang.",
      "Formatni tanlang: A4 — oddiy printer uchun, 80 mm — kassa lentasi uchun.",
      "Chekni yuklab oling yoki ulashing.",
    ],
    faq: [
      ["Chek haqiqiyligini qanday tekshiraman?", "Chekdagi QR kodni skanerlang — tekshiruv sahifasi to‘lov holatini ko‘rsatadi."],
      ["Tekshiruvda shaxsiy ma’lumotim ko‘rinadimi?", "Yo‘q. Tekshiruv sahifasi to‘lovchi shaxsini ham, balansni ham ko‘rsatmaydi."],
      ["Muhr o‘zgartirilganmi?", "Yo‘q. Chekda yuklangan rasmiy muhr tasviri o‘zgarishsiz ishlatiladi."],
    ],
  },
  "Android kirish va aloqa": {
    steps: [
      "Ilovaning yangi Android versiyasini o‘rnating.",
      "Barmoq izi bilan kirishni Profil → Xavfsizlik bo‘limida yoqing.",
      "Internet haqida ogohlantirish chiqsa, “Qayta urinish” tugmasini bosing.",
    ],
    faq: [
      ["Google orqali kirish ishlamasa nima qilaman?", "Ilova sizni Chrome’ga chiqarib yubormaydi. Qayta urinib ko‘ring yoki telefon raqami bilan kiring."],
      ["Internet bor, lekin “aloqa uzildi” chiqsa-chi?", "Yangi versiyada aloqa haqiqiy xavfsiz ulanish bilan tekshiriladi, shu sababli bu xato bartaraf etilgan. Eski versiyada bo‘lsangiz, ilovani yangilang."],
    ],
  },
  "Yopiq ilovadagi bildirishnomalar": {
    steps: [
      "Telefon sozlamalarida Med ALL bildirishnomalariga ruxsat bering.",
      "Ilovada Profil → Bildirishnomalar bo‘limini oching.",
      "Qurilma holatini ko‘ring; “ulanmagan” bo‘lsa, “Qayta ulash” tugmasini bosing.",
    ],
    faq: [
      ["Xabar kech kelsa sabab nima?", "Ko‘pincha telefonning quvvatni tejash rejimi fon ishini cheklaydi. Med ALL uchun bu cheklovni o‘chirib qo‘yish mumkin."],
      ["Internet bo‘lmasa xabar keladimi?", "Yo‘q, bunday xabarlar internet orqali yetkaziladi. Dori eslatmalari esa telefonning o‘zida ishlaydi va internet talab qilmaydi."],
    ],
  },
  "Avans kartaning gapiradigan xabari": {
    steps: [
      "Profil → Bildirishnomalar bo‘limida ovozli xabarlarni yoqing.",
      "Avans kartani odatdagidek to‘ldiring.",
      "To‘lov tasdiqlangach, Med ALL hisob to‘ldirilganini aytadi; yozuv bildirishnomalarda ham qoladi.",
    ],
    faq: [
      ["Ovozda summa aytiladimi?", "Maxfiylik uchun ovozli xabarlar qisqa tayyor iboralardan iborat. Aniq summa va tarixni Profil → Avans karta bo‘limida ko‘rasiz."],
      ["To‘lov qilindi, ovoz chiqmadi — nega?", "Xabar faqat to‘lov tizimi tasdiqlaganidan keyin aytiladi. Shuningdek, telefon ovozi va bildirishnoma ruxsatini tekshiring."],
    ],
  },
  "AI patologiya o‘choqlari": {
    steps: [
      "Radiologiya AI bo‘limini oching va tasvirni yuklang yoki suratga oling.",
      "Tahlil tugagach, tasvirdagi raqamli ramkalarga qarang.",
      "Har bir raqamni xulosadagi shu raqamli band bilan solishtiring.",
      "Natijani shifokoringizga ko‘rsating.",
    ],
    faq: [
      ["Ramka aniq chegarani ko‘rsatadimi?", "Yo‘q. Bu model ko‘rsatgan taxminiy soha, aniq organ chegarasi emas."],
      ["Ramka yo‘q bo‘lsa, hammasi joyidami?", "Ramka yo‘qligi kasallik yo‘qligini kafolatlamaydi. Yakuniy xulosani radiolog beradi."],
      ["Asl tasvir o‘zgaradimi?", "Yo‘q. Belgilar tasvir ustida alohida ko‘rsatiladi; asl surat o‘zgarishsiz qoladi."],
    ],
  },
  "SpineScan AI": {
    steps: [
      "Radiologiya AI bo‘limida SpineScan AI ni tanlang.",
      "Umurtqa tasvirini yuklang va proyeksiyasini ko‘rsating.",
      "Bosqichlar birin-ketin bajarilishini kuzating.",
      "Tasvir qatlamlarini yoqib-o‘chirib, belgilangan sohalarni ko‘ring.",
    ],
    faq: [
      ["Qanday tasvirlar mos keladi?", "Umurtqa pog‘onasi tekshiruvi tasvirlari. Sifatli va to‘liq tasvir natijani yaxshilaydi."],
      ["Xulosa asosida davolansam bo‘ladimi?", "Yo‘q. Xulosa yordamchi ma’lumot; davolashni faqat shifokor belgilaydi."],
    ],
  },
  "BoneScan AI": {
    steps: [
      "Radiologiya AI bo‘limida BoneScan AI ni tanlang.",
      "Suyak yoki bo‘g‘im tasvirini yuklang.",
      "Kortikal chegara, bo‘g‘im va yumshoq to‘qima bosqichlari natijasini ketma-ket o‘qing.",
    ],
    faq: [
      ["Sinishni aniqlay oladimi?", "AI shubhali sohaga e’tibor qaratishi mumkin, lekin sinish bor-yo‘qligini faqat shifokor tasdiqlaydi."],
      ["Og‘riq kuchli bo‘lsa, natijani kutaymi?", "Yo‘q. Kuchli og‘riq, shish yoki harakat cheklanganda darhol shifokorga murojaat qiling."],
    ],
  },
  "Bola AI": {
    steps: [
      "Bola AI bo‘limini oching.",
      "Bolaning yoshini va sizni bezovta qilayotgan holatni kiriting.",
      "Yordamchining aniqlashtiruvchi savollariga javob bering.",
      "Maslahatni o‘qing va ko‘rsatilgan xavf belgilariga e’tibor bering.",
    ],
    faq: [
      ["Yosh nega muhim?", "Bir xil belgi chaqaloqda va katta bolada turlicha baholanadi. Shu sababli savollar va maslahatlar to‘liq yoshga qarab tanlanadi."],
      ["Emlash ma’lumotlari hisobga olinadimi?", "Ha, bolaning o‘sish va emlash ma’lumotlari mavjud bo‘lsa, maslahatda ulardan foydalaniladi."],
      ["Dori dozasini ayta oladimi?", "Dori va dozani faqat shifokor belgilaydi. Bola AI nimaga e’tibor berish va qachon shifokorga borishni tushuntiradi."],
    ],
  },
  "Eslatmalar": {
    steps: [
      "Profil → Bildirishnomalar bo‘limida eslatma qo‘shing.",
      "Eslatma turini va vaqtlarini tanlang.",
      "Telefon so‘raganda bildirishnomaga ruxsat bering.",
      "Eslatma kelganda dorini iching yoki “10 daqiqadan keyin” ni tanlang.",
    ],
    faq: [
      ["Internet bo‘lmasa eslatma ishlaydimi?", "Ha. Eslatmalar telefonning o‘zida rejalashtiriladi."],
      ["Eslatma kelmayapti, nima qilay?", "Bildirishnoma ruxsatini va telefon quvvatni tejash rejimini tekshiring."],
      ["Kechiktirilgan eslatma yo‘qoladimi?", "Yo‘q, u 10 daqiqadan keyin qayta jiringlaydi."],
    ],
  },
  "Med Reels": {
    steps: [
      "Med Reels bo‘limini oching yoki bosh sahifadagi karuseldan material tanlang.",
      "Videoni ko‘rish uchun ustiga bosing.",
      "Mutaxassis bo‘lsangiz, tasdiqlangan hisobingizdan material yuklang — u moderatsiyadan so‘ng chiqadi.",
    ],
    faq: [
      ["Kim material joylay oladi?", "Faqat tasdiqlangan shifokor va mutaxassislar."],
      ["Material darhol ko‘rinadimi?", "Yo‘q. Avval moderatsiyadan o‘tadi; tasdiqlanmagan material ommaga ko‘rsatilmaydi."],
    ],
  },
  "Oila salomatligi": {
    steps: [
      "Profil → Oila bo‘limini oching.",
      "Oila a’zosini qo‘shing.",
      "Uning nomidan ko‘rsatkichlarni kiritib boring — bosim, harorat va boshqalar.",
      "A’zoni tanlab, har bir ko‘rsatkichning oxirgi qiymati va tarixini ko‘ring.",
    ],
    faq: [
      ["Bugun faqat bosimni kiritsam, kechagi qand ko‘rsatkichi yo‘qoladimi?", "Yo‘q. Har bir ko‘rsatkichning oxirgi qiymati alohida saqlanadi va ko‘rinib turadi."],
      ["Ma’lumotlarni kim ko‘radi?", "Faqat siz — ular sizning hisobingizga bog‘langan."],
    ],
  },
  "Gapiradigan xabarlar": {
    steps: [
      "Profil → Bildirishnomalar bo‘limida ovozli xabarlarni yoqing.",
      "Telefon ovozi yoqilganini tekshiring.",
      "Yangi xabar yoki o‘tkazma kelganda Med ALL qisqa ibora bilan xabar beradi; to‘liq matnni ilovada o‘qing.",
    ],
    faq: [
      ["Ovozda shaxsiy ma’lumot aytiladimi?", "Yo‘q. Atrofdagilar eshitishi mumkinligi sababli faqat umumiy tayyor iboralar aytiladi."],
      ["Bir xabar ikki marta aytiladimi?", "Yo‘q, bir seans ichida har bir xabar bir marta aytiladi."],
      ["Ovozni o‘chirib qo‘ysa bo‘ladimi?", "Ha, istalgan payt Profil → Bildirishnomalar bo‘limida."],
    ],
  },
};
