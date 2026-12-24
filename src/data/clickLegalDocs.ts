import type { ClickLegalDoc } from '@/lib/clickShell';

/** Legal documents written for the Click MiniApp only; the website keeps its own versioned documents. */
export const CLICK_COMPANY = {
  name: '«MED-ALL AI SYSTEM» MChJ', nameRu: 'ООО «MED-ALL AI SYSTEM»', nameEn: 'MED-ALL AI SYSTEM LLC',
  tin: '312972027', city: ['Samarqand, O‘zbekiston', 'Самарканд, Узбекистан', 'Samarkand, Uzbekistan'],
  phone: '+998 99 214 41 03', email: 'info@med1.uz', site: 'med1.uz',
} as const;
export const CLICK_LEGAL_EDITION = ['2026-yil 24-dekabr tahriri', 'Редакция от 24 декабря 2026 года', 'Edition of 24 December 2026'] as const;

type Section = [heading: string, paragraphs: string[]];
type Doc = Record<'uz' | 'ru' | 'en', Section[]>;
const who = {
  uz: '«MED-ALL AI SYSTEM» MChJ (STIR 312972027, Samarqand, O‘zbekiston Respublikasi; bundan keyin — «Kompaniya»)',
  ru: 'ООО «MED-ALL AI SYSTEM» (ИНН 312972027, г. Самарканд, Республика Узбекистан; далее — «Компания»)',
  en: 'MED-ALL AI SYSTEM LLC (TIN 312972027, Samarkand, Republic of Uzbekistan; hereinafter the “Company”)',
};
const contact = {
  uz: 'Murojaatlar: MiniApp ichidagi «Yordam → Murojaat yuborish», info@med1.uz yoki +998 99 214 41 03.',
  ru: 'Обращения: раздел «Помощь → Отправить обращение» в MiniApp, info@med1.uz или +998 99 214 41 03.',
  en: 'Contact: “Help → Send a request” inside the MiniApp, info@med1.uz or +998 99 214 41 03.',
};

export const CLICK_LEGAL_TEXT: Record<ClickLegalDoc, Doc> = {
  terms: {
    uz: [
      ['1. Umumiy qoidalar', [`Ushbu hujjat ${who.uz} tomonidan Click ilovasi ichidagi «Click × MED ALL — Med AI» MiniApp (bundan keyin — «MiniApp») foydalanuvchilariga taklif etiladigan ommaviy ofertadir.`, 'MiniAppni birinchi marta ochganda «Qabul qilaman va boshlayman» tugmasini bosish ushbu shartnomani, Maxfiylik siyosatini va Tibbiy ogohlantirishni to‘liq qabul qilishni bildiradi.']],
      ['2. Xizmat mazmuni', ['MiniApp sun’iy intellektga asoslangan axborot-ma’lumot xizmatlarini taqdim etadi: simptomlarni baholash, AI shifokor chati, laboratoriya va radiologiya tasvirlarini tahlil qilish, vital ko‘rsatkichlar va boshqa Med AI xizmatlari.', 'Xizmatlar tibbiy yordam, tashxis yoki davolash tayinlash hisoblanmaydi va shifokor ko‘rigining o‘rnini bosmaydi.']],
      ['3. Hisob va kirish', ['Foydalanuvchi MiniAppga faqat Click hisobi orqali kiradi; alohida login, parol yoki SMS kod so‘ralmaydi.', 'Har bir Click mijozi uchun MiniAppda alohida bemor hisobi ochiladi. Foydalanuvchi Click ilovasiga kirish vositalarining xavfsizligi uchun o‘zi javob beradi.']],
      ['4. Med Coin va to‘lov', ['AI xizmatlari Med Coin ichki hisob birligi bilan ishlaydi. Narxlar, paketlar va amal qilish muddati «Med Coin qoidalari»da belgilangan.', 'MiniApp ichida to‘lovlar faqat Click orqali qabul qilinadi. To‘lov va pulni qaytarish tartibi alohida hujjatda bayon etilgan.']],
      ['5. Foydalanuvchining majburiyatlari', ['To‘g‘ri va o‘ziga tegishli ma’lumotlarni kiritish; boshqa shaxsning ma’lumotlarini uning roziligisiz yuklamaslik.', 'MiniAppdan qonunga zid maqsadlarda, avtomatlashtirilgan so‘rovlar yuborish yoki xizmat ishini buzish uchun foydalanmaslik.', 'Shoshilinch holatlarda AI javobini kutmasdan 103 raqamiga qo‘ng‘iroq qilish.']],
      ['6. Kompaniyaning huquq va majburiyatlari', ['Kompaniya xizmatning uzluksiz ishlashi uchun oqilona choralarni ko‘radi, texnik ishlar haqida imkon qadar oldindan xabar beradi.', 'Kompaniya xizmat tarkibini, narxlarni va ushbu shartnomani o‘zgartirishi mumkin; yangi tahrir MiniAppda e’lon qilingan paytdan kuchga kiradi. To‘langan paketlar shartlari amal qilish muddati davomida saqlanadi.']],
      ['7. Javobgarlik chegarasi', ['Kompaniya AI javoblari asosida foydalanuvchi qabul qilgan qarorlar, o‘z-o‘zini davolash yoki shifokorga kech murojaat qilish oqibatlari uchun javobgar emas.', 'Kompaniyaning javobgarligi har qanday holatda foydalanuvchi tegishli xizmat uchun to‘lagan summa bilan cheklanadi, qonunda boshqacha tartib belgilanmagan bo‘lsa.']],
      ['8. Nizolar va amaldagi qonunchilik', ['Shartnomaga O‘zbekiston Respublikasi qonunchiligi, jumladan «Iste’molchilarning huquqlarini himoya qilish to‘g‘risida»gi Qonun qo‘llaniladi.', 'Nizolar avval yozma murojaat orqali hal etiladi; kelishuvga erishilmasa, O‘zbekiston Respublikasi sudlarida ko‘riladi.', contact.uz]],
    ],
    ru: [
      ['1. Общие положения', [`Настоящий документ является публичной офертой ${who.ru} для пользователей MiniApp «Click × MED ALL — Med AI» в приложении Click (далее — «MiniApp»).`, 'Нажатие кнопки «Принимаю и начинаю» при первом открытии MiniApp означает полное принятие настоящего соглашения, Политики конфиденциальности и Медицинского предупреждения.']],
      ['2. Содержание услуги', ['MiniApp предоставляет информационно-справочные услуги на основе искусственного интеллекта: оценка симптомов, чат с AI-врачом, анализ лабораторных результатов и радиологических снимков, витальные показатели и другие сервисы Med AI.', 'Услуги не являются медицинской помощью, диагнозом или назначением лечения и не заменяют осмотр врача.']],
      ['3. Учётная запись и вход', ['Пользователь входит в MiniApp только через учётную запись Click; отдельный логин, пароль или SMS-код не запрашиваются.', 'Для каждого клиента Click в MiniApp создаётся отдельная учётная запись пациента. Пользователь сам отвечает за безопасность средств входа в приложение Click.']],
      ['4. Med Coin и оплата', ['AI-сервисы работают с внутренней расчётной единицей Med Coin. Цены, пакеты и срок действия установлены в «Правилах Med Coin».', 'В MiniApp платежи принимаются только через Click. Порядок оплаты и возврата изложен в отдельном документе.']],
      ['5. Обязанности пользователя', ['Указывать достоверные и принадлежащие ему данные; не загружать данные другого лица без его согласия.', 'Не использовать MiniApp в противозаконных целях, для автоматизированных запросов или нарушения работы сервиса.', 'В экстренных случаях звонить по номеру 103, не дожидаясь ответа AI.']],
      ['6. Права и обязанности Компании', ['Компания принимает разумные меры для бесперебойной работы сервиса и по возможности заранее сообщает о технических работах.', 'Компания вправе изменять состав услуг, цены и настоящее соглашение; новая редакция действует с момента публикации в MiniApp. Условия оплаченных пакетов сохраняются на срок их действия.']],
      ['7. Ограничение ответственности', ['Компания не отвечает за решения, принятые пользователем на основании ответов AI, самолечение или позднее обращение к врачу.', 'Ответственность Компании в любом случае ограничена суммой, уплаченной пользователем за соответствующую услугу, если законом не установлено иное.']],
      ['8. Споры и применимое право', ['К соглашению применяется законодательство Республики Узбекистан, включая Закон «О защите прав потребителей».', 'Споры сначала решаются путём письменного обращения; при недостижении согласия — в судах Республики Узбекистан.', contact.ru]],
    ],
    en: [
      ['1. General', [`This document is a public offer by ${who.en} to users of the “Click × MED ALL — Med AI” MiniApp inside the Click app (the “MiniApp”).`, 'Pressing “I accept and start” when the MiniApp is first opened means full acceptance of this agreement, the Privacy Policy and the Medical Disclaimer.']],
      ['2. The service', ['The MiniApp provides AI-based information services: symptom assessment, AI doctor chat, analysis of lab results and radiology images, vital signs and other Med AI services.', 'The services are not medical care, a diagnosis or a prescription and do not replace an examination by a doctor.']],
      ['3. Account and sign-in', ['The user enters the MiniApp only through their Click account; no separate login, password or SMS code is requested.', 'A separate patient account is created in the MiniApp for each Click customer. The user is responsible for keeping access to their Click app secure.']],
      ['4. Med Coin and payment', ['AI services run on Med Coin, an internal unit of account. Prices, packages and validity are set out in the Med Coin Rules.', 'Payments inside the MiniApp are accepted only through Click. Payment and refund terms are set out in a separate document.']],
      ['5. User obligations', ['To enter accurate data that belongs to them and not to upload another person’s data without that person’s consent.', 'Not to use the MiniApp for unlawful purposes, automated requests or to disrupt the service.', 'In an emergency, to call 103 without waiting for an AI answer.']],
      ['6. Rights and obligations of the Company', ['The Company takes reasonable measures to keep the service available and announces maintenance in advance where possible.', 'The Company may change the services, prices and this agreement; a new edition takes effect when published in the MiniApp. The terms of packages already paid for remain in force for their validity period.']],
      ['7. Limitation of liability', ['The Company is not liable for decisions the user makes based on AI answers, self-treatment or a delayed visit to a doctor.', 'In any case the Company’s liability is limited to the amount the user paid for the service concerned, unless the law provides otherwise.']],
      ['8. Disputes and governing law', ['The agreement is governed by the law of the Republic of Uzbekistan, including the Law “On Protection of Consumer Rights”.', 'Disputes are first settled by written request; failing agreement, by the courts of the Republic of Uzbekistan.', contact.en]],
    ],
  },
  privacy: {
    uz: [
      ['1. Operator', [`Shaxsga doir ma’lumotlar operatori — ${who.uz}. Ma’lumotlar O‘zbekiston Respublikasining «Shaxsga doir ma’lumotlar to‘g‘risida»gi Qonuniga muvofiq qayta ishlanadi.`]],
      ['2. Qanday ma’lumotlar yig‘iladi', ['Click’dan olinadigan ma’lumotlar: Click mijoz identifikatori hamda ism va familiya. Click paroli, karta ma’lumotlari va Click sessiyasi MiniAppda saqlanmaydi.', 'Foydalanuvchi o‘zi kiritadigan ma’lumotlar: shikoyat va savollar matni, yuklangan tahlil varaqalari va tibbiy tasvirlar, sog‘liq ko‘rsatkichlari, profil ma’lumotlari.', 'Xizmat ma’lumotlari: AI so‘rovlari tarixi va xulosalari, Med Coin harakatlari, Click orqali to‘lovlar holati, murojaatlar.']],
      ['3. Maqsadlar', ['AI xizmatlarini ko‘rsatish va xulosalarni foydalanuvchining «AI xulosalari» bo‘limida saqlash.', 'To‘lovlarni hisobga olish, pulni qaytarish so‘rovlarini ko‘rib chiqish, murojaatlarga javob berish.', 'Xizmat xavfsizligini ta’minlash va suiiste’molning oldini olish.']],
      ['4. AI orqali qayta ishlash', ['Savol va yuklangan fayllar javob tayyorlash uchun sun’iy intellekt modeliga uzatiladi. Yuz tasviri bilan ishlaydigan o‘lchovlar (Vital AI, ifoda tahlili) qurilmaning o‘zida bajariladi: tasvir telefondan chiqmaydi, AIga faqat raqamli ko‘rsatkichlar yuboriladi.']],
      ['5. Uchinchi shaxslarga berish', ['Ma’lumotlar sotilmaydi va reklama maqsadida berilmaydi.', 'To‘lovni amalga oshirish va qaytarish uchun zarur hajmdagi to‘lov ma’lumotlari Click bilan almashiladi. Qonunda belgilangan hollarda ma’lumotlar vakolatli davlat organlariga taqdim etilishi mumkin.']],
      ['6. Saqlash va himoya', ['Ma’lumotlar himoyalangan serverlarda, har bir foydalanuvchining yozuvlari faqat o‘zi ko‘ra oladigan tartibda saqlanadi.', 'Ma’lumotlar xizmat ko‘rsatish uchun zarur muddat davomida yoki foydalanuvchi o‘chirishni so‘ragunga qadar saqlanadi; qonun talab qilgan buxgalteriya yozuvlari belgilangan muddatda saqlanadi.']],
      ['7. Foydalanuvchining huquqlari', ['O‘z ma’lumotlari bilan tanishish, ularni tuzatish, AI xulosalarini o‘chirish, qayta ishlashga roziligini qaytarib olish va hisobni o‘chirishni so‘rash.', contact.uz]],
    ],
    ru: [
      ['1. Оператор', [`Оператор персональных данных — ${who.ru}. Данные обрабатываются в соответствии с Законом Республики Узбекистан «О персональных данных».`]],
      ['2. Какие данные собираются', ['Данные, получаемые от Click: идентификатор клиента Click, имя и фамилия. Пароль Click, данные карты и сессия Click в MiniApp не хранятся.', 'Данные, вводимые пользователем: текст жалоб и вопросов, загруженные бланки анализов и медицинские снимки, показатели здоровья, данные профиля.', 'Служебные данные: история AI-запросов и заключения, движения Med Coin, статус платежей через Click, обращения.']],
      ['3. Цели', ['Оказание AI-услуг и сохранение заключений в разделе «AI-заключения» пользователя.', 'Учёт платежей, рассмотрение запросов на возврат, ответы на обращения.', 'Обеспечение безопасности сервиса и предотвращение злоупотреблений.']],
      ['4. Обработка с помощью AI', ['Вопросы и загруженные файлы передаются модели искусственного интеллекта для подготовки ответа. Измерения по изображению лица (Vital AI, анализ выражения) выполняются на самом устройстве: изображение не покидает телефон, в AI передаются только числовые показатели.']],
      ['5. Передача третьим лицам', ['Данные не продаются и не передаются в рекламных целях.', 'Для проведения и возврата платежа с Click обмениваются платёжные данные в необходимом объёме. В случаях, установленных законом, данные могут быть предоставлены уполномоченным государственным органам.']],
      ['6. Хранение и защита', ['Данные хранятся на защищённых серверах; записи каждого пользователя доступны только ему.', 'Данные хранятся в течение срока, необходимого для оказания услуг, или до запроса пользователя на удаление; бухгалтерские записи хранятся в установленный законом срок.']],
      ['7. Права пользователя', ['Ознакомиться со своими данными, исправить их, удалить AI-заключения, отозвать согласие на обработку и запросить удаление учётной записи.', contact.ru]],
    ],
    en: [
      ['1. Operator', [`The personal data operator is ${who.en}. Data is processed under the Law of the Republic of Uzbekistan “On Personal Data”.`]],
      ['2. What data is collected', ['Data received from Click: the Click customer identifier, first name and surname. The Click password, card details and Click session are not stored in the MiniApp.', 'Data the user enters: complaints and questions, uploaded lab sheets and medical images, health measurements, profile data.', 'Service data: AI request history and conclusions, Med Coin movements, status of Click payments, support requests.']],
      ['3. Purposes', ['Providing AI services and keeping conclusions in the user’s “AI conclusions” section.', 'Accounting for payments, reviewing refund requests and answering support requests.', 'Keeping the service secure and preventing abuse.']],
      ['4. Processing by AI', ['Questions and uploaded files are sent to an AI model to prepare an answer. Measurements that use the face image (Vital AI, expression analysis) run on the device itself: the image never leaves the phone and only numeric values are sent to the AI.']],
      ['5. Sharing with third parties', ['Data is not sold or shared for advertising.', 'Payment data is exchanged with Click to the extent needed to make and refund a payment. Where the law requires, data may be provided to authorised state bodies.']],
      ['6. Storage and protection', ['Data is kept on protected servers, and each user’s records are visible only to that user.', 'Data is kept for as long as needed to provide the service or until the user asks for deletion; accounting records are kept for the period the law requires.']],
      ['7. User rights', ['To see their data, correct it, delete AI conclusions, withdraw consent to processing and request deletion of the account.', contact.en]],
    ],
  },
  disclaimer: {
    uz: [
      ['1. AI — shifokor emas', ['MiniAppdagi barcha javob va xulosalar sun’iy intellekt tomonidan avtomatik tayyorlanadi va faqat umumiy ma’lumot uchun mo‘ljallangan.', 'Ular tashxis, davolash rejasi yoki dori tayinlash emas va shifokor ko‘rigi, laboratoriya yoki instrumental tekshiruv o‘rnini bosmaydi.']],
      ['2. Xatolik ehtimoli', ['AI noto‘liq yoki noto‘g‘ri javob berishi mumkin. Natija kiritilgan ma’lumot va yuklangan tasvir sifatiga bog‘liq.', 'Radiologiya, laboratoriya va vital ko‘rsatkichlar bo‘yicha xulosalar dastlabki baholash bo‘lib, mutaxassis tomonidan tasdiqlanishi shart.']],
      ['3. Shoshilinch holatlar', ['Ko‘krak og‘rig‘i, nafas qisishi, hushdan ketish, kuchli qon ketish, falaj belgilari, homiladorlikdagi xavfli belgilar yoki bolaning og‘ir ahvolida darhol 103 ga qo‘ng‘iroq qiling. MiniApp shoshilinch yordam xizmati emas.']],
      ['4. Dori va davolash', ['AI aytgan dori nomlari va dozalar ma’lumot uchun. Dorini faqat shifokor tayinlaganidan keyin qabul qiling; shifokor buyurgan davolashni AI javobi asosida to‘xtatmang yoki o‘zgartirmang.']],
      ['5. Alohida guruhlar', ['Homiladorlar, bolalar, keksalar va surunkali kasalligi bor shaxslar uchun AI tavsiyalari ayniqsa ehtiyotkorlik bilan, faqat shifokor maslahati bilan qo‘llanishi kerak.']],
      ['6. Javobgarlik', [`${who.uz} AI javoblaridan foydalanish oqibatlari uchun javobgar emas. Qaror qabul qilish mas’uliyati foydalanuvchi va uni davolovchi shifokor zimmasida.`]],
    ],
    ru: [
      ['1. AI — не врач', ['Все ответы и заключения в MiniApp автоматически формируются искусственным интеллектом и предназначены только для общей информации.', 'Они не являются диагнозом, планом лечения или назначением лекарств и не заменяют осмотр врача, лабораторные и инструментальные исследования.']],
      ['2. Возможность ошибки', ['AI может дать неполный или неверный ответ. Результат зависит от введённых данных и качества загруженного изображения.', 'Заключения по радиологии, анализам и витальным показателям являются предварительной оценкой и должны быть подтверждены специалистом.']],
      ['3. Экстренные случаи', ['При боли в груди, одышке, потере сознания, сильном кровотечении, признаках паралича, опасных симптомах при беременности или тяжёлом состоянии ребёнка немедленно звоните 103. MiniApp не является службой экстренной помощи.']],
      ['4. Лекарства и лечение', ['Названия и дозы лекарств, упомянутые AI, носят справочный характер. Принимайте лекарства только по назначению врача; не прекращайте и не меняйте назначенное лечение на основании ответа AI.']],
      ['5. Особые группы', ['Беременным, детям, пожилым и лицам с хроническими заболеваниями следует применять рекомендации AI особенно осторожно и только после консультации врача.']],
      ['6. Ответственность', [`${who.ru} не несёт ответственности за последствия использования ответов AI. Ответственность за решения лежит на пользователе и его лечащем враче.`]],
    ],
    en: [
      ['1. AI is not a doctor', ['All answers and conclusions in the MiniApp are produced automatically by artificial intelligence and are for general information only.', 'They are not a diagnosis, a treatment plan or a prescription and do not replace a doctor’s examination or laboratory and instrumental tests.']],
      ['2. Possibility of error', ['AI can give an incomplete or wrong answer. The result depends on the data entered and the quality of the uploaded image.', 'Conclusions on radiology, lab results and vital signs are a preliminary assessment and must be confirmed by a specialist.']],
      ['3. Emergencies', ['With chest pain, shortness of breath, loss of consciousness, heavy bleeding, signs of paralysis, danger signs in pregnancy or a child in a serious condition, call 103 immediately. The MiniApp is not an emergency service.']],
      ['4. Medicines and treatment', ['Medicine names and doses mentioned by AI are for reference. Take medicines only as prescribed by a doctor; do not stop or change prescribed treatment because of an AI answer.']],
      ['5. Special groups', ['Pregnant women, children, older people and people with chronic conditions should apply AI advice with particular care and only after consulting a doctor.']],
      ['6. Liability', [`${who.en} is not liable for the consequences of using AI answers. Responsibility for decisions rests with the user and their treating doctor.`]],
    ],
  },
  payments: {
    uz: [
      ['1. To‘lov usuli', ['MiniApp ichida to‘lovlar faqat Click orqali, so‘mda qabul qilinadi. Boshqa to‘lov tizimlari, naqd pul va bank o‘tkazmasi MiniAppda taklif etilmaydi.', `To‘lovni qabul qiluvchi — ${who.uz}.`]],
      ['2. To‘lovning tasdiqlanishi', ['Narx serverda tanlangan paket bo‘yicha belgilanadi. To‘lov Click tomonidan tasdiqlanganidan keyingina bajarilgan hisoblanadi va Med Coin hisobga tushadi.', 'To‘lov oynasidan qaytishning o‘zi to‘lov muvaffaqiyatli o‘tganini bildirmaydi; holat «Med Coin» ekranida ko‘rsatiladi.']],
      ['3. Qachon pul qaytariladi', ['Pul yechilgan, lekin Med Coin hisobga tushmagan bo‘lsa.', 'Bir to‘lov texnik xato sababli ikki marta yechilgan bo‘lsa.', 'Sotib olingan Med Coin’lardan foydalanilmagan va foydalanuvchi xariddan voz kechgan bo‘lsa — qonunchilikda belgilangan tartibda.']],
      ['4. Qachon pul qaytarilmaydi', ['To‘liq ko‘rsatilgan AI xizmati uchun sarflangan Med Coin’lar.', 'Amal qilish muddati tugagan Med Coin’lar.', 'AI xizmati texnik xato bilan yakunlansa, sarflangan Med Coin balansga avtomatik qaytariladi; bu holda pul emas, Med Coin tiklanadi.']],
      ['5. Qaytarish tartibi', ['Foydalanuvchi MiniAppning «Pulni qaytarish» bo‘limida to‘lovni tanlaydi va sababini yozadi.', 'Operator tranzaksiyani Click tizimida tekshiradi va so‘rov holatini shu bo‘limda yangilaydi.', 'Tasdiqlangan qaytarish faqat to‘lov qilingan Click hisobiga, Click orqali amalga oshiriladi.']],
      ['6. Sinov to‘lovi', ['«Sinov to‘lovi» (1 000 so‘m) bo‘limi faqat to‘lov va qaytarish bosqichlarini ko‘rsatish uchun: pul yechilmaydi va Med Coin berilmaydi.', contact.uz]],
    ],
    ru: [
      ['1. Способ оплаты', ['В MiniApp платежи принимаются только через Click, в сумах. Другие платёжные системы, наличные и банковский перевод в MiniApp не предлагаются.', `Получатель платежа — ${who.ru}.`]],
      ['2. Подтверждение платежа', ['Цена определяется на сервере по выбранному пакету. Платёж считается выполненным и Med Coin зачисляются только после подтверждения со стороны Click.', 'Возврат из окна оплаты сам по себе не означает успешной оплаты; статус показывается на экране «Med Coin».']],
      ['3. Когда деньги возвращаются', ['Если деньги списаны, но Med Coin не зачислены.', 'Если один платёж из-за технической ошибки списан дважды.', 'Если купленные Med Coin не использованы и пользователь отказался от покупки — в порядке, установленном законодательством.']],
      ['4. Когда деньги не возвращаются', ['Med Coin, израсходованные на полностью оказанную AI-услугу.', 'Med Coin с истёкшим сроком действия.', 'Если AI-сервис завершился технической ошибкой, израсходованные Med Coin автоматически возвращаются на баланс; в этом случае восстанавливаются Med Coin, а не деньги.']],
      ['5. Порядок возврата', ['Пользователь в разделе «Возврат денег» MiniApp выбирает платёж и указывает причину.', 'Оператор проверяет транзакцию в системе Click и обновляет статус запроса в этом же разделе.', 'Подтверждённый возврат выполняется только через Click на тот счёт Click, с которого была оплата.']],
      ['6. Тестовый платёж', ['Раздел «Тестовый платёж» (1 000 сум) служит только для демонстрации этапов оплаты и возврата: деньги не списываются и Med Coin не начисляются.', contact.ru]],
    ],
    en: [
      ['1. Payment method', ['Payments inside the MiniApp are accepted only through Click, in Uzbek soums. Other payment systems, cash and bank transfer are not offered in the MiniApp.', `The payee is ${who.en}.`]],
      ['2. Payment confirmation', ['The price is set on the server from the chosen package. A payment counts as made, and Med Coin is credited, only after Click confirms it.', 'Returning from the payment window does not by itself mean the payment succeeded; the status is shown on the Med Coin screen.']],
      ['3. When money is refunded', ['Money was charged but Med Coin was not credited.', 'One payment was charged twice because of a technical error.', 'Purchased Med Coin has not been used and the user withdraws from the purchase — as provided by law.']],
      ['4. When money is not refunded', ['Med Coin spent on an AI service that was fully provided.', 'Med Coin whose validity has expired.', 'If an AI service ends with a technical error, the Med Coin spent is returned to the balance automatically; in that case Med Coin is restored, not money.']],
      ['5. Refund procedure', ['In the MiniApp’s “Refund” section the user selects the payment and writes the reason.', 'An operator checks the transaction in Click and updates the request status in the same section.', 'A confirmed refund is made only through Click, to the Click account that paid.']],
      ['6. Test payment', ['The “Test payment” section (1,000 soums) only demonstrates the payment and refund steps: no money is charged and no Med Coin is granted.', contact.en]],
    ],
  },
  coins: {
    uz: [
      ['1. Med Coin nima', ['Med Coin — MiniApp ichidagi AI xizmatlari uchun hisob birligi. U pul mablag‘i, elektron pul yoki qimmatli qog‘oz emas, boshqa shaxsga o‘tkazilmaydi va naqd pulga almashtirilmaydi.']],
      ['2. Paketlar va narxlar', ['Click MiniApp ichidagi paketlar: 40 Med Coin — 18 000 so‘m; 200 Med Coin — 69 000 so‘m; 500 Med Coin — 139 000 so‘m.', 'Amaldagi narx har doim «Med Coin» ekranida ko‘rsatiladi; to‘lov paytidagi narx o‘sha xarid uchun qat’iy hisoblanadi.']],
      ['3. Amal qilish muddati', ['Har bir paket sotib olingan kundan boshlab 30 kun amal qiladi. Muddati tugagan Med Coin’lar bekor bo‘ladi; tugashiga yaqin foydalanuvchiga eslatma yuboriladi.']],
      ['4. Xizmatlar narxi', ['Bir so‘rov narxi xizmat turiga qarab 1, 5 yoki 25 Med Coin. Aniq narx har bir xizmat kartasida va xizmat sahifasida so‘rov yuborishdan oldin ko‘rsatiladi.', 'Med Coin so‘rov yuborilganda balansdan avtomatik yechiladi.']],
      ['5. Xatoda qaytarish', ['AI xizmati javob bera olmasa yoki texnik xato yuz bersa, o‘sha so‘rov uchun yechilgan Med Coin balansga avtomatik qaytariladi.']],
      ['6. Bonus Med Coin', ['Kompaniya aksiya doirasida bepul Med Coin berishi mumkin. Bonus Med Coin uchun pul qaytarilmaydi va ularning muddati alohida belgilanadi.', contact.uz]],
    ],
    ru: [
      ['1. Что такое Med Coin', ['Med Coin — расчётная единица для AI-сервисов внутри MiniApp. Это не денежные средства, не электронные деньги и не ценная бумага; Med Coin не передаются другим лицам и не обмениваются на наличные.']],
      ['2. Пакеты и цены', ['Пакеты в Click MiniApp: 40 Med Coin — 18 000 сум; 200 Med Coin — 69 000 сум; 500 Med Coin — 139 000 сум.', 'Действующая цена всегда показана на экране «Med Coin»; цена на момент оплаты фиксируется для данной покупки.']],
      ['3. Срок действия', ['Каждый пакет действует 30 дней со дня покупки. Med Coin с истёкшим сроком аннулируются; перед окончанием срока пользователю направляется напоминание.']],
      ['4. Стоимость сервисов', ['Один запрос стоит 1, 5 или 25 Med Coin в зависимости от сервиса. Точная стоимость показана на карточке и на странице сервиса до отправки запроса.', 'Med Coin списываются с баланса автоматически при отправке запроса.']],
      ['5. Возврат при ошибке', ['Если AI-сервис не смог ответить или произошла техническая ошибка, списанные за этот запрос Med Coin автоматически возвращаются на баланс.']],
      ['6. Бонусные Med Coin', ['Компания может начислять бесплатные Med Coin в рамках акций. За бонусные Med Coin деньги не возвращаются, их срок действия устанавливается отдельно.', contact.ru]],
    ],
    en: [
      ['1. What Med Coin is', ['Med Coin is the unit of account for AI services inside the MiniApp. It is not money, electronic money or a security; it cannot be transferred to another person or exchanged for cash.']],
      ['2. Packages and prices', ['Packages in the Click MiniApp: 40 Med Coin — 18,000 soums; 200 Med Coin — 69,000 soums; 500 Med Coin — 139,000 soums.', 'The current price is always shown on the Med Coin screen; the price at the time of payment is fixed for that purchase.']],
      ['3. Validity', ['Each package is valid for 30 days from the day of purchase. Expired Med Coin is cancelled; a reminder is sent before it expires.']],
      ['4. Service prices', ['One request costs 1, 5 or 25 Med Coin depending on the service. The exact cost is shown on each service card and on the service page before the request is sent.', 'Med Coin is deducted from the balance automatically when the request is sent.']],
      ['5. Return on error', ['If an AI service cannot answer or a technical error occurs, the Med Coin deducted for that request is returned to the balance automatically.']],
      ['6. Bonus Med Coin', ['The Company may grant free Med Coin in promotions. No money is refunded for bonus Med Coin, and its validity is set separately.', contact.en]],
    ],
  },
};
