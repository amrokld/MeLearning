type Cue = [string, string, string, string, ...string[]];
export const prompts: Record<string, Cue[]> = {
  case: [
    [
      "at the station · istasyon",
      "في المحطة · istasyon",
      "istasyonda",
      "Seni istasyonda bekliyorum.",
    ],
    [
      "at the supermarket · market",
      "في السوبرماركت · market",
      "markette",
      "Markette süt kalmamış.",
    ],
    [
      "at the hotel · otel",
      "في الفندق · otel",
      "otelde",
      "Saat sekizde otelde buluşalım.",
    ],
    [
      "at the beach · plaj",
      "على الشاطئ · plaj",
      "plajda",
      "Çocuklar plajda oynuyor.",
    ],
  ],
  harmony: [
    ["rooms · plural of oda", "غرف · اجمع oda", "odalar", "Odalar hazır."],
    [
      "keys · plural of anahtar",
      "مفاتيح · اجمع anahtar",
      "anahtarlar",
      "Anahtarlar masada.",
    ],
    [
      "bridges · plural of köprü",
      "جسور · اجمع köprü",
      "köprüler",
      "Köprüler açık.",
    ],
    [
      "villages · plural of köy",
      "قرى · اجمع köy",
      "köyler",
      "Köyler çok yakın.",
    ],
  ],
  tense: [
    [
      "I arrived · gelmek, definite past",
      "وصلتُ · gelmek في الماضي المباشر",
      "geldim",
      "Dün erken geldim.",
    ],
    [
      "We left · çıkmak, definite past",
      "خرجنا · çıkmak في الماضي المباشر",
      "çıktık",
      "Saat üçte çıktık.",
    ],
    [
      "You saw · görmek, singular definite past",
      "رأيتَ · görmek للمفرد في الماضي المباشر",
      "gördün",
      "Onu dün gördün.",
    ],
    [
      "I read · okumak, definite past",
      "قرأتُ · okumak في الماضي المباشر",
      "okudum",
      "Mesajı okudum.",
    ],
  ],
  negative: [
    [
      "I am not ready · hazır",
      "لست مستعدًا · hazır",
      "Hazır değilim.",
      "Henüz hazır değilim.",
      "Ben hazır değilim.",
    ],
    [
      "We are not at home · evde",
      "لسنا في المنزل · evde",
      "Evde değiliz.",
      "Bu akşam evde değiliz.",
      "Biz evde değiliz.",
    ],
    ["There is no water · su", "لا يوجد ماء · su", "Su yok.", "Şişede su yok."],
    [
      "The door is not open · açık",
      "الباب ليس مفتوحًا · açık",
      "Kapı açık değil.",
      "Kapı açık değil, lütfen bekleyin.",
    ],
  ],
  order: [
    [
      "Start with dün and end with the verb · aldım / bilet / dün",
      "ابدأ بـ dün واختم بالفعل · aldım / bilet / dün",
      "Dün bilet aldım.",
      "Dün bilet aldım, bugün gidiyorum.",
    ],
    [
      "Start with Ece, end with the verb · okuyor / kitap / Ece",
      "ابدأ باسم Ece واختم بالفعل · okuyor / kitap / Ece",
      "Ece kitap okuyor.",
      "Ece kitap okuyor, ben dinliyorum.",
    ],
    [
      "Start with Biz · bekliyoruz / seni / Biz",
      "ابدأ بـ Biz · bekliyoruz / seni / Biz",
      "Biz seni bekliyoruz.",
      "Biz seni bekliyoruz, acele etme.",
      "Biz bekliyoruz seni.",
    ],
    [
      "Start with Yarın and end with the verb · döneceğim / eve / Yarın",
      "ابدأ بـ Yarın واختم بالفعل · döneceğim / eve / Yarın",
      "Yarın eve döneceğim.",
      "Yarın eve döneceğim, bugün değil.",
    ],
  ],
  spelling: [
    [
      "in Ankara · write the suffix on the name",
      "في أنقرة · ألحق اللاحقة بالاسم",
      "Ankara'da",
      "Ankara'da yaşıyorum.",
    ],
    [
      "I am at work too · start with Ben",
      "أنا أيضًا في العمل · ابدأ بـ Ben",
      "Ben de işteyim.",
      "Ben de işteyim, sonra konuşalım.",
    ],
    [
      "Are you at home? · singular",
      "هل أنت في المنزل؟ · للمفرد",
      "Evde misin?",
      "Şimdi evde misin?",
      "Sen evde misin?",
    ],
    [
      "from İzmir · write the suffix on the name",
      "من إزمير · ألحق اللاحقة بالاسم",
      "İzmir'den",
      "İzmir'den geldim.",
    ],
  ],
  words: [
    [
      "the bill at a restaurant",
      "الحساب في المطعم",
      "hesap",
      "Hesabı alabilir miyim?",
    ],
    ["a railway platform", "رصيف القطار", "peron", "Tren hangi peronda?"],
    ["a room key", "مفتاح غرفة", "oda anahtarı", "Oda anahtarı nerede?"],
    [
      "a return ticket",
      "تذكرة عودة",
      "dönüş bileti",
      "Dönüş bileti almak istiyorum.",
    ],
  ],
  listening: [
    [
      "What are you looking for?",
      "عمّ تبحثون؟",
      "Ne arıyorsunuz?",
      "Bir adaptör arıyorum.",
    ],
    [
      "Would you like it with milk?",
      "هل تفضّلونه بالحليب؟",
      "Sütlü mü olsun?",
      "Hayır, sütsüz olsun.",
    ],
    [
      "Did you do an internship?",
      "هل قمتم بتدريب عملي؟",
      "Staj mı yaptınız?",
      "Evet, geçen yaz.",
    ],
    [
      "How did you like the flat?",
      "ما رأيكم في الشقة؟",
      "Evi nasıl buldunuz?",
      "Çok aydınlık.",
    ],
  ],
  questions: [
    ["Is it far? · uzak", "هل هو بعيد؟ · uzak", "Uzak mı?", "Durak uzak mı?"],
    [
      "Are you ready? · singular, hazır",
      "هل أنت مستعد؟ · للمفرد، hazır",
      "Hazır mısın?",
      "Yola çıkmaya hazır mısın?",
      "Sen hazır mısın?",
    ],
    [
      "Is it possible? · mümkün",
      "هل هذا ممكن؟ · mümkün",
      "Mümkün mü?",
      "Bugün mümkün mü?",
    ],
    [
      "Are we late? · geç, use a nominal sentence",
      "هل نحن متأخرون؟ · جملة اسمية مع geç",
      "Geç miyiz?",
      "Sence geç miyiz?",
      "Biz geç miyiz?",
    ],
  ],
};
