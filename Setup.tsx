import { SlidersHorizontal } from "lucide-react";
import { useUi, translate } from "./Locale";
import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { catalog } from "./packLoader";
import type { State } from "./main";
import { grade } from "./logic";
import { queue } from "./reviews";
type Props = {
  s: State;
  save: (
    patch: Partial<State>,
    action?: string,
    answer?: string,
  ) => Promise<boolean>;
  audio: (line: string) => ReactNode;
};
export const preferences = {
  explanation: "en",
  minutes: 5,
  quickStep: 0,
  quickText: "",
  quickFeedback: "",
  replayDay: 5,
  language: "en",
  goal: "Shopping",
  placement: "A1-1",
  installHidden: false,
  reminder: "",
  quietStart: "22:00",
  quietEnd: "08:00",
  snooze: 0,
};
const labels: Record<string, string[]> = {
  "Study plan": ["Study plan", "خطة الدراسة", "Çalışma planı"],
  "Grammar Academy": ["Grammar Academy", "أكاديمية القواعد", "Dil bilgisi"],
  "Vocabulary Library": ["Vocabulary Library", "مكتبة المفردات", "Sözlük"],
  "Listen and write": ["Listen and write", "استمع واكتب", "Dinle ve yaz"],
  "Your answer": ["Your answer", "إجابتك", "Yanıtın"],
  Check: ["Check", "تحقق", "Kontrol et"],
  "Start today’s session": [
    "Start today’s session",
    "ابدأ جلسة اليوم",
    "Bugünkü çalışmayı başlat",
  ],
  "Resume session": ["Resume session", "استأنف الجلسة", "Çalışmaya dön"],
  "Next activity": ["Next activity", "النشاط التالي", "Sonraki etkinlik"],
  Skip: ["Skip", "تخطّ", "Atla"],
  "Finish early": ["Finish early", "إنهاء مبكر", "Erken bitir"],
  "Review due cards": [
    "Review due cards",
    "راجع البطاقات المستحقة",
    "Kartları tekrar et",
  ],
  "Grammar practice": [
    "Grammar practice",
    "تدريب القواعد",
    "Dil bilgisi alıştırması",
  ],
  "Search Turkish, English or Arabic": [
    "Search Turkish, English or Arabic",
    "ابحث بالتركية أو الإنجليزية أو العربية",
    "Türkçe, İngilizce veya Arapça ara",
  ],
  "Filter vocabulary": [
    "Filter vocabulary",
    "تصفية المفردات",
    "Sözlüğü filtrele",
  ],
  "Practise now": ["Practise now", "تدرّب الآن", "Şimdi çalış"],
  "More words": ["More words", "كلمات أخرى", "Daha fazla kelime"],
  "All topics": ["All topics", "كل المواضيع", "Tüm konular"],
  "Find a topic": ["Find a topic", "ابحث عن موضوع", "Konu ara"],
  "Show transcript": ["Show transcript", "عرض النص", "Metni göster"],
  "Show model": ["Show model", "عرض النموذج", "Örneği göster"],
  Recording: ["Recording", "التسجيل", "Kayıt"],
  "Speak and compare": [
    "Speak and compare",
    "تحدّث وقارن",
    "Konuş ve karşılaştır",
  ],
  "Further attempts are guided.": [
    "Further attempts are guided.",
    "المحاولات التالية بمساعدة.",
    "Sonraki denemeler destekli.",
  ],
  "Resume lesson": ["Resume lesson", "تابع الدرس", "Derse devam et"],
  "Delayed writing": ["Delayed writing", "كتابة مؤجلة", "Gecikmeli yazma"],
  "Revisit a difficult form": [
    "Revisit a difficult form",
    "راجع صيغة صعبة",
    "Zorlandığın biçimi tekrarla",
  ],
  "Repair a mistake": ["Repair a mistake", "صحّح خطأ", "Bir hatayı düzelt"],
  "Use vocabulary": ["Use vocabulary", "استخدم المفردات", "Kelimeleri kullan"],
  "Shop conversation": [
    "Shop conversation",
    "حوار في المتجر",
    "Mağazada konuşma",
  ],
  "Conversation studio": [
    "Conversation studio",
    "استوديو المحادثة",
    "Konuşma stüdyosu",
  ],
  "Independent writing": [
    "Independent writing",
    "كتابة مستقلة",
    "Bağımsız yazma",
  ],
  "Explore grammar": [
    "Explore grammar",
    "استكشف القواعد",
    "Dil bilgisini keşfet",
  ],
  "Continue · 6 min": [
    "Continue · 6 min",
    "متابعة · ٦ دقائق",
    "Devam et · 6 dk",
  ],
  "Handle a follow-up in a shop.": [
    "Handle a follow-up in a shop.",
    "أجب عن سؤال إضافي في المتجر.",
    "Mağazada bir soruyu yanıtla.",
  ],
  Navigation: ["Navigation", "التنقل", "Gezinme"],
  "Continue learning": [
    "Continue learning",
    "تابع التعلّم",
    "Öğrenmeye devam et",
  ],
  "Find a goal or form": [
    "Find a goal or form",
    "ابحث عن هدف أو صيغة",
    "Hedef veya biçim ara",
  ],
  "Clear filters": ["Clear filters", "مسح عوامل التصفية", "Filtreleri temizle"],
  All: ["All", "الكل", "Tümü"],
  "No results": ["No results", "لا توجد نتائج", "Sonuç bulunamadı"],
  "Skip to tabs": ["Skip to tabs", "انتقل إلى التبويبات", "Sekmelere geç"],
  "Switch theme": ["Switch theme", "تبديل المظهر", "Temayı değiştir"],
  "Say it in Turkish": ["Say it in Turkish", "قلها بالتركية", "Türkçe söyle"],
  "What does this mean?": [
    "What does this mean?",
    "ماذا يعني هذا؟",
    "Bu ne demek?",
  ],
  "Fill the gap": ["Fill the gap", "أكمل الفراغ", "Boşluğu doldur"],
  "Listen and recall": ["Listen and recall", "استمع وتذكّر", "Dinle ve hatırla"],
  "I know": ["I know", "أعرفها", "Biliyorum"],
  "I learn": ["I learn", "أتعلّمها", "Öğreniyorum"],
  Due: ["Due", "للمراجعة", "Bugün"],
  due: ["due", "مستحقة", "kart"],
  left: ["left", "متبقية", "kaldı"],
  "Review undone": ["Review undone", "أُلغيت المراجعة", "Tekrar geri alındı"],
  Undo: ["Undo", "تراجع", "Geri al"],
  "Saved in I learn": [
    "Saved in I learn",
    "حُفظت في أتعلّمها",
    "Öğreniyorum klasörüne kaydedildi",
  ],
  "Marked as known": [
    "Marked as known",
    "تم تحديدها كمعروفة",
    "Biliniyor olarak işaretlendi",
  ],
  New: ["New", "إضافة", "Yeni"],
  Cancel: ["Cancel", "إلغاء", "İptal"],
  "Custom flashcard": ["Custom flashcard", "بطاقة خاصة", "Özel kart"],
  "Front · prompt": ["Front · prompt", "الوجه · السؤال", "Ön · soru"],
  "Back · Turkish": ["Back · Turkish", "الظهر · التركية", "Arka · Türkçe"],
  Deck: ["Deck", "المجموعة", "Deste"],
  "My cards": ["My cards", "بطاقاتي", "Kartlarım"],
  "Example (optional)": [
    "Example (optional)",
    "مثال اختياري",
    "Örnek (isteğe bağlı)",
  ],
  "Also save in I learn": [
    "Also save in I learn",
    "احفظها أيضاً في أتعلّمها",
    "Öğreniyorum klasörüne de ekle",
  ],
  "Create card": ["Create card", "أنشئ البطاقة", "Kart oluştur"],
  "Card created": ["Card created", "تم إنشاء البطاقة", "Kart oluşturuldu"],
  "Revision only. Your review dates stay the same.": [
    "Revision only. Your review dates stay the same.",
    "للتدريب فقط. لن تتغير مواعيد المراجعة.",
    "Sadece alıştırma. Tekrar tarihleri değişmez.",
  ],
  "Swipe a card right to save it here.": [
    "Swipe a card right to save it here.",
    "اسحب البطاقة لليمين لحفظها هنا.",
    "Kartı buraya kaydetmek için sağa kaydır.",
  ],
  "Start revision": ["Start revision", "ابدأ المراجعة", "Tekrara başla"],
  Remove: ["Remove", "إزالة", "Kaldır"],
  "Removed from folder. Original card kept.": [
    "Removed from folder. Original card kept.",
    "أُزيلت من المجلد وبقيت البطاقة الأصلية.",
    "Klasörden çıkarıldı. Asıl kart korundu.",
  ],
  "Revision complete": [
    "Revision complete",
    "اكتملت المراجعة",
    "Tekrar tamamlandı",
  ],
  "Retry difficult cards": [
    "Retry difficult cards",
    "راجع البطاقات الصعبة",
    "Zor kartları tekrarla",
  ],
  "Review all again": [
    "Review all again",
    "راجع الكل مجدداً",
    "Tümünü tekrarla",
  ],
  "Back to folder": ["Back to folder", "العودة للمجلد", "Klasöre dön"],
  "Swipe left to finish or right to retry.": [
    "Swipe left to finish or right to retry.",
    "اسحب لليسار للإنهاء أو لليمين لإعادة المحاولة.",
    "Bitirmek için sola, tekrar için sağa kaydır.",
  ],
  "Swipe left for Good or right for Again and save.": [
    "Swipe left for Good or right for Again and save.",
    "اسحب لليسار إذا عرفتها أو لليمين لإعادتها وحفظها.",
    "Biliyorsan sola, tekrar edip kaydetmek için sağa kaydır.",
  ],
  Today: ["Today", "اليوم", "Bugün"],
  Learn: ["Learn", "تعلّم", "Öğren"],
  Cards: ["Cards", "البطاقات", "Kartlar"],
  Practice: ["Practice", "تدرّب", "Pratik"],
  Profile: ["Profile", "الملف الشخصي", "Profil"],
  "Check answer": ["Check answer", "تحقق من الإجابة", "Kontrol et"],
  "Save & exit": ["Save & exit", "احفظ واخرج", "Kaydet ve çık"],
  Hint: ["Hint", "تلميح", "İpucu"],
  "Too hard": ["Too hard", "صعب جداً", "Çok zor"],
  Type: ["Type", "اكتب", "Yaz"],
  Build: ["Build", "رتّب", "Sırala"],
  Aloud: ["Aloud", "بصوت عالٍ", "Sesli"],
  "Save card": ["Save card", "احفظ البطاقة", "Kartı kaydet"],
  Reveal: ["Reveal", "أظهر الإجابة", "Göster"],
  "I heard this today": [
    "I heard this today",
    "سمعت هذا اليوم",
    "Bugün duydum",
  ],
  "Suffix Lab": ["Suffix Lab", "مختبر اللواحق", "Ek atölyesi"],
};
export const label = (code: string, text: string) =>
  labels[text]?.[["en", "ar", "tr"].indexOf(code)] ?? translate(code, text);
const questions = [
  [
    "Listening",
    "Which detail does the staff member ask for?",
    "The model",
    "The price",
    "Hangi modeli arıyorsunuz?",
  ],
  [
    "Meaning",
    "Şu an elimizde yok.",
    "Not in stock right now",
    "Available at every branch",
    "",
  ],
  [
    "Form",
    "Where am I? Choose the correct location.",
    "Parktayım.",
    "Parkdayım.",
    "",
  ],
  [
    "Production",
    "Ask whether they have it in another branch.",
    "Başka şubenizde var mı?",
    "",
    "",
  ],
];
export function Setup({ s, save, audio }: Props) {
  const ui = useUi();

  const [scores, answer] = useState<string[]>([]),
    [text, T] = useState(""),
    i = scores.length;
  const hard = i === 2 && scores.filter((x) => x === "Matched").length === 2;
  const item = hard
    ? [
        "Form",
        "Choose the reported shipment question.",
        "Ne zaman gönderileceğini sordu.",
        "Ne zaman gönderilecek sordu.",
        "",
      ]
    : questions[i];
  const total = scores.filter((x) => x === "Matched").length;
  const unit = ["A1-1", "A1-2", "A1-3", "A1-5", "A2-1"][total];
  function record(score: string) {
    answer([...scores, score]);
    T("");
  }
  return (
    <details>
      <summary>
        <SlidersHorizontal aria-hidden size={20} />
        {ui("Study preferences")}
      </summary>
      <label>
        {ui("Explanation preference")}
        <select
          value={s.explanation}
          onChange={(e) => save({ explanation: e.target.value })}
        >
          <option value="en">English</option>
          <option value="ar">العربية</option>
        </select>
      </label>
      <label>
        {ui("Language")}
        <select
          value={s.language}
          onChange={(e) => save({ language: e.target.value })}
        >
          <option value="en">English</option>
          <option value="ar">العربية</option>
          <option value="tr">Türkçe</option>
        </select>
      </label>
      <label>
        {ui("Goal")}
        <select value={s.goal} onChange={(e) => save({ goal: e.target.value })}>
          {["Shopping", "Commuting", "Work", "Everyday life"].map((x) => (
            <option key={x} value={x}>
              {ui(x)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {ui("Starting unit")}
        <select
          value={s.placement}
          onChange={(e) => save({ placement: e.target.value })}
        >
          {catalog.map((u) => (
            <option value={u.id} key={u.id}>
              {u.id} · {ui(u.name)}
            </option>
          ))}
        </select>
      </label>
      <Time s={s} save={save} />
      <button type="button" onClick={() => save({ mute: !s.mute })}>
        {ui(s.mute ? "Sound off · enable" : "Sound on · disable")}
      </button>
      <details>
        <summary>{ui("Optional placement check")}</summary>
        {item ? (
          <>
            <small>
              {i + 1} / 4 · {ui(item[0])}
            </small>
            <p>{ui(item[1])}</p>
            {i === 0 && (
              <>
                {audio(item[4])}
                <button
                  type="button"
                  onClick={() => record("Listening skipped")}
                >
                  {ui("Skip audio")}
                </button>
              </>
            )}
            {i < 3 ? (
              ([1, 2].includes(i) ? [3, 2] : [2, 3]).map((n) => (
                <button
                  type="button"
                  key={item[n]}
                  disabled={i === 0 && s.mute}
                  className="row"
                  onClick={() => record(n === 2 ? "Matched" : "Review")}
                >
                  {ui(item[n])}
                </button>
              ))
            ) : (
              <>
                <textarea
                  aria-label={ui("Placement answer")}
                  value={text}
                  onChange={(e) => T(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() =>
                    record(
                      grade(text, [item[2], "Diğer şubenizde var mı?"]) ===
                        "match"
                        ? "Matched"
                        : "Compare · " + item[2],
                    )
                  }
                >
                  {ui("Check placement")}
                </button>
              </>
            )}
            <button type="button" onClick={() => record("Unknown")}>
              {ui("I don’t know")}
            </button>
          </>
        ) : (
          <>
            <h2>
              {ui("Try")} {unit}
            </h2>
            <p>
              {ui("Starting suggestion only. You can select any unit above.")}
            </p>
            {scores.map((x, n) => (
              <p key={questions[n][0]}>
                {ui(questions[n][0])} · {x}
              </p>
            ))}
            <button
              type="button"
              onClick={() =>
                save({ placement: unit }, "placement", scores.join(", "))
              }
            >
              {ui("Use")} {unit}
            </button>
            <button type="button" onClick={() => answer([])}>
              {ui("Retake")}
            </button>
          </>
        )}
      </details>
    </details>
  );
}
export function Time({ s, save }: Pick<Props, "s" | "save">) {
  const ui = useUi();

  return (
    <div className="segment budgets">
      {[2, 5, 10, 15, 20, 30, 45].map((n) => (
        <button
          type="button"
          key={n}
          aria-pressed={s.minutes === n}
          onClick={() => save({ minutes: n })}
        >
          {n} {ui("min")}
        </button>
      ))}
    </div>
  );
}
export function Plan({ s, save }: Pick<Props, "s" | "save">) {
  const ui = useUi();

  const cards = s.cards.filter((c) => !c.deleted && !c.suspended);
  const due = queue(cards, s.mute);
  const times = cards
    .flatMap((c) => c.reviews)
    .filter((r) => !r.undo && r.elapsed && r.elapsed < 120000)
    .sort((a, b) => b.time - a.time)
    .slice(0, 20);
  const seconds = times.length
    ? Math.max(
        8,
        Math.round(
          times.reduce((sum, x) => sum + x.elapsed!, 0) / times.length / 1000,
        ),
      )
    : 20;
  const count = Math.min(
    due.length,
    Math.max(1, Math.floor((20 * s.minutes) / seconds)),
  );
  const unit = catalog
    .slice(
      Math.max(
        0,
        catalog.findIndex((u) => u.id === s.placement),
      ),
    )
    .find((u) =>
      u.topics.some((_, i) => !s.completed.includes(u.id + "." + (i + 1))),
    );
  const next = s.course.unit && s.course.step ? s.course.unit : unit?.id;
  return (
    <>
      <Time s={s} save={save} />
      <small>
        {ui(s.goal)} · {due.length} {ui("due ·")} {seconds}{" "}
        {ui("seconds per review")}{" "}
        {ui(times.length ? "recent average" : "starting estimate")}
      </small>
      {count > 0 && (
        <Link className="row" to="/cards">
          {ui("Recall")} {count} {ui("of")} {due.length}
        </Link>
      )}
      {s.errors.length > 0 && (
        <Link className="row" to="/practice#repairs">
          {ui("Repair ·")} {new Set(s.errors).size} {ui("saved")}
        </Link>
      )}
      {s.minutes === 2 ? (
        <Link className="row" to="/quick">
          {ui("Three quick attempts")}
        </Link>
      ) : due.length > 20 ? (
        <p>
          {ui("Work through a small review batch before adding new material.")}
        </p>
      ) : (
        next && (
          <Link className="row" to={"/unit/" + next}>
            {ui("Next lesson ·")} {next}
          </Link>
        )
      )}
      <Link className="row" to="/practice">
        {ui("Try a fresh conversation")}
      </Link>
    </>
  );
}
export function Quick({ s, save }: Pick<Props, "s" | "save">) {
  const ui = useUi();

  const nav = useNavigate(),
    n = [0, 1, 2, 3].includes(s.quickStep) ? s.quickStep : 0,
    t = s.quickText,
    result = s.quickFeedback;
  const [busy, B] = useState(false);
  const items = [
    ["Ask for a charger.", "Şarj aleti var mı?"],
    ["Ask where someone is.", "Neredesin?"],
    ["Ask when it will arrive.", "Ne zaman gelir?"],
  ];
  return (
    <>
      <div className="title">
        <h1>{ui("Two minutes")}</h1>
        <Link to="/today">{ui("Save & exit")}</Link>
      </div>
      <progress aria-label={ui("Quick practice")} max={3} value={n} />
      {n === 3 ? (
        <>
          <h2>Başka şubenizde var mı?</h2>
          <p>
            {ui("Use this when the shelf is empty. Ask about another branch.")}
          </p>
          <button
            type="button"
            className="go"
            onClick={async () => {
              if (
                await save({ quickStep: 0, quickText: "", quickFeedback: "" })
              )
                nav("/today", { replace: true });
            }}
          >
            {ui("Finish")}
          </button>
        </>
      ) : (
        <>
          <small>{n + 1} / 3</small>
          <h2 className="unfold" key={n} aria-live="polite">
            {ui(items[n][0])}
          </h2>
          <textarea
            lang="tr"
            aria-label={ui("Quick answer")}
            value={t}
            readOnly={!!result || busy}
            onChange={(e) => save({ quickText: e.target.value })}
          />
          {result ? (
            <>
              <p role="status">{ui(result)}</p>
              <p lang="tr">{items[n][1]}</p>
              <button
                type="button"
                className="go"
                onClick={() =>
                  save({ quickText: "", quickFeedback: "", quickStep: n + 1 })
                }
              >
                {ui("Next")}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="go"
              disabled={!t.trim() || busy}
              onClick={async () => {
                B(true);
                const expected = items[n][1],
                  g = grade(t, [expected]);
                await save(
                  {
                    quickFeedback: g,
                    ...(g === "match"
                      ? {}
                      : { errors: [expected, ...s.errors] }),
                  },
                  "quick " + expected,
                  t,
                );
                B(false);
              }}
            >
              {ui("Check")}
            </button>
          )}
        </>
      )}
    </>
  );
}
