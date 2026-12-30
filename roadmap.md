## 2026-12-14 — Ixcham joylashuv va bosh sahifa tartibi
- [x] Joylashuv yonida harorat/Kp va mavjud ob-havo oynalariga ulanish
- [x] Spidometr va sog‘liq kartalaridan keyin tavsiyalar; barcha qolgan bloklarni saqlash
- [x] 320/384/430px telefon kengliklari, tugmalar va 1280px desktop tekshiruvi

## 2026-12-14 — Spidometr, ilova xavfsizligi va muhim bildirishnomalar
- [x] Sog‘liq spidometrini telefon ekranining to‘liq kengligiga moslash va ichki amallarini ishga tushirish
- [x] Har yangi ilova ochilishida bosh sahifadan boshlash; deep-link/bildirishnoma va orqaga navigatsiyani saqlash
- [x] Play ilovasidagi gapiradigan bildirishnomalar uchun v2 ovoz kanallari va butun ilova skrinshot himoyasi
- [x] Telefon/video qo‘ng‘iroqda rangli xavfsizlik qatlami va vaqtinchalik pauza; qaytishda avtomatik davom etish
- [x] Ob-havo, UV, AQI va Kp normadan oshganda barcha faol tavsiyalar bloki
- [x] 28 test, kirgan/kirmagan mobil va desktop brauzer, AI/Vital ichki oqimlari, build va server joylash
- [ ] Haqiqiy Play APK/AAB’da skrinshot, qo‘ng‘iroq, Health Connect va yopiq ilova ovozi — yangi build va telefon kerak

## 2026-12-12 — Mobil aniqlashtirishlar
- [x] Chap Business panelini barcha funksiyalari bilan tiklash; pastdagi takroriy rol bloki qaytmaydi
- [x] 228px spidometr kartasi, sig‘adigan 10 kun tanlovi, premium reja va tezkor amallar
- [x] Yetti hamkor reklama kartasini mavjud qo‘llanmalarga ulash
- [ ] Bepul manbaga o‘tish — MET Norway 9 kun va alohida AQI variantiga foydalanuvchi javobi kerak; Open-Meteo tijoriy free API cheklovi aniqlangan, pullik AccuWeather rad etildi
- [x] 384px mobil/1280px desktop Business, yetti hamkor, spidometr va ob-havo tanlovlari; 10 test va build OK

## 2026-12-12 — Premium mobil bosh sahifa
- [x] Bosh sahifadagi Med ALL Business rollari va chekka tugmasini olib tashlash; boshqa sahifalar va desktopga tegmaslik
- [x] Premium rangli menyular, haqiqiy 94 ball sinovida harakatlanuvchi salomatlik spidometri
- [x] Open-Meteo/NOAA ma’lumotlari bilan ob-havo, AQI, Kp va 10 kunlik to‘liq ekranlar
- [x] 16 test, telefon/ilova/desktop brauzer tekshiruvi, jonli manbalar va yangiliklar katalogi
- [ ] Haqiqiy Android qurilmasida yakuniy sinov — yangilangan `npx cap sync android` va qurilma kerak

## 2026-12-10 — Android va chek tuzatishlari
- [x] A4 uzun ID/rekvizit matni, rasmiy muhrning native HTTPS manzili; muhrsiz chekni muvaffaqiyat deb bermaslik
- [x] Internetni ichki fayl emas haqiqiy HTTPS bilan tekshirish
- [x] Bitta biometrik oynaga cheklash, bekor/xato holatida PIN; Google xatosini Chrome bilan yashirmaslik
- [x] Push tokenni hisobga qayta bog‘lash, ruxsat/ulanish holati va qayta ulash; yangiliklarga ulash
- [ ] Testlar va brauzerda A4/80mm PDF, offline qayta urinish tekshiruvi
- [ ] Play AAB haqiqiy qurilma sinovi — yangi AAB, Play imzo SHA-1 Android OAuth sozlamasi va telefon kerak

## 2026-12-09 — Ovozli avans, AI o‘choqlari va yangiliklar
- [ ] Tasdiqlangan avans to‘ldirish tranzaksiyasiga yagona bildirishnoma va ishlaydigan ovozli ijro
- [ ] Radiologiya topilmalarini tegishli tasvirda AI taxminiy ramka va raqamli o‘choq sifatida ko‘rsatish; koordinata bo‘lmasa ramka o‘ylab topmaslik
- [ ] Ilova yangilanishlari katalogini saytdagi Yangiliklar va bosh sahifadagi lentaga ulash
- [ ] Testlar, build va mobil/desktop brauzer tekshiruvi; haqiqiy to‘lov va klinik aniqlikni alohida qayd etish

## 2026-12-07 — Paynet qaytishi va Android hujjatlari
- [ ] Paynet’dan qaytganda haqiqiy Paynet tranzaksiyasini `/payment/success?payment_id=...&provider=paynet` sahifasida ochish
- [ ] Android ilovada PDF/chek/shartnomani tizimning Saqlash/Ulashish oynasi orqali saqlash; qo‘shimcha xotira ruxsati talab qilmaslik
- [ ] Android ochilishini tezlashtirish: 2,5 soniyalik splash, yengil canvas va vebga xos og‘ir qatlamlarni native’da yuklamaslik
- [ ] Tegishli testlar, mobil brauzer va build tekshiruvi; haqiqiy Paynet to‘lovi hamda yangilangan APK sinovini alohida qayd etish

## 2026-12-06 — Qorin va ko‘krak tasvir qatlamlari
- [x] Qorin bo‘shlig‘i uchun anatomik bosqichlar va ko‘p kesim/proyeksiya oynasi
- [x] Ko‘krak va qorin bosqichlarida haqiqiy tasvir piksellaridan ko‘rinadigan, diagnostik bo‘lmagan qatlamlar va asl tasvir bilan taqqoslash
- [x] 17 test, hisobda 1280/390px sakkiz bosqich, kontur/intensivlik, taqqoslash, zoom, ikki tasvir va proyeksiya; build OK. Sun’iy tasvirlar bilan interfeys tekshirildi; klinik tekshiruv/APK sinovi alohida qoladi.

## 2026-12-05 — Ko‘krak KT bosqichlari
- [x] KT sahifasida sakkiz anatomik tekshiruv bosqichi, har yuklangan kesim/proyeksiya va asl tasvirni saqlash
- [x] Barcha tasvirlarni bitta AI so‘roviga yo‘naltirish, real topilmalarni bo‘limlarga ajratish; HU/3D/segmentatsiya da’volarisiz
- [x] 13 test, hisobda uchta sinov tasviri bilan desktop/mobil sakkiz bosqich, kesim tanlovi va zoom; build OK
- [ ] Haqiqiy KT bilan klinik AI javobi va APK — haqiqiy tekshiruv tasvirlari va telefon qurilmasi kerak; sun’iy tasvirlar faqat interfeys sinovi uchun ishlatildi

## 2026-12-03 — Imzolangan Nasiya hujjatlari
- [x] Bank yaratish/tasdiqlashda hujjat manzilini serverda saqlash; tasdiqlangan shartnoma yopiq arxivda, hujjatlar va to‘lovlarda yuklash/chek
- [x] Bir martalik xabar mavjud Telegram/push yo‘liga; Telegramsiz push qurilmalari ham qo‘llanadi
- [x] Yuborilgan №68331379 HTML shartnoma asl nusxasi yopiq arxivda va o‘zgartirilmagan 4 sahifali PDF; hisobda mobil yuklash 200, anonim/boshqa hisob bloklandi, 23 test va build OK
- [ ] Ushbu shartnoma egasida Telegram/push yetkazilishi — hisobda bot ulanmagan va push qurilma yo‘q

## 2026-12-02 — Nasiya faollashtirish muddati xatosi
- [x] Bankdagi 07:35:51 UTC shartnoma 13:55 UTC da ham status 0/imzosiz; eski havolani ochishdan oldin jonli tekshirish, order ID bilan aniq tasdiqli bekor qilish → status 5 → yangi quote/rozilik; 31 test, deploy, build va hisobda 390px tasdiq/ortga tekshirildi
- [ ] Haqiqiy mijoz bank OTP oynasida yakuniy tasdiqlashi — production shartnoma bekor qilinmadi/yangi qarz yaratilmagan, OTP faqat mijoz tomonidan kiritiladi

## 2026-12-02 — Uzum Nasiya production
- [x] Production server va foydalanuvchi tasdiqlagan token; sandbox uchun alohida token, owner-scoped xavfsiz checkout
- [x] Umumiy, qabul/saqlangan bron, AI/Med Coin, avans, QR/tezkor va reklama to‘lovlarida 3/6/12 oy; 3 oy ×1.13, foiz ommaga chiqmaydi, jadval bankdan
- [x] Bank check-status → status 2 confirm → qayta bank statusi; service-only atomar settlement, bir faol buyurtma, paket/qabul/invoys/reklama/avans uchun mavjud bajarish
- [x] 34 test, Deno check, deploy va hisobda desktop/390px muddat/narx/eligibility rad javobi, overflow yo‘q, build OK
- [ ] Haqiqiy mijozning bankda imzolash → confirm → xizmat/PDF o‘qish: production qarz yaratilmadi, mijoz bankda OTP va yakuniy shartlarni tasdiqlashi kerak
- [ ] Yopiq ilovada bank shartnomalarini avtomatik solishtirish: hozir qaytish/holat tugmasi bilan tekshiriladi, background reconciliation yo‘q
- [ ] Sandbox sinovlarini qayta yoqish: alohida UZUM_NASIYA_SANDBOX_API_TOKEN kerak, production token test serverga yuborilmaydi

## 2026-12-01 — Uzum Nasiya sandbox shartnomasi
- [x] Mavjud UZUM_NASIYA_API_TOKEN faqat serverda, admin ruxsati va berilgan test server/telefon bilan ulash
- [x] Admin to‘lov sinovlariga tekshirish va uch oylik test shartnomasi tugmasi, bank WebView havolasi
- [x] 10 test, deploy va admin hisobida desktop/mobil jonli buyer tekshiruvi: status 4, limit mavjud, WebView havolasi; mobil toshish yo‘q
- [ ] Test shartnomasi yaratish va bank oynasida tasdiqlash — bank tasdiqlagan category va unit_id javobini kutadi; namunaviy ID taxmin qilinmadi, real to‘lov yoqilmadi

## 2026-11-30 — Mammografiya jonli tekshiruv
- [ ] Ochiq shaxssiz haqiqiy mammogramma bilan hisobda jonli AI tahlili va natijani tekshirish
- [ ] Sakkiz tasvir bosqichi, qatlamlar, zoom/chizg‘ich va mobil ko‘rinishni yakuniy tekshirish
- [ ] Topilgan mammografiya xatolarini tuzatish, tegishli testlar va natija/cheklovlarni qayd etish

## 2026-11-28 — Biz haqimizda: xizmatlar va to‘lov qo‘llanmalari
- [x] Hambi, Click Super App, Click, Payme, Uzum Bank, Anor Bank va Uzum Nasiya foydalanuvchi tasdig‘i bilan rasmiy hamkor sifatida; brend kartalari va yetti alohida maqola
- [x] Uch kreativ foto, mobil/desktop ko‘rinish, haqiqiy integratsiya holati, xavfsizlik izohlari va Nasiya ichki ustamasini ommaga chiqarmaslik
- [x] SEO/HowTo, 4 test, barcha yetti maqola va rasm dekodlash, mobil/desktop overflow va build tekshiruvi

## 2026-11-26 — Uzum Merchant API webhook
- [x] `/check`, `/create`, `/confirm`, `/reverse`, `/status` va Basic Auth; rasmiy xato kodlari, tiyin summasi, serviceId va order UUID validatsiyasi
- [x] Serverdagi yagona tranzaksiya holati, atomar tasdiqlash/qaytarish, 30 daqiqalik himoya, bir martalik xizmat berish va mavjud to‘lov bildirishnomasi
- [x] TAS-IX proksi fayllari, maxfiy sozlamalar, 4 unit test, rollback DB sikli, Deno tipi, haqiqiy Basic Auth bilan 9 HTTP tekshiruv va hujjat
- [ ] `pay.med1.uz/uzum/*` hali eski VDS konfiguratsiyasida 404; serverda `cd /root/med1-pay && sudo bash fix-payme-now.sh billing@med1.uz` bajarilgach tashqi URL va haqiqiy bank to‘lovini sinash

## 2026-11-26 — Har bir pullik to‘lovda rozilik
- [x] Rasmdagi uch bandli SaaS HMS oynasini har bir to‘lovda qayta ochish; bekor qilish yoki saqlash xatosida to‘lovni boshlamaslik
- [x] Shifokor/klinika broni, umumiy to‘lovlar, QR, avansdan Med Coin va Med1 TOP oqimlarini ulash; AI va bemor invoyslaridagi mavjud oynalar qayta belgilanadi
- [x] 4 rozilik testi; hisobda mobil/desktop AI xaridi, uch rozilik bazadan qayta o‘qildi, keyingi to‘lovda belgilar bo‘sh; haqiqiy to‘lov yaratilmadi

## 2026-11-26 — Telefon kalendari, Jitsi va bron QR
- [x] Telefon kalendariga qabul va eslatmalarni foydalanuvchi tasdig‘i bilan qo‘shish; umumiy .ics/native editor, tashqi shifokor va klinika bronlari, Qabullarim va eslatmalar
- [x] Video uchrashuvlarni Jitsi ilovasida ochish, ilova yo‘q bo‘lsa brauzer; qo‘ng‘iroq davomiyligi uydirilmaydi
- [x] Mobil xavfsizlik rasmlari va MED ALL ochilish yozuvini tiklash; olti HTTPS rasm dekodlandi
- [x] To‘lov roziligini tugmadan oldinga joylash; +13% hisobni saqlab faqat yakuniy narx/oyliklarni ko‘rsatish
- [x] QR orqali hisob ruxsatlari bilan qabul, shifokor va to‘lov ma’lumotlarini ochish; native localhost o‘rniga kanonik HTTPS
- [x] 17 test, build OK; hisobga kirib 27-noyabr 09:00 → to‘lov oynasi, roziliksiz tasdiqlash bloklanishi va belgilaganda ochilishi; brauzerda .ics yuklandi; noma’lum bron QR hisobda rad etildi
- [ ] Telefon kalendarida Saqlash, o‘rnatilgan Jitsi bilan ikki tomonlama uchrashuv va APK rasmlari — yangilangan APK va haqiqiy qurilma kerak, mahalliy kodni yangilab npx cap sync bajaring
- [ ] Haqiqiy bron QR orqali qabul/to‘lov ma’lumotlarini o‘qish — sinov hisobida qabul yo‘q; pullik yoki sun’iy bron yaratilmagan

## 2026-11-25 — Shifokor fotosuratlari, mobil kalendar va xarita
- [x] Fotosuratlar uchun umumiy asl manba/fallback: katalog, profil, xarita, klinika, AI tavsiya, taqqoslash, qabul va tahrirlash; o‘chgan asl surat o‘rniga ism belgisi
- [x] Mobil kalendar, mahalliy sana, tanlangan vaqtni qabul oynasiga uzatish, jadvalga mos slotlar va yuklanish xatosini ko‘rsatish
- [x] GPS qayta urinish, qo‘lda tanlangan shahar GPS tomonidan qayta almashtirilmasligi, profil manziliga yaqin masshtab, ochiq marker kartasi saqlanishi
- [x] 12 test; kirgan hisobda haqiqiy shifokor surati, 26-noyabr 09:00 tanlovi, ochiq popup, GPS (sinov koordinatasi), 384/1280 viloyat ko‘rinishi; build OK
- [ ] Manbadan o‘chgan fotosuratlarni tiklash — yuborilgan fayldagi asl URL ham 404, shifokorning yangi haqiqiy fotosurati kerak
- [ ] Haqiqiy telefon GPS/APK sinovi — yangi APK va qurilma kerak; pullik bron yaratilmadi

## 2026-11-25 — Radiologiya ko‘p proyeksiya va PDF
- [x] Barcha 8 xizmatda bir nechta tasvir/PDF tanlash, qo‘shish va o‘chirish; 12 tasvir/sahifa, har fayl 10 MB
- [x] Barcha proyeksiyalar bitta tahlilga va PDF ilovalariga; 8 xizmat serveri yangilandi
- [x] PDF shrift xatosi tuzatildi; hisobda 8 sahifa sinov namunasi bilan PDF yuklandi, xulosa va 3 ilova tekshirildi, telefon/kompyuterda overflow yo‘q
- [x] Aniqlik/tejamkorlik: proyeksiyalar bitta so‘rovda solishtiriladi; mavjud model/narx o‘zgarmadi, klinik aniqlik kafolatlanmaydi
- [ ] Haqiqiy AI xulosasi va APK kamera/saqlash sinovi — hisobda Med Coin 0 va tarif ruxsati yo‘q; yangilangan APK/telefon kerak

## 2026-11-24 — Bank hujjati va kengaytirilgan xavfsizlik tavsiyalari
- [x] Shartnoma va bank xati tahlil qilindi; 3.2.1, 3.1.4–3.1.5, 3.3.1–3.3.2 va 1-ilovaga tayangan ommaviy izoh; maxfiy rekvizitlar/fayl e’lon qilinmadi, raqamli anti-fraud limitlar shartnomada yo‘q
- [x] Yana uchta kreativ foto; to‘liq sahifada olti tavsiya, bosh sahifada uchta; PIN’ni internet oynasiga kiritmaslik aniqlashtirildi
- [x] 384×853 va 1280×1800 ko‘rinishlari tekshirildi, olti rasm dekodlandi, gorizontal toshish yo‘q; lokal CDN o‘rniga aynan yuklangan baytlar ishlatildi; build OK

## 2026-11-24 — Reels va firibgarlikdan ogohlantirish
- [x] Instagram Reels rasmiy ichki vertikal embed va 4 havola testi; umumiy profil va lenta bitta parserdan foydalanadi
- [x] Uchta yaratilgan rasm bilan /payment-safety, bosh sahifa e’loni, to‘lov oynasi va yuridik markaz ogohlantirishi
- [x] Ochiq Markaziy bank va Uzum hujjatlari tekshirildi, manbalar sahifada; shaxsiy shartnoma limitlari topilmadi, bank tasdig‘i da’vo qilinmadi
- [x] Telefon/kompyuter layout tekshirildi (CDN lokalda ishlamadi, aynan yuklangan rasm baytlari bilan); boshlang‘ich ekran yopilish xatosi tuzatildi; 13 test va build OK
- [ ] Haqiqiy Instagram ijrosi — lokal tekshiruvda Reels bazasi yuklanmadi; yopiq/o‘chirilgan yoki embed taqiqlangan postni Instagram ochmaydi

## 2026-11-22 — Referal xizmat to‘lovi va viloyat/masofa
- [ ] Tasdiqlangan qabul/xizmat to‘lovi uchun bir martalik 5 000 so‘m referal bonus; bemor soxta holat bilan bonus chiqara olmaydi
- [ ] Viloyatning to‘liq ko‘rinishi, barcha sahifalar va GPS bo‘yicha global masofa saralashi
- [ ] Referal kodini qo‘lda kiritish va kirishdan qaytishda saqlash
- [ ] Bonus/masofa testlari va haqiqiy ma’lumotlar bilan brauzer tekshiruvi

## 2026-11-21 — Referal, O‘zbekiston xaritasi, Uzum
- [ ] Taklif kodini qo‘lda kiritish, OAuth/telefon qaytishida saqlash va serverda bir marta bog‘lash
- [ ] Oldingi xaridni tekshirib, 5 000 so‘mlik bonusni foydalanuvchi tasdiqlagan meddigital1995@gmail.com hisobiga biriktirish
- [ ] Barcha hududlar, GPS, xaritani surish va barcha koordinatali shifokorlarni cheklovsiz sahifalab olish
- [ ] Uzum Bank rasmiy protokolini tekshirish va xavfsiz ulash; jonli sinov uchun merchant ruxsatlari kerak
- [ ] Uzum Nasiya 3 oy +12% kalkulyatori va rasmiy oqim; jonli sinov uchun Uzum bergan kirish ma’lumotlari kerak
- [ ] Testlar, kirgan hisobdagi tekshiruv va yakuniy qolgan to‘siqlar

## 2026-11-19 — Pullik taklif bonusi
- [ ] Taklifchiga 5 000 so‘mni ro‘yxatdan o‘tishda emas, do‘stining birinchi tasdiqlangan pullik xaridida berish; takroriy va bonusdan bonus yig‘ishni bloklash
- [ ] Bir bonus uchun bir e-mail va mavjud ilova/Telegram xabari; marketing matni va panel holatlari
- [ ] Hisobga kirgan sinov, bonus sarflash va takroriy xarid tekshiruvlari; DNS sabab e-mail yuborish blokini ko‘rsatish

## 2026-11-17 — Referral avans bonuslari
- [ ] Tasdiqlangan yangi hisobga bir marta 10 000 so‘m, taklifchiga 5 000 so‘m; server himoyasi va hamyon tarixi
- [x] Ulashish matni, bonus hisobi kartasi, saytdan taklif yuborish shakli; taklif havolasi boshqa hisobga kirib ketmaydi
- [ ] Bonus, takroriy chaqiruv va hisobga kirgan mobil/desktop oqimini tekshirish

## 2026-11-15 — Domen, batafsil AI va parolli QR
- [x] Kanonik manzillar va 2368 sahifali mavjud sitemap med1.uz ga moslandi
- [ ] Domen va QR sahifasi o‘zgarishlarini jonli chiqarish — foydalanuvchi Publish → Update tasdig‘i kerak; hozirgi sayt eski canonical/sitemapni ko‘rsatmoqda
- [x] Kosmetologiya va salomatlik assistenti uchun qisqa til direktivasi batafsil, dalilga asoslangan tahlilga almashtirildi; model/limit/narx o‘zgarmadi, ikkala funksiya deploy qilindi
- [ ] Jonli AI javob sifati — brauzer so‘rovi javob bermadi; noma’lum natijani avtomatik qayta yuborilmadi, kosmetologiya fotosi mavjud emas
- [x] Shaxsiy QR serverda bcrypt parol bilan himoyalandi; 5 xato → 10 daqiqa blok; soxta prefix tasdig‘i olib tashlandi; eski HTML AI eksporti haqiqiy ro‘yxatga olingan PDF oqimiga ulandi
- [x] Hisob egasi parol o‘rnatish → noto‘g‘ri parol rad etilishi → haqiqiy xulosa ochilishi va anonim blok sinovdan o‘tdi; vaqtinchalik sinov paroli olib tashlandi
- [x] HUMO imkoniyati tekshirildi: Uzum BaaS pul o‘tkazmasi alohida xizmat, mavjud merchant to‘lov integratsiyasi yetarli emas
- [ ] HUMO kartaga chiqarish — bankning payout/BaaS shartnomasi va tasdiqlangan kirish huquqi kerak; soxta pul chiqarish qo‘shilmadi
- [x] 6 test va avtomatik build OK

## 2026-11-14 — SEO findings
- [x] Added and verified accessible names, pharmacy logo alternative text and WebSite portal structured data; build OK
- [x] Corrected existing sitemap host; 2368 URLs validated and generation-date lastmod fallback removed
- [x] Search Console ownership and sitemap submission completed for the published Lovable site (previous turn)

## 2026-11-13 — Radiologiya kamera, PDF va xizmat rasmlari
- [x] Rentgen/KT/MRT va 7 submodulda umumiy kamera va fayl amallari ajratildi; web kamera surat olishi tekshirildi
- [x] Radiologiya JSON xulosasi PDF jadvallariga aylantirildi, joriy tahlilga yuborilgan tasvirlar proporsional ilova qilinadi; Unicode shrift va uch sahifa tekshirildi, bo‘sh sarlavhalar olib tashlandi
- [x] Tasvir sifati, to‘liq bo‘lmagan kesim va DICOM cheklovlari promptda mustahkamlandi; 8 funksiya deploy qilindi
- [x] Oddiy AI menyusidagi avvalgi rasmlar tiklandi; Click va yordam rasmlariga tegilmadi; mobil rasmlar tekshirildi
- [x] 9 test, build OK; hisobda kamera→surat va PDF yuklash tekshirildi (mahalliy CDN font testi original fayl bilan yetkazildi)
- [ ] Haqiqiy APK kamerasi va jonli AI xulosasi: yangi APK/telefon kerak, sinov hisobida Med Coin 0; eski tarixda saqlanmagan rasmlar tiklanmaydi

## 2026-11-12 — Mobil tezlik, Bola AI va eslatmalar
- [x] Mobil AI menyusi yengil katalog/rasmlardan yuklanadi; telefon tablari moslandi, pastki menyu doim ko‘rinadi
- [x] Bola AI: aniq yosh, shaxsiy kontekst, xavf belgilarini baholash
- [x] Eslatmalar: vaqt validatsiyasi, turlar, 10 daqiqaga surish va xato holatlari
- [x] 16 test, build OK; hisobga kirib Bola AI xavf belgisi, AI menyusi va bildirishnoma sozlamalari telefon ko‘rinishida tekshirildi
- [ ] Haqiqiy telefonda takroriy eslatma/surishni tekshirish: yangi APK kerak; jonli Bola AI javobi hali sinovdan o‘tmadi

## 2026-11-08 — Click, foto, ovoz va yangi xizmatlar
- [x] Click qabullari mavjud umumiy sahifaga ulandi; chat tarixi profil kabinetidan ochiladi
- [x] AI sahifalari auth refresh vaqtida mounted qoladi; Farmatsevt inputlari doim mounted, surat saqlanadi, user chat yoziladi; serverdagi assistant history hayot sikli mustahkamlandi
- [x] Click/veb uchun global yangi xabar kuzatuvi va native push ovozi; o‘tkazma iborasi, qo‘llanadigan TTS til, sinov tugmasi, qabul signali alohida
- [x] Oila monitoringi har bir a’zo oynasida; oxirgi haqiqiy qiymat/sana, bo‘sh va noto‘g‘ri qiymat validatsiyasi
- [x] Vital Bluetooth: bitta tanlov oynasi, uzilish holati, xatoda disconnect, paket tekshiruvi, bufer chegaralari
- [x] Mobil NEW belgisi, versiyali yangiliklar ro‘yxati va funksiyalarga havolalar
- [x] Med Reels lenta, haqiqiy foto/video yuklash, ijtimoiy linklar; rol/RLS, admin tekshiruvi va private storage; foto upload/read/delete hisobda tekshirildi
- [x] 22 test, build OK; hisobga kirib foto auth refreshda saqlanishi, Click nav/history, oilaviy monitoring, ovoz sozlamasi, desktop/mobile reels tekshirildi
- [ ] Jonli Farmatsevt AI javobi → tarix: sinov hisobida Med Coin yetarli emas (402); so‘rov yuborildi, mablag‘ cheklovi chetlab o‘tilmadi
- [ ] Native ovoz/Bluetooth/kamera yakuniy sinovi: yangilangan APK va haqiqiy mos BLE qurilma kerak; yopiq ilovada FCM keladi, gapiradigan ovoz faqat ilova ishlayotganda

## 2026-11-07 — Xizmat holati animatsiyalari
- [x] Texnik ishlar va yangilanishlar uchun kreativ rasmlar va e’lon sozlamasi; odatda o‘chiq, yangilanish har versiyada bir marta
- [x] AI so‘rovlari (oqimli javoblar ham), sahifa ochilishi va to‘lov tekshiruviga xizmatga mos animatsiya; soxta foizsiz, fayl maydonlari saqlanadi
- [x] 12 test, telefon/kompyuter e’lonlari va hisobga kirib haqiqiy AI so‘rovi → javob → animatsiya yopilishi tekshirildi
- [ ] Native qurilmada ko‘rish — yangi APK yig‘ilishi va telefon sinovi kerak

## 2026-11-02 — SMS kirishni qayta ishga tushirish
- [x] Cloud sog‘lom, Eskiz xizmatlari yuklandi; jonli sinovda `%d` naqsh mos kelmasligi aniqlandi
- [x] `%d` raqam maydoni tasdiqlangan naqshdan aniq render qilindi; 33 test o‘tdi, xizmatlar yuklandi, sayt tugmasidan +998992144103 ga SMS Eskiz tomonidan qabul qilindi; kod saqlanishi va noto‘g‘ri format rad etilishi tekshirildi
- [ ] Telefonga kelgan haqiqiy kod bilan kirishni yakuniy tekshirish — kodni foydalanuvchi ilovada kiritadi

## 2026-11-02 — Click ochilish tezligi
- [x] Clickka kerak bo‘lmagan bosh sahifa, mobil qobiq va global panellar boshlang‘ich yuklamadan ajratildi; mahalliy so‘rovlar 250 → 150, 10 SDK test o‘tdi
- [ ] Haqiqiy Click/ishlab turgan domenning sekin internetdagi ochilishi — qurilma sinovi kerak; sun’iy 1,6 Mbps preview sinovi 33,66 soniya, to‘liq yechim tasdiqlanmagan

## 2026-11-02 — Click to‘liq profil
- [x] /click/profile mavjud profil funksiyalarini bir xil hisob bilan ochadi; xabarlar, qabullar, AI tarix, tahlillar, retseptlar, tibbiy tarix va sharhlar to‘g‘ridan-to‘g‘ri ulandi
- [x] Telefon va kompyuterda menyu, ichki bo‘limlar va Clickka qaytish tekshirildi; hisobga kirgan holatda tahrirlash, AI tarix, xabarlar, sevimlilar va til ochildi

## 2026-11-02 — Click rasmlar va tezlik
- [x] Baza va Run kredit xarajatlari o‘lchandi; uchta sekin shifokor saralashiga indeks qo‘shildi va jonli reja tekshirildi
- [ ] Jonli rejalashtirilgan ishlar va kredit tejalishi — xavfsiz jadval ro‘yxati vositasi va keyingi solishtirma o‘lchov yo‘q
- [x] 23 yangi kreativ foto (22 modul + Orchestrator), siqilgan WebP
- [ ] Mammografiya yangi fotosi — tasvir provayderi rad etdi; mavjud foto saqlandi, foydalanuvchi qarori kerak
- [x] Click × MED ALL logotipi va sahifaga xos favicon yangilandi
- [x] Tanishtiruv tez ochiladi, ? orqali qayta ko‘riladi, mavjud Profil saqlandi
- [x] Rasmlar yengillashtirildi, ortiqcha Click global panellari olib tashlandi, tor/keng ekran tekshirildi

## 2026-11-02 — Ovoz, manbalar, AI kirish, soat, Med Coin, bot
- [x] Ochilish animatsiyasi ~5 soniyaga uzaytirildi
- [x] AI PDF: PubMed/Scopus/WoS/Cochrane/Scholar/WHO havolali "Ilmiy manbalar" jadvali; Qabullar PDF'ida signal jadvali
- [x] MED ALL ovozli iboralar (yangi xabar / AI xulosa / hisob to'ldirildi / Med Coin), qabul signali alohida; standart yoqilgan
- [x] AI sahifalari faqat tizimga kirganlarga
- [x] Vital AI: ilovada haqiqiy Bluetooth (soat), aniq xato sabablari — yangi APK kerak
- [ ] Obuna Med Coin muddati tugasa o'chirish + ogohlantirish (ilova va Telegram) — Cloud to'xtatilgan
- [ ] Bot va har kungi AI xabarlari tekshiruvi — Cloud to'xtatilgan
- [ ] Eskiz OTP yakuniy kirish sinovi — SMS yuborish ishladi; telefon egasi haqiqiy kodni ilovada kiritishi kerak
- [ ] AI server funksiyalarida kirish talabi (server tomoni) — Cloud to'xtatilgan

## 2026-10-31 — Click AI va profil
- [x] 23 AI xizmat + AI Orchestrator va mavjud profilga Click menyusini ulash; mobil/keng ekran tekshirildi
- [x] Click × MED ALL logotipi va sahifaga xos favicon; onboarding boshida, kirgan foydalanuvchilarga ham bir marta
- [x] So‘rovlar va QR hisobotlari bir xil admin manbasiga ulangan; tur filtrlari, 15 soniyali yangilash, saqlash holati; 19 test o‘tdi
- [ ] So‘rov yuborish → admin o‘qish va QR server hisobotini jonli tekshirish — Cloud hali to‘xtatilgan; haqiqiy Click qurilmasi ham kerak

## 2026-10-29 — Eskiz tasdiqlangan skrinshotga moslash
- [x] OTP 96927 matnini provayderdan olish, namunaviy kodni almashtirish va tasdiqlangan naqshni tekshirish
- [x] Qabul 96929 va AI 96928 matnlarining aniq parametr testlari — jami 31 test o‘tdi
- [x] Serverga yuklandi; jonli Eskiz `%d` naqshi moslandi va SMS yuborish sayt orqali tekshirildi (2026-11-02)

## 2026-10-28 — Click real panel
- [ ] Click so‘rovlari va ulanish hisobotlarini saqlash, admin o‘qish/javob berish
- [ ] Mavjud profil menyusi bilan Click kabineti, Clickka qaytish va Clickka mos ko‘rinish
- [ ] Server funksiyalarini ishga tushirish va hisobga kirib asosiy oqimni tekshirish
- [ ] Click avtomatik kirish va haqiqiy MiniApp to‘lovi — Click tasdiqlash xizmati, hosting va alohida Service ID kerak

## 2026-10-27 — Click paneli va davom ettirish
- [ ] /admin/partners/click: alohida Click ko‘rsatkichlari, MiniApp holati, mavjud Click to‘lov/diagnostika paneli va hamkorlar menyusidan kirish
- [ ] QR server funksiyalarini yuklash, bir martalik ulanishni tekshirish; ovoz va Vital soat tuzatishlarini tekshirish
- [ ] Haqiqiy telefonda QR/ovoz/soat sinovi — yangi APK va qurilma kerak

## 2026-10-24 — Eskiz va Click WebView
- [x] Yetti SMS uchun umumiy tekshirilgan server yuborish yordamchisi va admin matn oldindan ko‘rish; yetti yo‘lning yuborish/bloklash testlari
- [ ] So‘ralgan haqiqiy test SMS — faol hisobda admin ruxsati yo‘q (403); ruxsat chetlab o‘tilmadi
- [x] Qabul SMS parametrlari soni va yakuniy matnni tekshirish; almashtirilmagan %s yuborilishini bloklash
- [x] Eskiz aniq kod almashtirish, %w, bo‘sh joy saqlash; jonli OTP sinovi Eskiz tomonidan rad etildi
- [ ] Yetti tasdiqlangan SMS bildirishnomasi: aniq renderer va testlar tayyor; avtomatik jo‘natish yoqilmadi — telefon egasi tasdig‘i va kengaytirilgan SMS roziligi kerak, mijoz yozadigan notifications pullik yuborishni boshqarmaydi
- [x] Click uchun mavjud xizmatlarga ulangan /click sahifasi va keng/tor ekran sinovi
- [ ] Eskiz OTP yetkazilishi — kodli matn uchun Eskiz tasdig‘i kerak; boshqa yetti matn OTP emas

## 2026-10-23 — Click MiniApp
- [x] Click SDK ulash, init/ready va host mavzusi; web-session uchun xavfsiz hosting metadata o‘qish tayyor
- [x] MiniApp Click to‘lov deep linklari; oddiy web/Capacitor oqimini saqlash
- [x] SDK va to‘lov havolalarini test va brauzer orqali tekshirish — haqiqiy SDK, taqlid qilingan Android hosti; 17 test o‘tdi
- [ ] Click web-session’ni haqiqiy launch headeridan uzatish — so‘rovga mos HTML metadata qo‘sha oladigan hosting kerak
- [ ] Haqiqiy Click MiniApp to‘lovi — Click bergan alohida Service ID, xizmat faollashuvi va Click ilovasida sinov kerak; amaldagi web to‘lov ID’lari almashtirilmadi

- [x] Eskiz login/parol va tasdiqlangan matn Secrets’da; imzolangan SMS yuborish funksiyasi tayyorlandi
- [x] Eskiz SMS OTP login oqimi mavjud profillarga ulandi; Telegram kirish o‘zgarmadi — real yuborish Eskiz OTP tasdig‘iga bog‘liq (yuqorida)
- [x] 78 Med Coin bo‘lsa AI kunlik limit blokini tuzatish
- [x] Bemor tarif nomi va rangini haqiqiy obunaga mos ko‘rsatish
- [x] Click to‘lovidagi yetkazib beruvchi ma’lumoti xatosini aniqlash va checkout havolasini tuzatish
- [x] To‘lov, balans va AI foydalanishini tekshirish

- [x] Yunusova Aziza uchun 2 ta ginekologik maqola va yangilik e’loni
- [x] Samarqand davlat tibbiyot universiteti muallif/OTM sahifasi
- [x] QR-kodli nashr tasdiqnomalari va tekshiruv havolalari
- [x] Yangi sahifalar, sitemap va mobil ko‘rinishni tekshirish

- [x] Kamarova Ibodat uchun 2 ta ginekologik maqola va mavzuli rasmlar
- [x] Kamarova muallif profili, yangiliklar va Samarqand DTMU sahifasi
- [x] Kamarova nashr tasdiqnomalari va real verifikatsiya QR-kodlari
- [x] Kamarova sahifalari, PDF va QR havolalarini tekshirish
- [x] Google va e-mail autentifikatsiyasida Med1.uz brendi va logotipini tekshirish
- [x] Kirish va parol tiklash sahifalarida Med1.uz logotipini ko‘rsatish
- [ ] Google rozilik oynasida Med1.uz nomini chiqarish — Google OAuth ilovasi tasdig‘i va shaxsiy Client ID/Secret ulanishini kutmoqda

- [x] @emedinfobot telefon ulanishining takrorlanish xatosini tuzatish
- [x] @emedinfobot uchun barcha asosiy sayt bo‘limlarini qamrab oluvchi kreativ menyu yaratish
- [x] Shaxsiy kabinetni foydalanuvchi roliga mos avtomatik ochish
- [x] Yangiliklar va boshqa dinamik ma’lumotlarni botda sayt bilan avtomatik sinxronlash
- [ ] Yangiliklarni Telegram kanaliga avtomatik yuborish — kanal identifikatori va botga admin huquqi berilishini kutmoqda
- [x] Bot logotipi, tavsifi va buyruqlarini Telegram profiliga o‘rnatish
- [x] Eski OTP/xavfsizlik/to‘lov botining mavjud funksiyalarini o‘zgartirmaslik

## Bemorlar mobil ilovasi (Capacitor)
- [x] Capacitor sozlamalari (ilova nomi, status bar, klaviatura, xavfsiz chekkalar)
- [x] Pastki navigatsiya: Asosiy / AI / Yaqin / Salomatlik / Kabinet
- [x] Telefon "orqaga" tugmasi, tebranish, internet uzilishi ogohlantirishi
- [x] Pastdagi oynalar (cookie, geo, suzuvchi tugmalar) menyuni to'smaydi
- [ ] Android/iOS to'plamini yig'ish: foydalanuvchi GitHub orqali `npx cap add android/ios` bajaradi
- [x] Pastki navigatsiyani Asosiy / Xizmatlar / Med1 AI / Ensiklopediya / Kabinet ko‘rinishiga yangilash
- [x] Med1 AI pastki oynasi, tahlil jarayoni va tayyor natija holatlari
- [x] Mobil xizmatlar ro‘yxati/xaritasi, filtrlar, muassasa oynalari va GPS tanlovi
- [x] Mobil bo‘sh natija, shoshilinch xavf va oflayn/onlayn holatlari
- [x] Mobil deep linklar va ilova qayta ochilganda oxirgi xavfsiz sahifani tiklash
- [x] Pastki navigatsiya va Med1 AI oynasini ekran o‘quvchi, klaviatura va fokus boshqaruviga moslash
- [x] Xizmatlar xaritasi uchun yuklanish, bo‘sh natija, kesh va xatolik holatlari
- [x] Muassasa kartalarida ish vaqti, telefon, xizmatlar va qabulga yozilish amallari
- [x] Akkauntga bog‘langan klinika, shifokor va xizmat sevimlilari
- [x] Mutaxassislik, klinika, sana va vaqt bo‘yicha mobil shifokor qidiruvi
- [x] Med1 AI mobil oynasida 23 ta xizmat, toifalar, qidiruv va accessibility
- [x] Mobil “Barcha xizmatlar” katalogiga barcha sayt xizmatlarini toifalar va qidiruv bilan joylashtirish
- [x] Mobil bosh sahifaga 7 ta eng kerakli xizmat tezkor bloklari va katalog havolasini qo‘shish
- [x] Mobil asosiy menyu va xizmat guruhlari uchun birinchi tashrif onboardingini qo‘shish
- [x] Mobil katalog havolalari, qidiruv, onboarding va 384px/1280px ko‘rinishlarni tekshirish

- [x] Mobil katalog, tezkor bloklar va AI menyusiga saytdagi mos fotolavhalarni integratsiya qilish
- [x] Mobil foto kartalarini 384px va desktop ko‘rinishda tekshirish
- [x] Mobil tanishtiruvni to‘liq ekranli, animatsiyali foto hikoyaga aylantirish
- [x] Har bir xizmat kartasiga ko‘p kadrli batafsil taqdimot va aniq kirish amalini qo‘shish
- [x] 47 xizmatning har biri uchun 4 tadan takrorlanmas, xizmatga mos animatsion fon va kreativ sharh yaratish
- [x] Mobil xizmat tafsilotida fon ko‘rinishini kuchaytirish va 4 800+ shifokor, 1 300+ klinika, 50K+ oylik foydalanuvchi ko‘rsatkichlarini chiqarish
- [x] Mobil AI menyusidagi har bir xizmatga saytdagi funksiyalar va misollarni ko‘rsatuvchi “Batafsil” oynasini ulash
- [x] Mobil Qabullar bo‘limi: onboarding, qabul/tahlil/AI xulosa kartalari
- [x] Qabul yaqinlashganda va tahlil tayyor bo‘lganda bildirishnoma (ilovada telefon, saytda ekranda)
- [x] AI xulosalarini sana va xizmat turi bo‘yicha saralash, to‘liq natijani ochish
- [x] Qabul tarixi barcha bo‘limlardan (klinika, shifokor, diagnostika, stomatologiya va boshqalar) va eslatmalar oynasini tuzatish
- [x] "Foydali maslahatlar" bo‘limi: 8 menyu, yangi fotolar, animatsion taqdimot, "?" yo‘riqnoma

## Mobil Profil
- [x] Google/Microsoft jonli kirish boshlanishi 302 javobi, ichki qaytish manzili va Telegram kod kiritish holatlarini tekshirish/tuzatish; telefondagi yakuniy OAuth/OTP tekshiruvi alohida ochiq
- [x] So‘rovchi hisobida xavfsizlik, til va Med Coin sahifalarini brauzerda ochish — parol/sessiyalar o‘zgartirilmadi
- [x] Qabul eslatmasidan kirishdan keyin bemor qabul oynasiga qaytish va kabinet tabini saqlashni brauzerda tekshirish
- [ ] Telefon uchun Med ALL yig‘ish va haqiqiy qurilmada kirishni tekshirish — qurilma va Android/iOS loyihasi kerak
- [ ] Tashqi klinika bemori va tahlillarini rozilik bilan ulash — klinika dasturi nomi, ulanish hujjatlari va ruxsatlari kerak
- [x] Kabinet tugmasini Profil markaziga almashtirish, mavjud shaxsiy xizmatlarni ulash
- [x] Kun/tun, til, Med Coin, oila, hujjatlar, xavfsizlik va yordam amallarini ishlatish
- [x] Email, Google va Microsoft yoqilganini tekshirish; mavjud Telegram OTP kirishi, ro‘yxatdan o‘tish havolasi va kirgandan profilga qaytishni ulash
- [ ] Google/Microsoft va Telegram kirishini APK/iOS qurilmada oxirigacha sinash — native papkalar va haqiqiy qurilma mavjud emas; WebView OAuth qaytishi hali tasdiqlanmagan
- [x] Har bir profil menyusiga 3 ta yangi foto, animatsion tushuntirish va qayta ochiladigan yordam
- [x] Profilning kirgan/kirmagan holatlari, 12 ichki bo‘lim, til, kun/tun, yordam tugmasi va fotosuratlar yuklanishini brauzerda tekshirish

## Mobil referral, avans hamyon va rollar
- [x] Profilga real referral paneli, qoidalar va 3 kadrli yordam hikoyasini qo‘shish
- [x] So‘m avans hamyoni: Click/Payme to‘ldirish, serverdagi balans va kirim-chiqim (xizmat yechimi faqat server tasdiqlagan invoyslar uchun bloklangan)
- [x] Tibbiy e’lonlar hamda ish/uskuna/hamkorlik e’lonlarini alohida, moderatsiyali oqimlarda qurish
- [x] 10 ta rol tanlovi, tariflar va har rol uchun 3 kadrli kreativ animatsion foto yo‘riqnomani qo‘shish
- [x] Xizmatlar va e’lonlar filtrlarini mobil panjaraga moslash
- [ ] Mobil oqimlarni kirgan/kirmagan holatda, tor ekran va to‘lov xavfsizligi bilan tekshirish

## APK tuzatishlari (9-oktabr)
- [x] Foto yo‘q bo‘limlar (Qabullar, rol kartalari, e’lon kartalari) — foto qo‘shish
- [x] Orqaga tugmasi va “Asosiy” tugmasi (oxirgi sahifani tiklash xatosi)
- [x] Eslatmalar: ovozli kanal, aniq vaqt ruxsati, sinov eslatmasi, ilova ochiqligida kuy
- [x] Kabinet menyu (uch chiziq) tugmasini kattalashtirish va pastga qulay tugma
- [x] Click Business uslubidagi chekka “Med ALL Business” yorlig‘i: 10 rol + e’lonlar doskasi (sayt va ilova)
- [x] Ilovada Google orqali kirish (tizim brauzeri orqali) va login/parolni barmoq izi bilan eslab qolish
- [ ] Google kirish va ovozli eslatmalarni haqiqiy telefonda sinash — yangi APK va AndroidManifest qo‘shimchasi kerak

## 10-oktabr so‘rovlari
- [x] Referral havolasi ilovada localhost emas, https://med1.uz bo‘lishi (to‘lov qaytish va email havolalari ham)
- [x] E’lonlar doskasini Med1 TOP auksioniga ulash (Click/Payme orqali TOPga chiqarish, homiylik bloki alohida)
- [x] Google orqali kirish saytda — Google kalitida qaytish manzili qo‘shildi
- [x] Bildirishnomalar: yangi ovozli kanal, ilova ichida signal, Qabullar menyusida bildirishnomalar lentasi, holat tekshiruvi
- [x] Xavfsizlik: barmoq izi, PIN-kod, grafik kalit, avto-qulflash vaqti
- [x] Cookie oynasi faqat bir marta so‘ralsin
- [x] Ilova tezligini optimallashtirish
- [x] Kabinetdagi uch chiziq tugmasini pastroq va qulay joyga ko‘chirish

## 10-oktabr (2)
- [x] Ilovada Google kirish brauzersiz (telefon akkaunt tanlovi) — haqiqiy telefonda sinov va Android OAuth klienti (SHA-1) kerak
- [x] Click/Payme ilova ichida ochilishi, yopilganda balans yangilanishi
- [x] Avans kartada referral bonusni so‘mga aylantirish (kurs: admin sozlamasi)
- [x] Saytda yo‘q klinikani ulash sahifasi (dastur nomi + bemor roziligi)
- [x] Yangilanishdan keyingi “Failed to fetch dynamically imported module” xatosi — avtomatik yangilash
- [ ] Eslatma/bildirishnomalarni haqiqiy telefonda sinash — qurilma kerak
- [x] Saytni publish qilish (so‘ralgan)

## 11-oktabr so‘rovlari
- [x] “cannot add postgres_changes callbacks after subscribe()” xatosi (Qabullar, Profil) — har obunaga alohida kanal
- [x] “LocalNotifications/NativeBiometric .then() is not implemented on android” xatosi
- [x] Med ALL Business paneli mobil ekranni to‘liq qoplasin
- [x] Profilga rasm yuklash + fon/manzara tanlash (6 ta tavsiya foni + o‘z rasmi)
- [x] E’lonlar doskasida “Mening e’lonlarim” kabineti + Med1 TOP reklama kabineti
- [x] Xavfsizlik: kirilgan qurilmalar ro‘yxati, yangi qurilma kirsa ogohlantirish
- [x] Bildirishnomalar: e’lon/reklama/xavfsizlik xabarlari ulandi, filtr, saralash, sanalar bo‘yicha guruh
- [x] Mobil aqlli qidiruv (xizmatlar, ensiklopediya, Med1 AI, ovoz)
- [ ] Yangi APK’da haqiqiy telefonda sinash — qurilma kerak

## Vital AI va Psixolog AI yuz skaneri (2026-10-17)
- [x] Barmoq tekshiruvining qotib qolishini tuzatish (yashirin video to'xtab qolardi)
- [x] Yuz tekshiruvini haqiqiy yuz modeliga o'tkazish (devor/fon rad etiladi), yuz to'ri va PULS yorlig'i
- [x] Puls ritmi bahosi (normal / taxikardiya / bradikardiya / notekis)
- [x] Psixolog AI uchun yuz mimikasi tahlili, AI ga uzatish va PDF xulosa (Qabullarda ham)
- [ ] Yuz orqali kirish — foydalanuvchi qarorini kutmoqda (telefonning o'z Face Unlock'i tavsiya etilgan)
- [ ] Haqiqiy telefonda sinov — foydalanuvchi yangi APK yig'ishi kerak

## 2026-10-20 so‘rov
- [x] Yangi shifokorlar: qabulga yozilish, chat, video, sharh, taqqoslash — mobil versiyaga moslash (chat mobilda ochilmayapti)
- [x] Vital AI barmoq: kamera almashtirishda faqat orqa kameralar, fonarga eng yaqin linzani avtomatik topish (Note 14)
- [x] Vital AI PDF: rangli jadval va salomatlik holatiga qarab ogohlantiruvchi rang
- [x] Barcha bildirishnomalarni (xavfsizlik ham) Telegramga yuborish
- [x] Telegramda admin panel, statistika, yuborilgan xabarlar va qo‘shimcha tugmalar (@oak2019)
- [x] Qabullar bo‘limidagi AI xulosalarni mobilga moslash

## 2026-10-21 — Shifokorlar, Farmatsevt AI, oflayn ekran
- [x] Yangi shifokorlarga sharh (FK xatosi tuzatildi), sevimli, taqqoslash, ulashish
- [x] Har bir shifokor sahifasida mutaxassislikka mos Med AI tavsiyalari
- [x] Platforma shifokorlariga chat/video/savol/qabul so‘rovlari (bildirishnoma + Telegram)
- [x] Xizmatlar, narxlar, bron, kalendar, tavsiya etilgan tahlillar — mobil moslash
- [x] Farmatsevt AI: dori qadog‘i/retsept/yaroqlilik skaneri, dorilarim, tezkor vositalar
- [x] Med1 uslubidagi "Internet aloqasi uzildi" ekrani
- [x] Shifokor kabinetida kelgan so‘rovlarga javob berish ro‘yxati

## 2026-10-22 — Kabinet va AI xulosalari
- [x] Kabinetda klinika, shifokor va xizmat sevimlilarini birlashtirish — hisobda saqlash/qayta ochish tekshirildi
- [x] Profil raqamini fon ostida qolmasdan ko‘rsatish — matn banner ustida, qatordan chiqish tuzatildi
- [x] AI xulosalarida manba va tavsiya mutaxassis, PDFlarda barqaror jadvallar — uzun qatorlar va takroriy sarlavhalar tekshirildi
- [x] Shifokor bilan himoyalangan chat va Jitsi video oqimini tiklash — bemor yuborishi va serverda maxfiy belgi tekshirildi
- [x] Bola parvarishi AI uchun yoshga mos xavfsiz tavsiyalar — jonli javobda pediatr va tekshirilmagan manba belgisi tasdiqlandi
- [ ] Jitsi konferensiyasi va ikki tomonlama shifokor javobini haqiqiy telefonda sinash — shifokor ishtiroki va yangi APK kerak

## 2026-10-22 — PDF namuna ko‘rinishi
- [x] Vital PDF: holat ranglari, ko‘rsatkichlar jadvali, pastda oddiy xulosa va PPG ritm bezagi; ikki sahifa ko‘rib tekshirildi, ortiqcha bo‘shliq va takroriy manbalar tuzatildi; 11 test o‘tdi

## 5-noyabr karta, chek va AI mobil tuzatishlari
- [x] Avans kartada to‘ldirish va katalog narxlari bo‘yicha Med Coin xaridi; serverda paket, balans, idempotent hisob-kitob va mavjud muddatli grantlar
- [x] Haqiqiy karta operatsiyasi QR verifikatsiyasi jonli tasdiqlandi; A4/80mm cheklar yuborilgan aniq muhr bilan ko‘rildi
- [x] Kamera qulflash himoyasi erta yuklanadi; kosmetologiya rasm inputi va tanlangan foto tab almashtirganda saqlanadi; mobil menyular ajratildi
- [x] Click AI ? yordami ochilishi tekshirildi; inline va kechikkan fullscreen reklama chaqiruvlari Clickda cheklangan
- [x] Mobil/desktop overflow yo‘q; foto qaytib ko‘rindi va mablag‘ yetishmasa xarid serverda rad etildi
- [ ] Yakuniy haqiqiy pul xaridi/to‘ldirish — sinov hisobida avans balans 0; foydalanuvchi to‘lovni tasdiqlashi kerak
- [ ] Native kamera va qolgan barcha AI ichki oqimlari haqiqiy telefonda — yangi APK va qurilma kerak; mahalliy kodni yangilab npx cap sync bajaring

## 2026-12-12 — Mobil kartalar kengligi
- [x] Chapdagi ortiqcha bo‘shliqni olib tashlash va menyularni kattaroq ko‘rinishga moslash
- [x] Business paneli, 320/384/430 px telefon kengliklari va kompyuter sahifasini tekshirish

## 2026-11-23 — Xarita, referal, Uzum Nasiya
- [ ] Viloyat chegarasi va barcha shifokorlarni bemor GPS masofasi bo‘yicha saralash; mobil/desktop sinov
- [ ] Tasdiqlangan qabul/xizmat to‘lovi uchun bir martalik 5 000 so‘m referal bonusi; server sinovi
- [ ] Uzum Nasiya 3 oylik +13% hisob va to‘lov oynasi
- [ ] Uzum Bank/Nasiya haqiqiy to‘lov — provayder kalitlari va sinov tasdig‘i kerak

## 2026-12-12 — Rolga asoslangan telefon kirishi
- [x] SMS/Telegram uchun tasdiqlangan koddan keyin xavfsiz hisob va rol tanlash
- [x] Barcha hisob rollari, kabinet almashtirish va ro‘yxatdan o‘tishga noto‘g‘ri yo‘naltirishni tuzatish
- [x] Xavfsizlik testlari, brauzer sinovi va funksiyalarni joylash (SMS/Telegram tanlov javoblari sinovda taqlid qilindi; haqiqiy SMS yetkazilishi tekshirilmadi)

## 2026-12-13 — Jalb qiluvchi bosh sahifa
- [x] Mavjud bloklarni saqlab simptom tanlovini va Vital AI chaqiruvini qo‘shish
- [x] Haqiqiy ommaviy Med Reels, materiallar soni va referral kartasi; onlayn shifokorlar yoki yangi Med Coin mukofoti o‘ylab topilmadi
- [x] 320/384/430px va desktop brauzer; real hisobdagi simptom uzatilishi, real 3 ommaviy material, taqlid qilingan video oynasi va 5 test
- [ ] Haqiqiy APK kamera sinovi — yangilangan APK va telefon kerak

## 2026-12-15 — Uyqu indeksi, qo‘ng‘iroq qulfi, bosh sahifaga qaytish
- [x] Uyqu indeksi hisobi, soatdan avtomatik import (fazalar, tungi puls), qo‘lda kiritish, /sleep sahifasi va bosh sahifa kartasi
- [x] Qo‘ng‘iroq paytidagi haqiqiy qulf (Android CallState) va oddiy chiqib-kirishdagi miltillashni olib tashlash
- [x] Ilovaga qaytganda bosh sahifa; to‘lov, kirish, kamera va bildirishnoma manzillari saqlanadi
- [ ] Haqiqiy telefonda qo‘ng‘iroq qulfi va soat ma’lumoti sinovi — yangi AAB va qurilma kerak
- [ ] 22:00 uyqu eslatmasi — hali qo‘shilmagan

## 2026-12-17 — Android bosh ekran vidjeti
- [x] 4×2 vidjet (bal, keyingi dori vaqti, bugungi qabul vaqti), cho‘zilganda kengaytirilgan ko‘rinish, tungi rejim, nomlarsiz
- [x] “Ichdim” ilovani ochmasdan belgilaydi; eslatmalar ro‘yxati shu belgilarni ko‘rsatadi va o‘zgartiradi
- [x] Vidjet kodi har `cap sync`dan keyin avtomatik o‘rnatiladi; kod va ko‘rinish fayllari Android vositalari bilan tekshirildi
- [ ] Haqiqiy telefonda vidjet sinovi — yangi AAB va qurilma kerak

## 2026-12-20 — Uch yo‘nalishni yakunlash
- [x] Yangiliklar ro‘yxati, maqola va bosh sahifa vitrinasi — mavjud yaratilgan suratlar bilan
- [x] Uyqu avtomatik holati, import xatolari va tegishli testlar
- [x] Xavfsiz huquqiy murojaat, admin ko‘rib chiqishi, profil yashirish va hujjat izohlari
- [x] Brauzer, testlar va yakuniy tekshiruv
- [ ] Haqiqiy Android uyqu sinovi — telefon va soat ma’lumoti kerak
- [x] Har bir ilova yangiligi uchun alohida batafsil maqola (surat, qadam-baqadam, savol-javob) va sinovi
- [ ] Kirgan hisob bilan murojaat yuborish va administrator qarori — sinov hisobi kerak

## 2026-12-24 — Shifokor sahifalari qidiruvda
- [x] Barcha ochiq shifokor sahifalari Google/Yandex’da ko‘rinadi; faqat olib tashlangan profil «topilmadi» sifatida yashirin (brauzerda tekshirildi)
- [ ] Saytni qayta nashr qilish — foydalanuvchi Publish bosishi kerak

## 2026-12-24 — Click yopiq MiniApp, 1-bosqich
- [x] Yengil premium AI katalogi va /click ichidagi navigatsiya; sayt qatlamlarini chiqarish
- [x] Click get-user tekshiruvi va xavfsiz hosting handoff hujjati
- [x] 1 000 so‘m test xizmat ko‘rinishi va refund tartibi; autentifikatsiya tayyor bo‘lmaguncha to‘lov yopiq
- [x] Testlar, mobil/desktop brauzer va asosiy sayt regressiyasi
- [ ] Jonli Click identifikatsiyasi/to‘lov — MiniApp API key, request-aware hosting, Click MiniApp ID va tasdiqlangan hisob bog‘lanishi kerak

## 2026-12-24 — Click qobig‘i: to‘liq funksiyalar
- [x] AI xizmatlari, Qabullar, Profil, Yordam va yuridik hujjatlar qobiq ichida; eski pastki menyu va Business paneli Click’da chiqmaydi
- [x] 4 bosqichli tanishtiruv va shartlarni qabul qilish; har bir AI xizmatida «?» yordam
- [x] Sinov to‘lovi (pul yechilmaydi) va sinov qaytarish; haqiqiy to‘lov uchun qaytarish so‘rovi
- [x] Click orqali avtomatik kirish xizmati (kirish funksiyasi joylandi)
- [ ] Click orqali kirishni jonli sinash — Click One’dan MiniApp API kaliti va MiniApp manzilini kirish funksiyasiga yo‘naltirish kerak
- [ ] Haqiqiy 1 000 so‘m Click to‘lovi va qaytarishni Click ichida yakuniy sinash — MiniApp ID (`117255`) ulandi; xizmat faollashtirilishi kerak
- [ ] Saytni qayta nashr qilish — foydalanuvchi Publish bosishi kerak

## 2026-12-24 — Click MiniApp: xulosalar, hujjatlar, 3 til, narxlar
- [x] AI xulosalar saqlanishi (AI Shifokor chati ham) va PDF; bosh sahifada «AI xulosalarim» (brauzerda sinaldi)
- [x] MiniApp uchun 5 ta yuridik hujjat 3 tilda, bosh sahifa pastida havolalar va MChJ ma’lumotlari
- [x] Qobiq ekranlari uz/ru/en; 52 ta savol-javob toifa va qidiruv bilan
- [x] Click ichidagi Med Coin narxlari: 18 000 / 69 000 / 139 000 so‘m
- [ ] Hali faqat o‘zbekcha: «Qabullar» ekrani, «?» fotoli yordam matnlari, murojaat yuborish shakli — foydalanuvchi tasdig‘ini kutadi
- [ ] Yuridik hujjatlarni yurist ko‘rigidan o‘tkazish; MChJ yuridik manzili va bank rekvizitlari — foydalanuvchidan kerak

## 2026-12-26 — Click batafsil hujjatlarini yakunlash
- [ ] Yetishmayotgan tibbiy ogohlantirish RU/EN, to‘lov va Med Coin UZ/RU/EN matnlarini to‘ldirish
- [ ] Beshta hujjatning uch tildagi hajmi, mundarijasi va telefon/kompyuterda ochilishini tekshirish
- [ ] Tasdiqlangan 18 yosh va ota-ona nazorati qoidasini saqlash; til ustuvorligi javobiga moslash
- [ ] Yurist ko‘rigi, aniq yuridik manzil va bank rekvizitlari — foydalanuvchidan kerak

## 2026-12-27 — Click: kim uchun, tibbiy rozilik va ma’lumotlar qo‘llanmasi
- [x] Har bir AI xizmati oldidan «o‘zim / farzandim» tanlovi va alohida salomatlik roziligi; hisobda elektron hujjat sifatida saqlash, qaytarib olish
- [x] «Tibbiy ma’lumotlar qo‘llanmasi»: xizmatlar bo‘yicha ma’lumotlar, olinmaydigan ma’lumotlar, bolalar qoidasi, roziliklarim (uz/ru/en)
- [ ] Tanlangan «kim uchun» qiymatini AI so‘roviga uzatish — hozir faqat rozilik yozuvida saqlanadi
- [ ] Radiologiyadan boshqa foto yuklashlarda (tahlil, teri, dori) fayl ichidagi yashirin ma’lumot tozalanishini tekshirish

## 2026-12-29 — Click to‘lovi rasmiy qo‘llanmaga moslandi
- [x] To‘lov havolasi serverda qo‘llanma bo‘yicha quriladi (mid, auth/hide_cross/show_header, sahifa oxirida); to‘lovdan keyin kirish xizmati orqali qaytadi; qobiq boshqa saytga chiqmaydi
- [x] Avtorizatsiya tokeni `click_mini_app_token` nomi bilan saqlangan; kirish xizmati shu nomni ham o‘qiydi
- [x] `CLICK_MINIAPP_ID = 117255` ochiq server sozlamasiga qo‘shildi; qaytish havolasidagi `mid` sinov bilan tekshirildi
- [ ] Click One’da MiniApp manzili kirish xizmatiga qo‘yilishi va haqiqiy Click ichida kirish + 1 000 so‘m to‘lov sinovi

## 2026-12-29 — Parhez va harakat (mobil)
- [x] Bosh sahifa bloki, «Ovqat va suv», «Batafsil», «Ovqat qo‘shish», «Parhez stoli», «Natijalarim», «Sport rejimi», «Mashq jarayonida» sahifalari
- [x] Parhez stolini shifokor tasdiqlashi (`/diet-review`), haftalik PDF hisobot
- [ ] Haqiqiy telefonda sinash: suratdan taom aniqlash, shtrix-kod kamerasi, Bluetooth puls datchigi, PDF ulashish oynasi
- [ ] Shifokor hisobi bilan tasdiqlash oqimini boshidan oxirigacha sinash
- [ ] Qadam va masofani mashq vaqtida jonli o‘qish (hozir yo‘q)

## 2026-12-30 — Parhez va harakat: APK tuzatishlari va barcha parhez stollari
- [x] Barcha parhez stollari №0–№15 va variantlari (1a, 5p, 7b, 10s …) ma’lumoti, kunlik me’yorlari va bazada saqlanishi; kundalik me’yorlari tanlangan variantga qarab hisoblanadi
- [x] Yangiliklar uchun 6 ta rasm yaratildi (`src/assets/news/app/pn-*.webp`) — maqolalarga hali ulanmagan
- [ ] AI Fitnes so‘rovnomasi: to‘q premium, o‘zbekcha, «Avval taom tanlang»ni to‘smaydigan panel; «Oila a’zom uchun» (bazada ruxsat qo‘shilgan) — kredit kerak
- [ ] Pastki tugmalar paneli va pastki menyuning to‘q ko‘rinishi, Android xavfsiz zonasi — kredit kerak
- [ ] Shtrix-kod: ilovada Android skaneri, brauzerda jonli kamera (kutubxonalar o‘rnatilgan, ulanmagan) — kredit kerak
- [ ] Ovoz: yozib olib serverda matnga aylantirish — kredit kerak
- [ ] Parhez stoli sahifasida variantlar, me’yorlar jadvali va 16 stolli to‘r ko‘rinishi — kredit kerak
- [ ] Yangiliklar: 6 ta maqola yozish va rasmlarni ulash — kredit kerak
- [ ] Parhez stollari qiymatlarini dietolog ko‘rigidan o‘tkazish — foydalanuvchidan kerak
