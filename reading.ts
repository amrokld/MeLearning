type StudyText = {
  text: string;
  question: [string, string];
  choices: [string, string];
  answer: 0 | 1;
  reason: [string, string];
};
export const readings: Record<string, StudyText> = {
  bookacademic: {
    text: "Belediyenin açtığı iki çalışma salonundan birinde kapanış saati geçen yıl 20.00’den 22.00’ye alındı. Bu salonda kayıtlı öğrencilerin sınav ortalaması üç puan arttı. Aynı dönemde ilçede ücretsiz hazırlık kursları da açıldı. Diğer salonun kullanıcılarına ilişkin sınav verisi bulunmuyor.",
    question: [
      "Which conclusion respects the limits of the evidence?",
      "أي استنتاج يراعي حدود الأدلة؟",
    ],
    choices: [
      "Uzatılan çalışma saatleri sınav başarısını artırmıştır.",
      "Puan artışının ne ölçüde yeni saatlerden kaynaklandığı henüz bilinmiyor.",
    ],
    answer: 1,
    reason: [
      "The changes occurred together. Without a comparison group, the effect of the extra hours cannot be isolated. Ne ölçüde leaves the size of that effect open.",
      "تزامن التغييران، ولا يمكن عزل أثر تمديد الساعات من دون مجموعة مقارنة. تترك عبارة ne ölçüde حجم ذلك الأثر مفتوحًا.",
    ],
  },
  bookambiguity: {
    text: "Toplantıdan sonra Derya, Selin’e raporunu cuma günü teslim edeceğini söyledi. Selin takvime baktı. İki araştırmacının da teslim tarihi aynıydı. Editör, raporun Derya’ya ait olduğunu ve onu Derya’nın göndereceğini doğruladı.",
    question: [
      "Which rewrite makes both the owner and the sender explicit?",
      "أي صياغة تحدد صاحبة التقرير ومن سيرسله دون لبس؟",
    ],
    choices: [
      "Derya, Selin’e “Kendi raporumu cuma günü teslim edeceğim.” dedi.",
      "Derya, Selin’e onun raporunu cuma günü teslim edeceğini söyledi.",
    ],
    answer: 0,
    reason: [
      "Inside the quotation, the first-person endings in raporumu and edeceğim both point to Derya. Onun still requires the reader to identify a third person.",
      "تعود علامتا المتكلم في raporumu وedeceğim داخل الاقتباس إلى دريا. أما onun فتظل بحاجة إلى تحديد مرجع ضمير الغائب.",
    ],
  },
  bookimplicit: {
    text: "Geçen bahar vapur iskelesinin taşınacağı söylendiğinde dükkânı devretmeyi düşündüm. Sonunda vazgeçtim. İskele eylülde taşındı, müşterilerin çoğu da yeni sahil yoluna yöneldi. Şimdi her sabah boş masalara bakıp aynı şeyi düşünüyorum.",
    question: [
      "Choose a past decision with an imagined result now.",
      "اختر قرارًا ماضيًا له نتيجة متخيّلة الآن.",
    ],
    choices: [
      "Dükkânı devredersem yarın biraz dinlenebilirim.",
      "O gün dükkânı devretseydim şimdi bu kadar kaygılı olmazdım.",
    ],
    answer: 1,
    reason: [
      "Devret-se-y-di-m looks back at a choice the speaker did not make. Şimdi places the imagined consequence in the present. The other sentence considers a future possibility.",
      "تشير devret-se-y-di-m إلى خيار لم يتخذه المتحدث في الماضي. تضع كلمة şimdi النتيجة المتخيّلة في الحاضر، بينما تطرح الجملة الأخرى احتمالًا مستقبليًا.",
    ],
  },
  bookregister: {
    text: "Yeni işe başlayan Aslı, henüz tanışmadığı bir bölüm müdürüne yazıyor. Bir müşterinin itirazına cevap vermeden önce sözleşmenin ikinci maddesi hakkında görüş almak istiyor. Müdürün dosyayı yarın öğlene kadar incelemesi yeterli.",
    question: [
      "Which request states the deadline and fits this professional relationship?",
      "أي طلب يحدد المهلة ويناسب هذه العلاقة المهنية؟",
    ],
    choices: [
      "Sözleşmenin ikinci maddesini yarın öğlene kadar inceleyip görüşünüzü paylaşabilir misiniz?",
      "Yarın öğlene kadar şu maddeye bir baksana.",
    ],
    answer: 0,
    reason: [
      "Both mention the deadline. Görüşünüzü and misiniz mark polite address and the request specifies the expected response. Baksana can sound too familiar here.",
      "تحدّد الجملتان المهلة. تدلّ صيغتا görüşünüzü وmisiniz على المخاطبة المهذبة ويحدد الطلب الرد المطلوب. قد تبدو baksana مألوفة أكثر مما يناسب هذا السياق.",
    ],
  },
  bookediting: {
    text: "Duyuru taslağı şöyle bitiyor: “Başvurular iki aşamada değerlendirilecektir. Önce belgeler kontrol edilecek, ardından adaylarla görüşülecektir. Adayların belgelerini cuma gününe kadar göndermesi ve görüşmeye zamanında katılmaları beklenmektedir.” Editör son cümlenin iki eylemini aynı yapıda vermek istiyor.",
    question: [
      "Choose the edit with parallel plural possessive endings on both actions.",
      "اختر صياغة توحّد لاحقتَي الملكية للجمع في الفعلين.",
    ],
    choices: [
      "Adayların belgelerini cuma gününe kadar göndermeleri ve görüşmeye zamanında katılması beklenmektedir.",
      "Adayların belgelerini cuma gününe kadar göndermeleri ve görüşmeye zamanında katılmaları beklenmektedir.",
    ],
    answer: 1,
    reason: [
      "Gönder-me-leri and katıl-ma-ları share the same plural pattern. The vowel changes with harmony. The editing goal is consistency, not a ban on singular agreement in other contexts.",
      "تتوازى gönder-me-leri وkatıl-ma-ları في صيغة الجمع مع اختلاف الحركة بحسب الانسجام الصوتي. المطلوب هنا اتساق الأسلوب، وقد يصح الإفراد في سياقات أخرى.",
    ],
  },
  bookpresuppose: {
    text: "Kütüphane girişindeki duyuruda “Okuma salonu pazar günleri yeniden açılacak” yazıyordu. Ziyaretçilerden biri bu habere sevindi. Yanındaki arkadaşı ise binanın daha önce pazar günleri de açık olduğunu hiç bilmiyordu.",
    question: [
      "What does yeniden suggest about the past?",
      "إلى ماذا تشير yeniden بشأن الماضي؟",
    ],
    choices: [
      "Salon geçmişte de pazar günleri açıktı.",
      "Salonun çalışma saatleri artık hiç değişmeyecek.",
    ],
    answer: 0,
    reason: [
      "Yeniden presents Sunday opening as a return to an earlier arrangement. It says nothing about whether future changes are possible.",
      "تعرض yeniden فتح القاعة يوم الأحد بوصفه عودة إلى نظام سابق. ولا تتطرق إلى احتمال تغييرات مستقبلية.",
    ],
  },
};
