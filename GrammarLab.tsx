import { verbMeaning } from "./morphology";
import { useState } from "react";
import {
  conjugate,
  decline,
  harmony,
  nouns,
  verbs,
  persons,
  tenses,
} from "./morphology";
import type { Props } from "./Daily";
import { grade } from "./logic";
export type Words = (en: string, ar: string, tr: string) => string;
function Select({
  name,
  values,
  value,
  set,
}: {
  name: string;
  values: string[];
  value: number;
  set: (n: number) => void;
}) {
  return (
    <label>
      {name}
      <select value={value} onChange={(e) => set(+e.target.value)}>
        {values.map((x, i) => (
          <option key={x} value={i}>
            {x}
          </option>
        ))}
      </select>
    </label>
  );
}
function Try({ value, w }: { value: string; w: Words }) {
  const [answer, A] = useState(""),
    [show, S] = useState(false);
  return (
    <details>
      <summary>
        {w("Practise this form", "تدرب على الصيغة", "Biçimi çalış")}
      </summary>
      <label>
        {w("Rebuild from memory", "أعد البناء من الذاكرة", "Hafızadan kur")}
        <input
          dir="ltr"
          lang="tr"
          value={answer}
          onChange={(e) => {
            A(e.target.value);
            S(false);
          }}
        />
      </label>
      <button type="button" disabled={!answer.trim()} onClick={() => S(true)}>
        {w("Compare", "قارن", "Karşılaştır")}
      </button>
      {show && (
        <p role="status">
          {grade(answer, [value]) === "match"
            ? "✓"
            : w(
                "Compare the parts above",
                "قارن الأجزاء أعلاه",
                "Yukarıdaki parçaları karşılaştır",
              )}{" "}
          <bdi>{value}</bdi>
        </p>
      )}
    </details>
  );
}
const plurals = [
  "houses",
  "schools",
  "jobs",
  "parks",
  "lakes",
  "roads",
  "cars",
  "books",
  "children",
  "trees",
  "colours",
  "mouths",
  "hours",
  "doors",
  "roses",
  "cities",
  "tables",
  "milks",
];
const arabicPlural =
  "بيوت مدارس أعمال حدائق بحيرات طرق سيارات كتب أطفال أشجار ألوان أفواه ساعات أبواب ورود مدن طاولات ألبان".split(
    " ",
  );
export function GrammarLab({ w, audio }: { w: Words; audio: Props["audio"] }) {
  const [entry, Enter] = useState("");
  const [r, R] = useState(0),
    [plural, P] = useState(false),
    [our, O] = useState(false),
    [k, K] = useState(4);
  const [v, V] = useState(0),
    [t, T] = useState(0),
    [p, F] = useState(0),
    [neg, N] = useState(false),
    [q, Q] = useState(false);
  const [time, H] = useState(0),
    [loc, L] = useState(0),
    [obj, B] = useState(0),
    [draft, U] = useState<number[]>([]);
  const [root, , en, ar] = nouns[r],
    h = harmony(root),
    noun = decline(root, plural, our, k);
  const forms = ["∅", "-(y)I", "-(y)A", "-DA", "-DAn", "-(n)In", "-(y)lA"];
  const names = [
    w("Bare", "مجرد", "Yalın"),
    w("Object", "مفعول", "Belirtme"),
    w("To", "إلى", "Yönelme"),
    w("At", "في", "Bulunma"),
    w("From", "من", "Ayrılma"),
    w("Of", "ملكية", "İlgi"),
    w("With", "مع", "Birliktelik"),
  ];
  const a = plural ? arabicPlural[r] : ar;
  const gloss = (i: number) => [
    ["", "", "to ", "at ", "from ", "of ", "with "][i] +
      (our ? "our " : "the ") +
      (plural ? plurals[r] : en),
    ["", "", "إلى ", "في ", "من ", "مِلك ", "مع "][i] +
      (our ? a.replace(/ة$/, "ت") + "نا" : "ال" + a),
  ];
  const verb = conjugate(v, t, p, neg, q);
  const meaning = verbMeaning(v, t, p, neg, q);
  const choices = [
    w("Continuous", "مستمر", "Şimdiki"),
    w("Past", "ماضٍ", "Geçmiş"),
    w("Reported", "منقول", "Duyulan"),
    w("Future", "مستقبل", "Gelecek"),
    w("Habit", "عادة", "Geniş"),
  ];
  const sentence = conjugate(2, 0, p, neg, q);
  const tokens = [
    persons[p],
    ["şimdi", "bugün"][time],
    ["evde", "okulda"][loc],
    ["bir mektup", "bir mesaj"][obj],
    ...sentence.value.split(" "),
  ];
  const order = [3, 0, 4, 2, 1, ...(q ? [5] : [])];
  const current = draft.map((i) => tokens[i]).join(" ");
  return (
    <details className="labbook">
      <summary>
        {w("Grammar lab", "مختبر القواعد", "Dil bilgisi laboratuvarı")}
      </summary>
      <details>
        <summary>
          {w(
            "Suffix builder & vowel harmony",
            "بناء اللواحق والانسجام الصوتي",
            "Ekler ve ünlü uyumu",
          )}
        </summary>
        <label>
          {w(
            "Explore a supported word",
            "اكتب كلمة مدعومة",
            "Desteklenen sözcük ara",
          )}
          <input
            lang="tr"
            dir="ltr"
            list="lab-roots"
            value={entry}
            onChange={(e) => {
              const input = e.target.value;
              Enter(input);
              const idx = nouns.findIndex(
                (x) =>
                  x[0] ===
                  input.trim().normalize("NFC").toLocaleLowerCase("tr"),
              );
              if (idx !== -1) R(idx);
            }}
          />
        </label>
        <datalist id="lab-roots">
          {nouns.map(([x]) => (
            <option key={x} value={x} />
          ))}
        </datalist>
        {entry &&
          entry.trim().normalize("NFC").toLocaleLowerCase("tr") !== root && (
            <p role="status">
              {w(
                "Choose a listed word. The last supported noun remains below.",
                "اختر من القائمة. يبقى آخر اسم مدعوم أدناه.",
                "Listeden seç. Son desteklenen isim aşağıda kalır.",
              )}
            </p>
          )}
        <div className="twocol">
          <Select
            name={w("Noun", "الاسم", "İsim")}
            value={r}
            set={(i) => {
              R(i);
              Enter("");
            }}
            values={nouns.map((x) => x[0])}
          />
          <Select
            name={w("Case", "الحالة", "Hâl")}
            value={k}
            set={K}
            values={forms.map((x, i) => names[i] + " · " + x)}
          />
        </div>
        <div className="bookbuttons">
          <button
            type="button"
            aria-pressed={plural}
            onClick={() => P(!plural)}
          >
            {w("Plural", "جمع", "Çoğul")}
          </button>
          <button type="button" aria-pressed={our} onClick={() => O(!our)}>
            {w("Our", "ملكنا", "Bizim")}
          </button>
        </div>
        <p dir="ltr" lang="tr">
          {root.slice(0, root.lastIndexOf(h.last))}
          <mark>{h.last}</mark>
          {root.slice(root.lastIndexOf(h.last) + 1)} · A → {h.A} · I → {h.I} · D
          → {h.D}
        </p>
        <p>
          {root === "saat"
            ? w(
                "Saat takes front endings despite a.",
                "تأخذ saat لواحق أمامية رغم a.",
                "Saat ince ek alır.",
              )
            : w(
                "Use the last vowel of each new stem. After f s t k ç ş h p choose t.",
                "اتبع آخر حركة للجذع الجديد وبعد f s t k ç ş h p اختر t.",
                "Yeni gövdenin son ünlüsüne bak. Sert ünsüzden sonra t kullan.",
              )}
        </p>
        {root !== noun.parts[0] && (
          <p>
            {w("Vowel stem", "جذع قبل حركة", "Ünlü öncesi")}{" "}
            <bdi>
              {root} → {noun.parts[0]}
            </bdi>
          </p>
        )}
        <h3 dir="ltr">
          {noun.parts.join(" + ")} → {noun.value}
        </h3>
        <p>
          {gloss(k)[0]} · <bdi dir="rtl">{gloss(k)[1]}</bdi>
        </p>
        {audio(noun.value)}
        <Try key={noun.value} value={noun.value} w={w} />
        {forms.map((x, i) => (
          <button
            type="button"
            className="row"
            key={x}
            aria-pressed={k === i}
            onClick={() => K(i)}
          >
            <bdi>
              {x} · {decline(root, plural, our, i).value}
            </bdi>{" "}
            {names[i]}
          </button>
        ))}
      </details>
      <details>
        <summary>
          {w(
            "Verb lab & sentence builder",
            "مختبر الفعل وبناء الجملة",
            "Fiil ve cümle kurma",
          )}
        </summary>
        <div className="twocol">
          <Select
            name={w("Verb", "الفعل", "Fiil")}
            values={verbs.map((x) => x[0])}
            value={v}
            set={V}
          />
          <Select
            name={w("Tense", "الزمن", "Zaman")}
            values={tenses.map((x, i) => x + " · " + choices[i])}
            value={t}
            set={T}
          />
          <Select
            name={w("Person", "الشخص", "Kişi")}
            values={persons}
            value={p}
            set={(i) => {
              F(i);
              U([]);
            }}
          />
        </div>
        <div className="bookbuttons">
          <button
            type="button"
            aria-pressed={neg}
            onClick={() => {
              N(!neg);
              U([]);
            }}
          >
            {w("Negative", "منفي", "Olumsuz")}
          </button>
          <button
            type="button"
            aria-pressed={q}
            onClick={() => {
              Q(!q);
              U([]);
            }}
          >
            {w("Question", "سؤال", "Soru")}
          </button>
        </div>
        <p lang="tr" dir="ltr">
          {verbs[v][1]} → {verb.parts.join(" + ")} → <b>{verb.value}</b>
        </p>
        <p dir="ltr" lang="en">
          {meaning.en}
        </p>
        <p dir="rtl" lang="ar">
          {meaning.ar}
        </p>
        {audio(verb.value)}
        <Try key={verb.value} value={verb.value} w={w} />
        <table>
          <caption>
            {choices[t]} · {w("Select a form", "اختر صيغة", "Biçim seç")}
          </caption>
          <thead>
            <tr>
              <th scope="col">{w("Person", "الشخص", "Kişi")}</th>
              {["+", "−", "+ ?", "− ?"].map((x) => (
                <th key={x} scope="col">
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {persons.map((person, i) => (
              <tr key={person}>
                <th scope="row">{person}</th>
                {[0, 1, 2, 3].map((j) => (
                  <td key={j}>
                    <button
                      type="button"
                      lang="tr"
                      dir="ltr"
                      aria-pressed={p === i && neg === !!(j % 2) && q === j > 1}
                      onClick={() => {
                        F(i);
                        N(!!(j % 2));
                        Q(j > 1);
                        U([]);
                      }}
                    >
                      {conjugate(v, t, i, !!(j % 2), j > 1).value}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <h3>
          {w(
            "Build a message with yazmak",
            "اكتب رسالة مع yazmak",
            "Yazmak ile cümle kur",
          )}
        </h3>
        <p>
          {w(
            "Use the person and switches above. Order subject, time, place, object, then the continuous verb and any question particle.",
            "استعمل الشخص والنفي والسؤال أعلاه. رتّب الفاعل فالزمن فالمكان فالمفعول فالفعل المستمر ثم أداة السؤال إن وجدت.",
            "Yukarıdaki kişi ve seçeneklerle özne, zaman, yer, nesne, şimdiki zaman ve varsa soru ekini sırala.",
          )}
        </p>
        <div className="twocol">
          {[
            ["şimdi", "bugün"],
            ["evde", "okulda"],
            ["bir mektup", "bir mesaj"],
          ].map((x, i) => (
            <Select
              key={x[0]}
              name={
                [
                  w("Time", "الزمن", "Zaman"),
                  w("Place", "المكان", "Yer"),
                  w("Object", "المفعول", "Nesne"),
                ][i]
              }
              values={x}
              value={[time, loc, obj][i]}
              set={(j) => {
                [H, L, B][i](j);
                U([]);
              }}
            />
          ))}
        </div>
        <div dir="ltr" className="bookbuttons">
          {order.map((i) => (
            <button
              type="button"
              key={i}
              disabled={draft.includes(i)}
              onClick={() => U([...draft, i])}
            >
              {tokens[i]}
            </button>
          ))}
        </div>
        <p dir="ltr" lang="tr">
          {current}
        </p>
        {draft.length === tokens.length && (
          <p role="status">
            {current === tokens.join(" ")
              ? w(
                  "Neutral order. Person follows the question particle here when singular.",
                  "ترتيب محايد. تتبع علامة المفرد أداة السؤال هنا.",
                  "Yansız sıra. Tekil kişi eki soruda soru ekine gelir.",
                )
              : w(
                  "Compare the neutral model. Moving a word can shift focus. Keep the question with its verb for this reading.",
                  "قارن بالنموذج المحايد. قد ينقل التقديم البؤرة. أبق السؤال مع الفعل لهذا المعنى.",
                  "Yansız sırayla karşılaştır. Yer değişimi odağı değiştirebilir. Bu anlamda soru ekini fiille tut.",
                )}{" "}
            <bdi>{tokens.join(" ")}</bdi>
          </p>
        )}
        <button type="button" onClick={() => U([])}>
          {w("Reset", "إعادة", "Sıfırla")}
        </button>
      </details>
    </details>
  );
}
