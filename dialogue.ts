import { scenes } from "./scenes.ts";
const meanings: Record<string, [string, string][]> = {
  "Hotel reception": [
    ["Welcome. Do you have a reservation?", "أهلًا بك. هل لديك حجز؟"],
    ["Yes, my name is Deniz Kaya.", "نعم، اسمي دنيز كايا."],
    ["A double room?", "غرفة لشخصين؟"],
    [
      "I have a room booked under Deniz Kaya.",
      "لدي غرفة محجوزة باسم دنيز كايا.",
    ],
    ["Are there two of you?", "هل أنتما شخصان؟"],
    ["No, just me. I’d like a quiet room.", "لا، أنا وحدي. أريد غرفة هادئة."],
    [
      "The room facing the garden isn’t ready yet. Can you wait half an hour?",
      "الغرفة المطلة على الحديقة ليست جاهزة بعد. هل يمكنك الانتظار نصف ساعة؟",
    ],
    [
      "Sure. Can I leave my suitcase here?",
      "بالطبع. هل يمكنني ترك حقيبتي هنا؟",
    ],
    ["Of course, let me take your suitcase.", "بالطبع، دعني آخذ حقيبتك."],
    ["Is there another room?", "هل توجد غرفة أخرى؟"],
    [
      "Yes, a room upstairs is ready.",
      "نعم، هناك غرفة جاهزة في الطابق العلوي.",
    ],
  ],
  "Lunch break": [
    ["What can we make for you?", "ماذا نحضّر لك؟"],
    ["Could I have a chicken sandwich?", "هل يمكنني طلب شطيرة دجاج؟"],
    ["Will you eat here?", "هل ستأكل هنا؟"],
    ["I’d like a chicken sandwich.", "أريد شطيرة دجاج."],
    ["Shall I bring it to the table?", "هل أحضرها إلى الطاولة؟"],
    [
      "To go, please. I have a meeting to get to.",
      "للسفري من فضلك. عليّ أن ألحق باجتماع.",
    ],
    [
      "The chicken will take ten minutes. A cheese sandwich is ready now.",
      "يحتاج الدجاج إلى عشر دقائق. شطيرة الجبن جاهزة الآن.",
    ],
    ["I’ll have cheese, then.", "إذًا أريد شطيرة الجبن."],
    ["All right, I’ll wrap it now.", "حسنًا، سأغلفها الآن."],
    [
      "I can wait. I’ll have an ayran too.",
      "يمكنني الانتظار. أريد لبن عيران أيضًا.",
    ],
    ["Of course, I’ll get your ayran now.", "بالطبع، سأحضر العيران الآن."],
  ],
  "Job application": [
    ["Can we talk about your application?", "هل يمكننا الحديث عن طلبك؟"],
    ["Of course. Did you receive my documents?", "بالطبع. هل وصلتكم مستنداتي؟"],
    ["Are you asking about your diploma?", "هل تسأل عن شهادتك؟"],
    ["Sure. Is a document missing?", "بالطبع. هل هناك مستند ناقص؟"],
    ["Are you worried about your diploma?", "هل أنت قلق بشأن شهادتك؟"],
    [
      "Actually, I’d like to know whether the reference letter arrived.",
      "في الحقيقة أود معرفة ما إذا كان خطاب التوصية قد وصل.",
    ],
    [
      "It hasn’t arrived yet. Can you send it today?",
      "لم يصل بعد. هل يمكنك إرساله اليوم؟",
    ],
    [
      "My former manager is on leave. Would it be all right to send it tomorrow?",
      "مديري السابق في إجازة. هل يمكنني إرساله غدًا؟",
    ],
    [
      "Yes, we can wait until noon tomorrow.",
      "نعم، يمكننا الانتظار حتى ظهر الغد.",
    ],
    [
      "I have a signed copy. Shall I email it?",
      "لدي نسخة موقّعة. هل أرسلها بالبريد الإلكتروني؟",
    ],
    [
      "Yes, please include your application number in the subject line.",
      "نعم، الرجاء كتابة رقم الطلب في خانة الموضوع.",
    ],
  ],
};
export function dialogueMeaning(scene: number, line: string) {
  const row = scenes[scene];
  return meanings[row[0]]?.[row.indexOf(line) - 2];
}
