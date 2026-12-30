import type { MealType } from "./nutrition";

/** Base number of a Pevzner table (0–15); variants such as "5p" or "10s" share it. */
export type TableNo = number;
export type TableCode = string;
export type Norms = { kcal: number; protein: number; fat: number; carbs: number; salt: number; sugar: number; /** litres a day; null when only the doctor sets it */ fluid: number | null; meals: string };
export type DietTable = { code: TableCode; no: TableNo; organ: string; condition: string; purpose: string; norms: Norms; allowed: string[]; limited: string[]; menu: Record<MealType, string>; note?: string };

type Row = [code: string, organ: string, condition: string, purpose: string, norms: [kcal: number, protein: number, fat: number, carbs: number, salt: number, sugar: number, fluid: number | null, meals: string], allowed: string[], limited: string[], menu: [string, string, string, string], note?: string];

/**
 * Pevzner diet tables №0–№15 with their variants, in short.
 * Daily norms and food lists are general reference values awaiting a dietitian's review; the doctor sets the final diet.
 */
const ROWS: Row[] = [
  ["0a", "Operatsiyadan keyin", "Operatsiyadan keyingi davr", "Oshqozon-ichak operatsiyasidan keyingi dastlabki kunlar uchun — faqat suyuq taom", [1000, 5, 15, 150, 1, 30, 2, "7–8"],
    ["Yog‘siz go‘sht qaynatmasi", "Guruch qaynatmasi", "Suyultirilgan meva sharbati", "Kisel, jele", "Na’matak damlamasi"], ["Har qanday quyuq taom", "Sut va qaymoq", "Gazli ichimlik", "Non", "Sabzavot va meva bo‘laklari"],
    ["Guruch qaynatmasi, kisel", "Yog‘siz go‘sht qaynatmasi", "Na’matak damlamasi", "Meva jelesi"], "Faqat shifokor tayinlaganda, odatda 2–3 kun."],
  ["0b", "Operatsiyadan keyin", "Operatsiyadan keyingi davr", "№0a dan keyingi bosqich — ezilgan va suyuq bo‘tqali ovqat", [1600, 45, 45, 250, 4, 30, 2, "6"],
    ["Suyuq ezilgan bo‘tqa", "Shilimshiq sho‘rva", "Bug‘da omlet", "Go‘sht yoki baliq pyuresi", "Meva kiseli"], ["Non va xamir", "Xom sabzavot", "Qovurilgan taom", "Yog‘li go‘sht", "Gazli ichimlik"],
    ["Suyuq guruch bo‘tqasi, bug‘da omlet", "Shilimshiq sho‘rva, go‘sht pyuresi", "Kisel", "Suyuq grechka bo‘tqasi, baliq pyuresi"], "Faqat shifokor tayinlaganda."],
  ["0v", "Operatsiyadan keyin", "Operatsiyadan keyingi davr", "Odatiy ovqatga o‘tish bosqichi — ezilgan, to‘yimli taom", [2200, 85, 65, 320, 6, 40, 1.5, "6"],
    ["Sho‘rva-pyure", "Bug‘da kotlet", "Tvorog, qatiq", "Pishirilgan olma", "Oq non qotirmasi (100 g gacha)"], ["Qovurilgan va achchiq", "Xom sabzavot", "Dukkaklilar", "Yangi non", "Dudlangan mahsulot"],
    ["Ezilgan suli bo‘tqasi, tvorog", "Sho‘rva-pyure, bug‘da kotlet", "Pishirilgan olma", "Qaynatilgan baliq, pyure"], "Faqat shifokor tayinlaganda."],

  ["1", "Oshqozon", "Oshqozon", "Oshqozon va o‘n ikki barmoq ichakni avaylash uchun", [2200, 90, 70, 264, 6, 40, 1.5, "5–6"],
    ["Suyuq bo‘tqalar", "Bug‘da kotlet", "Qaynatilgan sabzavot", "Sut, tvorog", "Kechagi non"], ["Achchiq va nordon", "Qovurilgan taom", "Gazli ichimlik", "Qahva", "Dudlangan mahsulot"],
    ["Suli bo‘tqasi, yumshoq tuxum", "Sabzavotli sho‘rva, bug‘da kotlet", "Pishirilgan olma", "Qaynatilgan baliq, pyure"]],
  ["1a", "Oshqozon", "Yara xuruji", "Yara yoki gastrit keskin xuruj qilganda — eng yumshoq, suyuq va ezilgan taom", [1900, 80, 80, 200, 8, 30, 1.5, "6"],
    ["Shilimshiq sho‘rva", "Suyuq sutli bo‘tqa", "Bug‘da omlet", "Bug‘da go‘sht suflesi", "Sut, kisel"], ["Non va xamir", "Sabzavot va xom meva", "Pishloq, qatiq", "Qovurilgan taom", "Qahva, gazli ichimlik"],
    ["Suyuq manniy bo‘tqa, sut", "Shilimshiq guruch sho‘rvasi, go‘sht suflesi", "Kisel", "Bug‘da omlet, sut"], "Odatda bir necha kun, keyin №1b ga o‘tiladi."],
  ["1b", "Oshqozon", "Yara tuzalayotganda", "Xuruj pasayganda — №1a dan №1 ga o‘tish bosqichi", [2500, 90, 90, 300, 8, 40, 1.5, "6"],
    ["Ezilgan bo‘tqa", "Bug‘da kotlet va knel", "Sabzavot pyuresi", "Oq non qotirmasi (100 g gacha)", "Sut, tvorog suflesi"], ["Yangi non", "Xom sabzavot", "Achchiq va nordon", "Qovurilgan taom", "Qahva"],
    ["Ezilgan guruch bo‘tqasi, yumshoq tuxum", "Ezilgan sabzavotli sho‘rva, bug‘da kotlet", "Sut, qotirma", "Baliq knel, kartoshka pyuresi"]],

  ["2", "Gastrit", "Kam kislotali gastrit", "Oshqozon shirasi kam ajralganda — hazmni yumshoq rag‘batlantirish uchun", [2400, 90, 80, 330, 8, 40, 1.5, "4–5"],
    ["Go‘sht va baliq qaynatmasidagi sho‘rva", "Qaynatilgan yoki qobiqsiz qovurilgan go‘sht", "Qatiq, kefir", "Pishirilgan sabzavot", "Kechagi non"], ["Yog‘li go‘sht", "Dukkaklilar", "Achchiq ziravor", "Yangi issiq non", "Dag‘al xom sabzavot"],
    ["Suli bo‘tqasi, pishloq", "Go‘sht qaynatmasidagi sho‘rva, kotlet", "Kefir, pishirilgan olma", "Qaynatilgan baliq, sabzavot"]],
  ["3", "Qabziyat", "Surunkali qabziyat", "Ichak harakatini kuchaytirish uchun — kletchatkaga boy ovqat", [2400, 90, 80, 330, 8, 40, 1.8, "4–6"],
    ["Xom va qaynatilgan sabzavot", "Qora olxo‘ri, o‘rik qoqi", "Kepakli non", "Grechka, arpa yormasi", "Qatiq, kefir"], ["Oq non va xamir", "Guruch, manniy", "Achchiq choy, kakao", "Kisel", "Shokolad"],
    ["Grechka, sabzavot salati", "Sabzavotli sho‘rva, qaynatilgan go‘sht", "Qora olxo‘ri, kefir", "Dimlangan sabzavot, baliq"]],
  ["4", "Ichak", "Ich ketishi", "Ichak yallig‘lanishi va ich ketishida — ichakni avaylash uchun", [2000, 90, 70, 250, 8, 30, 1.8, "5–6"],
    ["Guruch qaynatmasi va bo‘tqasi", "Oq non qotirmasi", "Bug‘da kotlet", "Yog‘siz tvorog", "Qora choy, behi qaynatmasi"], ["Sut", "Xom sabzavot va meva", "Yog‘li va qovurilgan", "Dukkaklilar", "Shirinlik, gazli ichimlik"],
    ["Suvda guruch bo‘tqasi, qotirma", "Guruchli yog‘siz sho‘rva, bug‘da kotlet", "Behi kiseli", "Bug‘da baliq, grechka (ezilgan)"], "Odatda 3–5 kun; suyuqlik yo‘qotilganda shifokorga murojaat qiling."],
  ["4a", "Ichak", "Bijg‘ishli kolit", "Ichakda bijg‘ish kuchli bo‘lganda — uglevod kamaytirilgan variant", [1600, 100, 50, 150, 8, 15, 1.5, "5–6"],
    ["Bug‘da go‘sht va baliq", "Yog‘siz tvorog", "Yumshoq tuxum", "Yog‘siz qaynatma", "Qora choy"], ["Non va yormalar (cheklangan)", "Sut", "Shirinlik va meva", "Sabzavot", "Dukkaklilar"],
    ["Bug‘da omlet, tvorog", "Yog‘siz qaynatma, go‘sht suflesi", "Tvorog", "Bug‘da baliq"], "Qisqa muddatga, faqat shifokor nazoratida."],
  ["4b", "Ichak", "Ichak kasalligi sokinlashganda", "Xuruj pasayganda — ezilgan, lekin to‘yimli ovqat", [2800, 100, 100, 400, 8, 40, 1.5, "5–6"],
    ["Ezilgan bo‘tqalar", "Qaynatilgan go‘sht va baliq", "Sabzavot pyuresi", "Kechagi oq non", "Nordon bo‘lmagan tvorog, kefir"], ["Xom sabzavot", "Dukkaklilar", "Yog‘li va qovurilgan", "Qora non", "Achchiq ziravor"],
    ["Ezilgan suli bo‘tqasi, tvorog", "Ezilgan sabzavotli sho‘rva, bug‘da kotlet", "Pishirilgan olma", "Qaynatilgan baliq, kartoshka pyuresi"]],
  ["4v", "Ichak", "Ichak tiklanayotganda", "Tuzalish davrida — odatiy ovqatga o‘tish, ezilmagan taom", [2900, 100, 100, 400, 8, 40, 1.5, "5"],
    ["Qaynatilgan va dimlangan taom", "Yumshoq sabzavot", "Pishgan shirin meva", "Kechagi non", "Qatiq, kefir"], ["Karam, turp, piyoz (xom)", "Dukkaklilar", "Yog‘li go‘sht", "Dudlangan mahsulot", "Gazli ichimlik"],
    ["Grechka, yumshoq tuxum", "Sabzavotli sho‘rva, qaynatilgan mol go‘shti", "Kefir, pishgan nok", "Dimlangan sabzavot, baliq"]],

  ["5", "Jigar", "Jigar", "Jigar va o‘t yo‘llari yukini kamaytirish uchun", [2200, 80, 60, 288, 8, 40, 1.8, "5"],
    ["Yog‘siz go‘sht va baliq", "Sabzavot va mevalar", "Bo‘tqalar", "Yog‘siz sut mahsulotlari", "O‘simlik yog‘i"], ["Yog‘li va qovurilgan", "Dumba, charvi", "Achchiq ziravor", "Shokolad", "Spirtli ichimlik"],
    ["Grechka, yog‘siz tvorog", "Sabzavotli sho‘rva, qaynatilgan tovuq", "Olma yoki kefir", "Bug‘da baliq, sabzavot"]],
  ["5a", "Jigar", "O‘tkir gepatit, xoletsistit", "Jigar yoki o‘t pufagi o‘tkir yallig‘langanda — №5 ning ezilgan varianti", [2500, 90, 70, 350, 8, 40, 2, "5–6"],
    ["Ezilgan sabzavotli sho‘rva", "Bug‘da kotlet va sufle", "Ezilgan bo‘tqa", "Yog‘siz tvorog", "Pishirilgan olma"], ["Qovurilgan taom", "Go‘sht qaynatmasi", "Xom dag‘al sabzavot", "Yog‘li mahsulot", "Spirtli ichimlik"],
    ["Ezilgan guruch bo‘tqasi, tvorog", "Ezilgan sabzavotli sho‘rva, bug‘da kotlet", "Pishirilgan olma", "Bug‘da baliq, sabzavot pyuresi"]],
  ["5p", "Oshqozon osti bezi", "Pankreatit", "Surunkali pankreatitda — oqsili ko‘p, yog‘ va shakari kam ovqat", [2500, 110, 80, 350, 8, 30, 1.5, "5–6"],
    ["Yog‘siz go‘sht va baliq (bug‘da)", "Yog‘siz tvorog", "Ezilgan bo‘tqa", "Qaynatilgan sabzavot", "Oq non qotirmasi"], ["Yog‘li va qovurilgan", "Go‘sht qaynatmasi", "Shirinlik, asal", "Xom karam, dukkaklilar", "Spirtli ichimlik"],
    ["Suli bo‘tqasi, bug‘da omlet", "Sabzavotli sho‘rva-pyure, bug‘da tovuq", "Yog‘siz tvorog", "Bug‘da baliq, kartoshka pyuresi"], "Xuruj paytida ovqatni faqat shifokor belgilaydi."],

  ["6", "Podagra", "Podagra", "Podagra va siydik kislotasi toshlarida — purinni kamaytirish uchun", [2700, 70, 80, 400, 8, 40, 2, "4–5"],
    ["Sut mahsulotlari", "Sabzavot va mevalar", "Yormalar, non", "Tuxum (kuniga 1 ta)", "Ko‘p suyuqlik"], ["Ichki a’zolar (jigar, buyrak)", "Go‘sht va baliq qaynatmasi", "Dukkaklilar, qo‘ziqorin", "Dudlangan mahsulot", "Spirtli ichimlik"],
    ["Sutli suli bo‘tqasi, olma", "Sabzavotli sho‘rva, qaynatilgan tovuq (haftada 2–3 marta)", "Qatiq, meva", "Sabzavotli ragu, tvorog"]],

  ["7", "Buyrak", "Buyrak", "Buyrak yukini kamaytirish va shishni nazorat qilish uchun", [2200, 60, 70, 288, 3, 40, null, "4–5"],
    ["Tuzsiz non", "Sabzavot va mevalar", "Guruch, makaron", "Qaynatilgan go‘sht (me’yorida)", "Sut mahsulotlari"], ["Tuz va tuzlamalar", "Kolbasa, konserva", "Sho‘r pishloq", "Go‘sht qaynatmasi", "Gazli mineral suv"],
    ["Tuzsiz guruch bo‘tqasi, olma", "Sabzavotli sho‘rva (tuzsiz), qaynatilgan tovuq", "Qatiq", "Dimlangan sabzavot, tuxum"]],
  ["7a", "Buyrak", "O‘tkir nefrit", "Buyrak o‘tkir yallig‘langanda yoki yetishmovchiligi og‘ir bo‘lganda — tuzsiz, oqsili juda kam", [2100, 20, 80, 350, 0.5, 40, null, "5–6"],
    ["Tuzsiz oqsilsiz non", "Sabzavot va mevalar", "Sago, guruch (cheklangan)", "Sariyog‘, o‘simlik yog‘i", "Shakar, asal, murabbo"], ["Tuz (umuman qo‘shilmaydi)", "Go‘sht va baliq (juda cheklangan)", "Dukkaklilar", "Pishloq", "Qaynatmalar"],
    ["Sabzavot salati, tuzsiz non", "Tuzsiz sabzavotli sho‘rva, qaynatilgan kartoshka", "Pishirilgan olma", "Sabzavotli ragu, sago bo‘tqasi"], "Faqat shifokor nazoratida; suyuqlik miqdorini shifokor belgilaydi."],
  ["7b", "Buyrak", "Buyrak yetishmovchiligi", "Surunkali buyrak yetishmovchiligida — №7a dan keyingi, oqsili cheklangan variant", [2500, 40, 85, 450, 2, 40, null, "5–6"],
    ["Tuzsiz non", "Sabzavot va mevalar", "Qaynatilgan go‘sht yoki baliq (50 g)", "Sut, qatiq (cheklangan)", "Yormalar"], ["Tuz va tuzlamalar", "Kolbasa, konserva", "Dukkaklilar", "Pishloq", "Go‘sht qaynatmasi"],
    ["Tuzsiz guruch bo‘tqasi, olma", "Tuzsiz sabzavotli sho‘rva, qaynatilgan go‘sht (50 g)", "Meva", "Sabzavotli ragu, tuxum"], "Oqsil va suyuqlik miqdorini shifokor belgilaydi."],
  ["7v", "Buyrak", "Nefrotik sindrom", "Siydik bilan oqsil ko‘p yo‘qotilganda — oqsili oshirilgan, tuzi va suyuqligi cheklangan", [2900, 125, 80, 400, 2, 30, 0.8, "5–6"],
    ["Yog‘siz go‘sht va baliq", "Tvorog, tuxum oqi", "Sabzavot va mevalar", "Tuzsiz non", "O‘simlik yog‘i"], ["Tuz va tuzlamalar", "Yog‘li go‘sht", "Kolbasa, konserva", "Shirinlik", "Gazli ichimlik"],
    ["Tuzsiz omlet, tvorog", "Tuzsiz sabzavotli sho‘rva, qaynatilgan tovuq", "Qatiq", "Bug‘da baliq, sabzavot"], "Faqat shifokor nazoratida."],
  ["7g", "Buyrak", "Gemodializ", "Gemodializ olayotganlar uchun — kaliy va suyuqlik cheklangan", [2800, 60, 100, 450, 2, 40, 0.7, "6"],
    ["Qaynatilgan go‘sht va baliq", "Tuzsiz non", "Guruch, sago", "Qaynatib suvi to‘kilgan sabzavot", "O‘simlik yog‘i"], ["Tuz va tuzlamalar", "Banan, o‘rik, quritilgan meva (kaliy)", "Kartoshka (ivitilmagan)", "Dukkaklilar, yong‘oq", "Qaynatmalar"],
    ["Tuzsiz guruch bo‘tqasi, tuxum", "Tuzsiz sabzavotli sho‘rva, qaynatilgan go‘sht", "Olma", "Bug‘da baliq, qaynatilgan sabzavot"], "Faqat dializ shifokori nazoratida."],

  ["8", "Ortiqcha vazn", "Semizlik", "Ortiqcha vaznni kamaytirish uchun — kaloriyasi pasaytirilgan ovqat", [1700, 90, 60, 150, 5, 15, 1.2, "5–6"],
    ["Sabzavot (kraxmalsiz)", "Yog‘siz go‘sht va baliq", "Yog‘siz tvorog, kefir", "Nordon-shirin mevalar", "Kepakli non (100–150 g)"], ["Shakar va shirinlik", "Oq non, xamir", "Yog‘li go‘sht, dumba", "Guruch, makaron, kartoshka", "Shirin ichimlik"],
    ["Yog‘siz tvorog, sabzavot salati", "Sabzavotli sho‘rva, qaynatilgan mol go‘shti", "Olma yoki kefir", "Bug‘da baliq, dimlangan karam"]],
  ["8a", "Ortiqcha vazn", "Semizlik (qat’iy)", "№8 yetarli natija bermaganda — kaloriyasi yanada kamaytirilgan", [1100, 80, 60, 70, 3, 10, 1, "5–6"],
    ["Kraxmalsiz sabzavot", "Yog‘siz go‘sht va baliq", "Yog‘siz tvorog", "Tuxum oqi", "Ko‘katlar"], ["Shakar va shirinlik", "Non va yormalar", "Kartoshka", "Yog‘li mahsulot", "Shirin meva"],
    ["Yog‘siz tvorog, bodring", "Sabzavotli sho‘rva, qaynatilgan tovuq", "Kefir", "Bug‘da baliq, sabzavot salati"], "Faqat shifokor nazoratida va cheklangan muddatga."],
  ["8o", "Ortiqcha vazn", "Semizlik (statsionar)", "Eng qat’iy variant — faqat shifoxonada qo‘llanadi", [600, 45, 30, 55, 3, 0, 1, "5–6"],
    ["Kraxmalsiz sabzavot", "Yog‘siz go‘sht yoki baliq (kichik porsiya)", "Yog‘siz tvorog", "Ko‘katlar", "Shakarsiz choy"], ["Shakar va shirinlik", "Non, yorma, kartoshka", "Yog‘", "Meva sharbati", "Tuz"],
    ["Yog‘siz tvorog", "Sabzavotli sho‘rva, qaynatilgan go‘sht", "Bodring yoki karam salati", "Qaynatilgan baliq, ko‘katlar"], "Uyda qo‘llanmaydi — faqat shifoxonada, shifokor nazoratida."],

  ["9", "Qand", "Qandli diabet", "Qandli diabet va qandni nazorat qilish uchun", [1800, 90, 60, 180, 5, 25, 1.5, "5–6"],
    ["Sabzavotlar", "Grechka", "Baliq", "Tovuq", "Ko‘katlar"], ["Oq non", "Shakar", "Osh ko‘p guruchli", "Shirin ichimliklar"],
    ["Grechka, tuxum, ko‘k choy", "Mastava (kam guruch), salat", "Yong‘oq 30 g", "Bug‘da baliq, sabzavot"]],
  ["9a", "Qand", "Diabet va ortiqcha vazn", "Insulin olmaydigan, vazni ortiqcha diabetda — kaloriyasi kamaytirilgan", [1650, 100, 50, 200, 5, 20, 1.5, "5–6"],
    ["Kraxmalsiz sabzavot", "Yog‘siz go‘sht va baliq", "Yog‘siz tvorog", "Grechka, suli (me’yorida)", "Nordon mevalar"], ["Shakar va shirinlik", "Oq non, xamir", "Guruch, makaron", "Yog‘li go‘sht", "Shirin meva va sharbat"],
    ["Yog‘siz tvorog, sabzavot salati", "Sabzavotli sho‘rva, qaynatilgan mol go‘shti", "Olma", "Bug‘da baliq, dimlangan sabzavot"]],
  ["9b", "Qand", "Insulin oladigan diabet", "Insulin oladigan va jismoniy faol bemorlar uchun — to‘yimliroq variant", [2700, 100, 80, 400, 6, 30, 1.5, "5–6"],
    ["Sabzavot va mevalar", "Yormalar, kepakli non (XE hisobida)", "Go‘sht, baliq, tovuq", "Sut mahsulotlari", "O‘simlik yog‘i"], ["Shakar, shirin ichimlik", "Oq non va xamir (ko‘p)", "Yog‘li go‘sht", "Asal, murabbo", "Spirtli ichimlik"],
    ["Grechka, tuxum, kepakli non", "Sho‘rva, qaynatilgan go‘sht, salat", "Qatiq, olma", "Baliq, sabzavot, kepakli non"], "Uglevod miqdori insulin dozasiga qarab shifokor bilan belgilanadi."],

  ["10", "Yurak", "Gipertoniya", "Yurak va qon bosimini nazorat qilish uchun", [2000, 80, 60, 240, 4, 30, 1.2, "5"],
    ["Sabzavot va mevalar", "Baliq", "Yog‘siz go‘sht", "Suli, grechka", "Yong‘oq (tuzsiz)"], ["Tuz", "Yog‘li go‘sht, dumba", "Kolbasa, tuzlama", "Achchiq choy va qahva", "Shirinliklar"],
    ["Suli bo‘tqasi, banan", "Sabzavotli sho‘rva, qaynatilgan mol go‘shti", "Qatiq yoki olma", "Bug‘da baliq, salat"]],
  ["10a", "Yurak", "Yurak yetishmovchiligi", "Yurak yetishmovchiligi kuchayganda — tuzsiz, suyuqligi cheklangan, ezilgan ovqat", [1900, 60, 50, 300, 2, 30, 0.7, "6"],
    ["Ezilgan sabzavot va meva", "Bug‘da go‘sht va baliq", "Tuzsiz non (150 g gacha)", "Tvorog, kefir", "Ezilgan bo‘tqa"], ["Tuz (qo‘shilmaydi)", "Ko‘p suyuqlik", "Dukkaklilar, karam", "Yog‘li va qovurilgan", "Achchiq choy, qahva"],
    ["Ezilgan suli bo‘tqasi, tvorog", "Bug‘da kotlet, sabzavot pyuresi", "Pishirilgan olma", "Bug‘da baliq, sabzi pyuresi"], "Faqat shifokor nazoratida."],
  ["10i", "Yurak", "Infarktdan keyin", "Miokard infarktidan keyingi tiklanish davri uchun — yengil, tuzi kam ovqat", [1700, 65, 60, 240, 3, 30, 0.9, "6"],
    ["Sabzavotli sho‘rva (ezilgan)", "Bug‘da go‘sht va baliq", "Yog‘siz tvorog, kefir", "Pishirilgan olma, sabzi", "Qotirma (50–150 g)"], ["Tuz va tuzlamalar", "Yangi non, xamir", "Yog‘li go‘sht", "Dukkaklilar, karam, uzum", "Qahva, shokolad"],
    ["Ezilgan suli bo‘tqasi, tvorog", "Sabzavotli sho‘rva, bug‘da kotlet", "Pishirilgan olma", "Qaynatilgan baliq, sabzi pyuresi"], "Bosqichlarini (ratsion I–III) faqat kardiolog belgilaydi."],
  ["10s", "Tomirlar", "Ateroskleroz", "Ateroskleroz va xolesterin yuqori bo‘lganda — hayvon yog‘i va xolesterinni kamaytirish uchun", [2200, 80, 70, 300, 6, 30, 1.2, "5"],
    ["Baliq va dengiz mahsulotlari", "Sabzavot va mevalar", "O‘simlik yog‘i", "Suli, grechka", "Yog‘siz tvorog"], ["Dumba, charvi, yog‘li go‘sht", "Tuxum sarig‘i (ko‘p)", "Ichki a’zolar", "Sariyog‘, qaymoq", "Shirinlik, xamir"],
    ["Suli bo‘tqasi, olma", "Sabzavotli sho‘rva, qaynatilgan baliq", "Yong‘oq 30 g yoki kefir", "Dimlangan sabzavot, tovuq (terisiz)"]],

  ["11", "Quvvat tiklash", "Sil, holsizlik", "Sil, kamqonlik va og‘ir kasallikdan keyingi holsizlikda — kuchli, to‘yimli ovqat", [3000, 110, 100, 400, 8, 50, 1.5, "5"],
    ["Go‘sht, baliq, tovuq", "Sut, tvorog, pishloq", "Tuxum", "Yormalar va non", "Sabzavot, meva, asal"], ["Juda yog‘li go‘sht", "Achchiq sous", "Ko‘p kremli tort", "Spirtli ichimlik"],
    ["Sutli suli bo‘tqasi, tuxum, pishloq", "Go‘shtli sho‘rva, qaynatilgan mol go‘shti, garnir", "Qatiq, meva, yong‘oq", "Baliq, kartoshka, salat"]],
  ["12", "Asab tizimi", "Asab tizimi kasalliklari", "Asab tizimini qo‘zg‘atmaslik uchun — yengil, tinchlantiruvchi ovqat", [2400, 80, 70, 350, 6, 40, 1.5, "5"],
    ["Sut mahsulotlari", "Sabzavot va mevalar", "Qaynatilgan go‘sht va baliq", "Yormalar", "O‘simlik choylari"], ["Qahva, achchiq choy", "Achchiq ziravor", "Qovurilgan taom", "Shokolad", "Spirtli ichimlik"],
    ["Suli bo‘tqasi, tvorog", "Sabzavotli sho‘rva, qaynatilgan tovuq", "Qatiq, olma", "Bug‘da baliq, sabzavot"], "Hozirgi amaliyotda kam qo‘llanadi; shifokor odatda №5, №10 yoki №15 ni tayinlaydi."],
  ["13", "Isitma", "O‘tkir infeksiya", "Isitma bilan kechadigan o‘tkir yuqumli kasalliklarda — yengil hazm bo‘ladigan, suyuqligi ko‘p ovqat", [2200, 75, 60, 300, 8, 40, 2.5, "5–6"],
    ["Yog‘siz qaynatma va sho‘rva", "Bug‘da go‘sht va baliq", "Ezilgan bo‘tqa", "Qatiq, kefir", "Meva sharbati, na’matak damlamasi"], ["Yog‘li va qovurilgan", "Dukkaklilar, karam", "Yangi non, xamir", "Achchiq ziravor", "Dudlangan mahsulot"],
    ["Ezilgan guruch bo‘tqasi, yumshoq tuxum", "Tovuq qaynatmasi, bug‘da kotlet", "Na’matak damlamasi, pishirilgan olma", "Bug‘da baliq, sabzavot pyuresi"]],
  ["14", "Buyrak toshi", "Fosfatli toshlar", "Siydik ishqoriy bo‘lib, fosfat toshlari hosil bo‘lganda — siydikni nordonlashtirish uchun", [2800, 90, 100, 380, 8, 40, 2, "4"],
    ["Go‘sht, baliq, tovuq", "Non va yormalar", "Qovoq, yashil no‘xat", "Nordon olma, klyukva", "Ko‘p suyuqlik"], ["Sut va sut mahsulotlari", "Ko‘pchilik sabzavot va mevalar", "Dudlangan mahsulot", "Achchiq ziravor", "Meva sharbatlari"],
    ["Grechka, qaynatilgan go‘sht", "Go‘shtli sho‘rva, baliq, guruch", "Na’matak damlamasi, qotirma", "Tovuq, makaron"]],
  ["15", "Umumiy", "Umumiy stol", "Maxsus parhez talab qilinmaganda — sog‘lom, to‘liq ovqatlanish", [2000, 75, 65, 240, 5, 40, 2, "4–5"],
    ["Sabzavot va mevalar", "Go‘sht, baliq, tovuq", "Sut mahsulotlari", "Yormalar, kepakli non", "O‘simlik yog‘i"], ["Juda yog‘li va achchiq taom", "Ko‘p tuz va shakar", "Shirin gazli ichimlik", "Fast-fud"],
    ["Suli bo‘tqasi, tuxum", "Sho‘rva, salat", "Olma yoki qatiq", "Bug‘da baliq, sabzavot"]],
];

export const DIET_TABLES: Record<TableCode, DietTable> = Object.fromEntries(ROWS.map(([code, organ, condition, purpose, n, allowed, limited, m, note]) => [code, {
  code, no: parseInt(code, 10), organ, condition, purpose, allowed, limited, note,
  norms: { kcal: n[0], protein: n[1], fat: n[2], carbs: n[3], salt: n[4], sugar: n[5], fluid: n[6], meals: n[7] },
  menu: { breakfast: m[0], lunch: m[1], snack: m[2], dinner: m[3] },
}]));
export const TABLE_CODES: TableCode[] = ROWS.map((r) => r[0]);
/** Base numbers 0–15 in order. */
export const TABLE_NUMBERS: TableNo[] = [...new Set(TABLE_CODES.map((c) => parseInt(c, 10)))];
/** All variants of one base table, the plain one first ("5", "5a", "5p"). */
export const variantsOf = (no: TableNo): TableCode[] => TABLE_CODES.filter((c) => parseInt(c, 10) === no);
/** A stored number or code as a known table code: 5 → "5", 0 → "0a"; null when unknown. */
export function tableCode(value?: string | number | null): TableCode | null {
  if (value == null || value === "") return null;
  const raw = String(value).toLowerCase();
  return DIET_TABLES[raw] ? raw : variantsOf(parseInt(raw, 10))[0] ?? null;
}
export const baseNo = (value?: string | number | null): TableNo | null => { const code = tableCode(value); return code == null ? null : DIET_TABLES[code].no; };
const DEFAULT_MENU: Record<MealType, string> = { breakfast: "Suli bo‘tqasi, tuxum", lunch: "Sho‘rva, salat", snack: "Olma yoki qatiq", dinner: "Bug‘da baliq, sabzavot" };
export const menuFor = (table?: string | number | null) => DIET_TABLES[tableCode(table) ?? ""]?.menu ?? DEFAULT_MENU;

export type LabValue = { name: string; value: number; unit: string; date: string };
export type DietReason = { label: string; date?: string };
export type DietSuggestion = { tableNo: TableNo; reasons: DietReason[]; also: TableNo[]; labDate: string | null };

type Analyte = { re: RegExp; not?: RegExp; label: string; table: TableNo; high: number; highMg?: number };
const ANALYTES: Analyte[] = [
  { re: /hba1c|glik/, label: "HbA1c", table: 9, high: 6 },
  { re: /gl[yu]u?ko|glucose|глюкоз/, not: /siydik|urin|моч/, label: "Glyukoza", table: 9, high: 6.1, highMg: 110 },
  { re: /(^|[^a-zа-я])(alt|alat|алт)([^a-zа-я]|$)/, label: "ALT", table: 5, high: 41 },
  { re: /(^|[^a-zа-я])(ast|asat|аст)([^a-zа-я]|$)/, label: "AST", table: 5, high: 40 },
  { re: /bilirubin|билирубин/, not: /siydik|urin|моч/, label: "Bilirubin", table: 5, high: 21, highMg: 1.2 },
  { re: /kreatinin|creatinin|креатинин/, not: /siydik|urin|моч/, label: "Kreatinin", table: 7, high: 115, highMg: 1.3 },
  { re: /mochevina|urea|мочевин/, not: /siydik|urin/, label: "Mochevina", table: 7, high: 8.3 },
  { re: /xolesterin|cholesterol|холестерин/, not: /lpvp|hdl|лпвп/, label: "Xolesterin", table: 10, high: 5.2, highMg: 200 },
];
const DIAGNOSES: [RegExp, TableNo][] = [
  [/diabet|диабет/, 9], [/gastrit|yara kasal|oshqozon|гастрит|язв/, 1], [/gepatit|jigar|xoletsistit|гепатит|холецист/, 5],
  [/buyrak|nefrit|нефрит|почеч/, 7], [/gipertoni|qon bosimi|ishemi|stenokard|yurak yetishmov|гипертон|ишеми/, 10],
];
const dec = (v: number) => String(Math.round(v * 10) / 10).replace(".", ",");

/** Suggests a diet table from the latest out-of-range analyses, blood pressure and recorded diagnoses; null when nothing points to one. */
export function suggestDietTable(input: { labs: LabValue[]; diagnoses: string[]; systolic?: number | null; diastolic?: number | null }): DietSuggestion | null {
  const byTable = new Map<TableNo, DietReason[]>();
  const add = (table: TableNo, reason: DietReason) => byTable.set(table, [...(byTable.get(table) ?? []), reason]);
  const latest = [...input.labs].sort((a, b) => b.date.localeCompare(a.date));
  let labDate: string | null = null;
  for (const a of ANALYTES) {
    const lab = latest.find((l) => a.re.test(l.name.toLowerCase()) && !a.not?.test(l.name.toLowerCase()));
    if (!lab) continue;
    const limit = a.highMg && /mg|мг/i.test(lab.unit) ? a.highMg : a.high;
    if (lab.value <= limit) continue;
    add(a.table, { label: `${a.label} ${dec(lab.value)}${lab.unit ? ` ${lab.unit}` : ""} ↑`, date: lab.date });
    if (!labDate || lab.date > labDate) labDate = lab.date;
  }
  if ((input.systolic ?? 0) >= 140 || (input.diastolic ?? 0) >= 90) add(10, { label: `Qon bosimi ${Math.round(input.systolic ?? 0)}/${Math.round(input.diastolic ?? 0)} ↑` });
  for (const text of input.diagnoses) for (const [re, table] of DIAGNOSES) if (re.test(text.toLowerCase()) && !(byTable.get(table) ?? []).some((r) => r.label === `Tashxis: ${text.trim().slice(0, 40)}`)) add(table, { label: `Tashxis: ${text.trim().slice(0, 40)}` });
  if (!byTable.size) return null;
  const rank: TableNo[] = [9, 7, 10, 5, 1];
  const order = [...byTable.keys()].sort((a, b) => byTable.get(b)!.length - byTable.get(a)!.length || rank.indexOf(a) - rank.indexOf(b));
  return { tableNo: order[0], reasons: byTable.get(order[0])!.slice(0, 6), also: order.slice(1), labDate };
}
