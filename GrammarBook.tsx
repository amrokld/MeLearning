import { Bookmark, ArrowUpRight } from "lucide-react";
import { useState, useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { readings } from "./reading";
import book from "./grammarBook.json";
import refs from "./grammarSources.json";
import { GrammarLab, type Words } from "./GrammarLab";
import { lookup } from "./morphology";
import { useUi } from "./Locale";
import { evidence } from "./study";
import { date, grade, recallFeedback } from "./logic";
import type { Props } from "./Daily";
import type { EventRow } from "./storage";
import "./book.css";
type Topic = (typeof book)[number];
type Example = Topic["examples"][number];
type Input = Props & {
  topicKey?: string;
  rows: EventRow[];
  card: (x: Example, id: string) => ReactNode;
};
const path = (x: Topic) => "/grammar/" + x.slug;
const levels = [...new Set(book.map((x) => x.level))];
const index = book.map((x) => [
  x.title,
  x.arabic,
  x.tr,
  x.aliases,
  x.en,
  x.ar,
  x.note,
  x.noteAr,
  ...x.examples.flatMap((a) => [a.tr, a.en, a.ar]),
  ...x.table.flatMap((a) => [a.tr, a.en, a.ar]),
  ...x.related.map((r) => book.find((t) => t.id === r)?.title ?? ""),
]);
function search(q: string) {
  const s = lookup(q);
  return book
    .flatMap((x, i) => {
      const field = index[i].find((v) => lookup(v).includes(s));
      if (!field) return [];
      const start = lookup(field).indexOf(s);
      return [{ x, field, start, rank: index[i].indexOf(field) }];
    })
    .sort((a, b) => a.rank - b.rank);
}
function FieldNotes({
  x,
  arabic,
  w,
  audio,
}: {
  x: Topic;
  arabic: boolean;
  w: Words;
  audio: Props["audio"];
}) {
  const [prompt, P] = useState("");
  const [attempt, T] = useState("");
  const [checked, C] = useState(false);
  if (!x.table.length) return null;
  const selected = x.table.find((row) => row.tr === prompt);
  return (
    <section className="fieldnotes">
      <h3>{w("Patterns in context", "التراكيب في السياق", "Bağlam içinde")}</h3>
      {x.table
        .filter((row) => row !== selected)
        .map((row) => (
          <details key={row.tr}>
            <summary dir="ltr" lang="tr">
              {row.tr}
            </summary>
            <p dir="auto">{arabic ? row.ar : row.en}</p>
            {!row.tr.includes("→") && audio(row.tr.replaceAll("·", ""))}
            <button
              type="button"
              onClick={(e) => {
                P(row.tr);
                T("");
                C(false);
                e.currentTarget.closest("details")?.removeAttribute("open");
              }}
            >
              {w("Practise this row", "تدرب على هذا السطر", "Bu satırı çalış")}
            </button>
          </details>
        ))}
      {selected && (
        <div>
          <p dir="auto">{arabic ? selected.ar : selected.en}</p>
          <button type="button" onClick={() => P("")}>
            {w("Return to examples", "العودة للأمثلة", "Örneklere dön")}
          </button>
          <label>
            {w(
              "Recall the model",
              "استرجع النموذج المحدد",
              "Seçili örneği hatırla",
            )}
            <input
              lang="tr"
              dir="ltr"
              value={attempt}
              onChange={(e) => {
                T(e.target.value);
                C(false);
              }}
            />
          </label>
          <button
            type="button"
            disabled={!attempt.trim()}
            onClick={() => C(true)}
          >
            {w("Compare", "قارن", "Karşılaştır")}
          </button>
          {checked && (
            <p role="status">
              {grade(attempt, [
                prompt.split("→").at(-1)!.trim().replaceAll("·", ""),
              ]) === "match"
                ? "✓"
                : w("Model", "النموذج", "Örnek")}{" "}
              <bdi>{prompt}</bdi>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
function Breakdown({ ex, w }: { ex: Example; w: Words }) {
  const [n, N] = useState(0);
  const parts = ex.parts.split(/(·| )/).filter((x) => x !== "·" && x !== " ");
  const role = (part: string, i: number) => {
    const p = part.replace(/[?.!]/g, "");
    if (ex.parts === "Ben ev·de·y·im." && i === 0)
      return w("I · speaker", "أنا · المتكلم", "Ben · konuşan");
    if (p.toLocaleLowerCase("tr") === "ev")
      return w("Home · noun root", "بيت · جذر الاسم", "Ev · isim kökü");
    if (ex.parts === "A·ra·ba" || ex.parts === "An·ka·ra")
      return w("Syllable", "مقطع", "Hece");
    if (/^(mı|mi|mu|mü)$/.test(p) && ex.parts.includes(" " + p))
      return w("Question particle", "أداة الاستفهام", "Soru eki");
    if (!i || !ex.parts.includes("·" + part))
      return w("Word or stem", "كلمة أو جذع", "Sözcük veya gövde");
    if (/^(da|de|ta|te|dan|den|tan|ten)$/.test(p))
      return w("Case", "حالة", "Hâl");
    if (/^(lar|ler)$/.test(p)) return w("Plural", "جمع", "Çoğul");
    if (/^(yor|di|dı|du|dü|ti|tı|tu|tü|mış|miş|muş|müş|acak|ecek)$/.test(p))
      return w("Time or viewpoint", "زمن أو منظور", "Zaman veya görünüş");
    if (p === "y") return w("Link", "وصل", "Bağlantı");
    if (ex.parts.includes("imiz·den") && p === "imiz")
      return w("Our", "ملكنا", "Bizim");
    if (ex.parts === "Ben ev·de·y·im." && p === "im")
      return w("I", "أنا", "Ben");
    return w("Ending or segment", "لاحقة أو مقطع", "Ek veya parça");
  };
  return (
    <div>
      <div className="bookbuttons" dir="ltr">
        {parts.map((part, i) => (
          <button
            type="button"
            key={parts.slice(0, i + 1).join("·")}
            className={
              "piece piece" +
              (i === 0 || !ex.parts.includes("·" + part)
                ? 0
                : /^(da|de|ta|te|dan|den|tan|ten)[.!?]?$/.test(part)
                  ? 1
                  : /^(yor|[dt][ıiuü]|m[ıiuü]ş|acak|ecek)[.!?]?$/.test(part)
                    ? 2
                    : /^(imiz|ımız|umuz|ümüz)$/.test(part)
                      ? 4
                      : 3)
            }
            aria-pressed={i === n}
            onClick={() => N(i)}
            lang="tr"
          >
            {part}
          </button>
        ))}
      </div>
      <small aria-live="polite">
        <bdi>{parts[n]}</bdi> · {role(parts[n], n)}
      </small>
      <p lang="en" dir="ltr">
        {ex.en}
      </p>
      <p lang="ar" dir="rtl">
        {ex.ar}
      </p>
    </div>
  );
}
function Workshop({
  audio: propsAudio,
  rows: propsRows,
  topic: x,
  w,
  s,
  save,
  arabic,
}: { topic: Topic; w: Words; arabic: boolean; rows: EventRow[] } & Props) {
  const ui = useUi(),
    id = x.slug;
  const day = date(new Date(), s.zone);
  const [busy, B] = useState(false);
  const draft = s.attempts[id];
  const step = Math.max(
    0,
    x.exercises.findIndex((z) => z.type === draft?.result.split(":")[0]),
  );
  const stage = x.exercises[step];
  const current = draft ?? {
    id,
    text: "",
    result: "recognise",
    aided: false,
    day,
  };
  const result = current.result.split(":")[1];
  const ex = x.examples[stage.index];
  const contextual = step === 1 ? x.gap : null;
  const target = stage.answer;
  const options = ex.tr.includes(" ") ? ex.tr.split(" ") : [...ex.tr];
  const [ids, J] = useState<number[]>([]);
  const prompts = [
    w(
      "Choose the model for this meaning",
      "اختر النموذج المناسب للمعنى",
      "Anlama uygun örneği seç",
    ),
    w("Supply the missing part", "أكمل الجزء الناقص", "Eksik parçayı yaz"),
    w("Correct this version", "صحح هذه الصياغة", "Bu biçimi düzelt"),
    w("Translate from memory", "ترجم من الذاكرة", "Hafızadan çevir"),
    w("Reconstruct the model", "أعد ترتيب النموذج", "Örneği yeniden kur"),
    w(
      "Write a different example using the same pattern. Compare it yourself.",
      "اكتب مثالاً آخر بالنمط نفسه ثم قيّمه بنفسك.",
      "Aynı yapıyla başka bir örnek yaz ve kendin değerlendir.",
    ),
  ];
  const format = (i: number) => ({
    id,
    text: "",
    aided: false,
    day,
    result: x.exercises[i].type,
  });
  async function select(i: number) {
    J([]);
    await save({ exercise: format(i) });
  }
  async function submit(text: string) {
    if (busy || !text.trim()) return;
    B(true);
    const self = step === 5;
    const ok =
      grade(text, step === 3 ? [target, ...x.alternatives] : [target]) ===
      "match";
    const independent =
      step === 3 &&
      !current.aided &&
      !result &&
      !propsRows.some(
        (e) =>
          e.day === day &&
          e.action.startsWith("study " + id + " ") &&
          e.action.endsWith(" translate"),
      );
    const action = self
      ? "book reflection " + id
      : "study " +
        id +
        " " +
        (ok ? "pass" : "retry") +
        " " +
        (independent ? "independent" : "guided") +
        " " +
        stage.type;
    await save(
      {
        exercise: {
          ...current,
          day,
          text,
          aided: true,
          result: stage.type + ":" + (self ? "self" : ok ? "ok" : "compare"),
        },
      },
      action,
      text,
    );
    B(false);
  }
  const gloss = contextual
    ? arabic
      ? contextual.ar
      : contextual.en
    : arabic
      ? ex.ar
      : ex.en;
  return (
    <section className="bookwork">
      <h3>
        {w("Practice", "تدريب", "Alıştırma")} · {step + 1}/6
      </h3>
      <div className="bookbuttons">
        {prompts.map((label, i) => (
          <button
            type="button"
            key={label}
            aria-label={i + 1 + " · " + label}
            aria-pressed={step === i}
            disabled={busy}
            onClick={() => select(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <h4>{prompts[step]}</h4>
      {step !== 5 && <p dir="auto">{gloss}</p>}
      {step === 0 ? (
        <div dir="ltr" className="bookbuttons">
          {[ex.tr, x.wrong].sort().map((a) => (
            <button
              type="button"
              key={a}
              lang="tr"
              disabled={busy}
              onClick={() => submit(a)}
            >
              {a}
            </button>
          ))}
        </div>
      ) : (
        <>
          {step === 1 && (
            <p dir="ltr" lang="tr">
              {contextual ? contextual.prompt : ex.tr.slice(0, -target.length)}
              ___
            </p>
          )}
          {step === 2 && (
            <p dir="ltr" lang="tr">
              <del>{x.wrong}</del>
            </p>
          )}
          {step === 4 && (
            <div dir="ltr" className="bookbuttons">
              {options
                .map((a, i) => ({ a, i }))
                .reverse()
                .map(({ a, i }) => (
                  <button
                    type="button"
                    disabled={busy || ids.includes(i)}
                    key={a + i}
                    onClick={() => {
                      J([...ids, i]);
                      void save({
                        exercise: {
                          ...current,
                          result: stage.type,
                          text: (
                            current.text +
                            (ex.tr.includes(" ") ? " " : "") +
                            a
                          ).trim(),
                        },
                      });
                    }}
                  >
                    {a}
                  </button>
                ))}
            </div>
          )}
          <label>
            {w("Turkish response", "الإجابة التركية", "Türkçe yanıt")}
            <textarea
              lang="tr"
              dir="ltr"
              maxLength={800}
              disabled={busy}
              value={current.text}
              onChange={(e) => {
                J([]);
                void save({
                  exercise: {
                    ...current,
                    text: e.target.value,
                    result: stage.type,
                  },
                });
              }}
            />
          </label>
          <button
            type="button"
            className="go"
            disabled={busy || !current.text.trim()}
            onClick={() => submit(current.text)}
          >
            {step === 5
              ? w("Show model", "اعرض النموذج", "Örneği göster")
              : ui("Check")}
          </button>
        </>
      )}
      {result && (
        <div role="status">
          <b>
            {result === "self"
              ? w(
                  "Self-assessment only",
                  "تقييم ذاتي فقط",
                  "Yalnızca öz değerlendirme",
                )
              : result === "ok"
                ? "✓ " + ui("Match")
                : ui(recallFeedback(current.text, [target]))}
          </b>
          <p dir="ltr" lang="tr">
            {contextual ? contextual.model : ex.tr}
          </p>
          {step === 3 && <>{propsAudio(ex.tr)}</>}
          <p dir="auto">{arabic ? x.ar : x.en}</p>
          <p dir="auto">
            {contextual
              ? arabic
                ? contextual.noteAr
                : contextual.note
              : arabic
                ? x.noteAr
                : x.note}
          </p>
          {result === "compare" && (
            <small>
              {w(
                "Other wording may work. Compare meaning and endings.",
                "قد تصح صياغة أخرى. قارن المعنى واللواحق.",
                "Başka ifadeler de olabilir. Anlamı ve ekleri karşılaştır.",
              )}
            </small>
          )}
          <button type="button" onClick={() => select((step + 1) % 6)}>
            {step === 5 ? w("Repeat", "كرّر", "Tekrarla") : ui("Next")}
          </button>
        </div>
      )}
    </section>
  );
}

function Reading({ slug, arabic }: { slug: string; arabic: boolean }) {
  const ui = useUi(),
    [choice, select] = useState<number | null>(null),
    passage = readings[slug];
  if (!passage) return null;
  const language = arabic ? "ar" : "en";
  return (
    <details className="reading">
      <summary>{ui("Read in context")}</summary>
      <p lang="tr" dir="ltr">
        {passage.text}
      </p>
      <p lang={language} dir="auto">
        {passage.question[arabic ? 1 : 0]}
      </p>
      {passage.choices.map((text, i) => (
        <button
          type="button"
          key={text}
          className="row"
          lang="tr"
          dir="ltr"
          aria-pressed={choice === i}
          onClick={() => select(i)}
        >
          {text}
        </button>
      ))}
      <div aria-live="polite">
        {choice !== null && (
          <>
            <strong>
              {ui(
                choice === passage.answer
                  ? "Supported by the text"
                  : "Check the context",
              )}
            </strong>
            <p lang={language} dir="auto">
              {passage.reason[arabic ? 1 : 0]}
            </p>
          </>
        )}
      </div>
    </details>
  );
}
export function GrammarBook(props: Input) {
  const { s, save, rows, topicKey, audio, card } = props;
  const ui = useUi();
  const w: Words = (e, a, t) =>
    s.language === "ar" ? a : s.language === "tr" ? t : e;
  const x = book.find((y) => y.slug === topicKey);
  const [query, Q] = useState(""),
    [level, L] = useState(x?.level ?? "0");
  const [compare, C] = useState(x?.related[0] ?? "");
  const [local, A] = useState<EventRow[]>([]);
  const all = [
    ...rows,
    ...local.filter((a) => !rows.some((b) => a.uuid === b.uuid)),
  ].sort((a, b) => a.time - b.time);
  const last = (key: string) =>
    [...all].reverse().find((e) => e.action === key)?.answer;
  const [note, N] = useState<string | undefined>(undefined);
  const arabic = s.explanation === "ar";
  const title = (z: Topic) => w(z.title, z.arabic, z.tr);
  const statuses = book.map((z) =>
    evidence(
      all.filter((e) => e.action.startsWith("study " + z.slug + " ")),
      z.slug,
    ),
  );
  const status = (z: Topic) => statuses[z.order - 1];
  const studied = book
    .filter((z) => status(z).last)
    .sort((a, b) => status(b).last!.time - status(a).last!.time);
  const missed = studied.filter((z) => !status(z).last?.correct);
  const learned = book.filter((z) =>
    status(z).attempts.some((a) => a.correct && a.independent),
  );
  const next = missed[0] ?? book.find((z) => !learned.includes(z)) ?? book[0];
  const resume =
    book.find((z) => z.slug === s.exercise.id) ?? studied[0] ?? next;
  const starred = (z: Topic) => last("bookmark " + z.slug) === "yes";
  const levelName = (l: string) =>
    l === "0" ? w("Foundations", "الأساسيات", "Temeller") : l;
  const link = (z: Topic) => (
    <Link
      key={z.id}
      className="booklink"
      to={path(z)}
      aria-current={z === x ? "page" : undefined}
    >
      <span>
        {z.order}. {title(z)}
      </span>
      <small>
        {starred(z) && <Bookmark size={16} fill="currentColor" aria-hidden />}
        {ui(status(z).status)}
      </small>
    </Link>
  );
  const groups: Record<string, string> = {
    Sounds: w("Sounds", "الأصوات", "Sesler"),
    Structure: w("Structure", "البنية", "Yapı"),
    Reference: w("Reference", "الإحالة", "Gönderim"),
    Harmony: w("Harmony", "الانسجام", "Uyum"),
    Nouns: w("Nouns", "الأسماء", "İsimler"),
    Case: w("Case", "الحالات", "Hâller"),
    Predicates: w("Predicates", "الإسناد", "Yüklemler"),
    Time: w("Time", "الزمن", "Zaman"),
    Mood: w("Mood", "الصيغ", "Kipler"),
    Description: w("Description", "الوصف", "Betimleme"),
    "Word building": w("Word building", "بناء الكلمة", "Sözcük yapısı"),
    Linking: w("Linking", "الربط", "Bağlama"),
    Narrative: w("Narrative", "السرد", "Anlatı"),
    Voice: w("Voice", "البناء", "Çatı"),
    Clauses: w("Clauses", "الجمل", "Cümleler"),
    Scope: w("Scope", "النطاق", "Kapsam"),
    Discourse: w("Discourse", "الخطاب", "Söylem"),
    Interpretation: w("Interpretation", "التفسير", "Yorum"),
    Style: w("Style", "الأسلوب", "Üslup"),
  };
  const record: Props["save"] = async (p, action, answer) => {
    const ok = await save(p, action, answer);
    if (ok && action)
      A((old) => [
        ...old,
        {
          uuid: crypto.randomUUID(),
          time: Date.now(),
          day: date(new Date(), s.zone),
          action,
          answer: answer ?? "",
          device: "local",
          version: 2,
          zone: s.zone,
        },
      ]);
    return ok;
  };
  useEffect(() => {
    if (x) document.title = x.tr + " · MeLearning";
  }, [x]);
  const compareTo = book.find((z) => z.id === compare) ?? next;
  const levelTopics = book.filter((z) => z.level === level);
  const results = query.trim() ? search(query) : [];
  return (
    <div className="grammarbook">
      <aside aria-label={w("Roadmap", "مسار التعلم", "Yol haritası")}>
        <label>
          {w("Search grammar", "ابحث في القواعد", "Dil bilgisi ara")}
          <input
            type="search"
            value={query}
            onChange={(e) => Q(e.target.value)}
            placeholder={w(
              "Locative · -de",
              "حالة المكان · -de",
              "Bulunma hâli · -de",
            )}
          />
        </label>
        {query.trim() ? (
          <div className="bookresults">
            <small role="status">
              {results.length} / {book.length}
            </small>
            {results.map(({ x: z, field, start }) => (
              <Link className="booklink" key={z.id} to={path(z)}>
                <b>{title(z)}</b>
                <small dir="auto">
                  {field.slice(0, start)}
                  <mark>
                    {field.slice(start, start + lookup(query).length)}
                  </mark>
                  {field.slice(start + lookup(query).length)}
                </small>
              </Link>
            ))}
          </div>
        ) : (
          <>
            <div className="bookbuttons">
              {levels.map((l) => (
                <button
                  type="button"
                  key={l}
                  aria-pressed={l === level}
                  onClick={() => L(l)}
                >
                  {levelName(l)}
                </button>
              ))}
            </div>
            <div className="bookresults">
              {[...new Set(levelTopics.map((z) => z.category))].map(
                (group, i) => (
                  <details
                    key={level + group}
                    open={
                      x && level === x.level
                        ? group === x.category
                        : i === 0 &&
                          window.matchMedia("(min-width:940px)").matches
                    }
                  >
                    <summary>
                      {groups[group]} ·{" "}
                      {levelTopics.filter((z) => z.category === group).length}
                    </summary>
                    {levelTopics.filter((z) => z.category === group).map(link)}
                  </details>
                ),
              )}
            </div>
          </>
        )}
      </aside>
      <article>
        {!x ? (
          <>
            <section className="bookhero">
              <small>
                {w(
                  "Independent recall",
                  "الاسترجاع المستقل",
                  "Bağımsız hatırlama",
                )}{" "}
                · {learned.length} / {book.length}
              </small>
              <progress
                aria-label={w(
                  "Independent recall",
                  "الاسترجاع المستقل",
                  "Bağımsız hatırlama",
                )}
                max={book.length}
                value={learned.length}
              />
              <h2>{title(resume)}</h2>
              <p>
                {w(
                  "Read the pattern, build an example and try it from memory. Return on another day to show retention.",
                  "اقرأ النمط وابنِ مثالاً وجرّبه من الذاكرة. عُد في يوم آخر لإثبات التذكر.",
                  "Kuralı oku, örnek kur ve hafızadan dene. Kalıcılığı görmek için başka bir gün dön.",
                )}
              </p>
              <Link className="go" to={path(resume)}>
                {w("Continue learning", "تابع التعلم", "Öğrenmeye devam et")}{" "}
                <ArrowUpRight size={16} aria-hidden />
              </Link>
              <p>
                {w("Recommended", "موصى به", "Önerilen")} ·{" "}
                <Link to={path(next)}>{title(next)}</Link>
              </p>
            </section>
            {[
              [w("Bookmarks", "المحفوظات", "Yer imleri"), book.filter(starred)],
              [w("Recent", "الأخيرة", "Son konular"), studied.slice(0, 5)],
              [w("Needs revision", "تحتاج مراجعة", "Tekrar gerekli"), missed],
            ].map(([name, list]) => (
              <details key={String(name)}>
                <summary>
                  {String(name)} · {list.length}
                </summary>
                {(list as Topic[]).map(link)}
              </details>
            ))}
            <GrammarLab w={w} audio={audio} />
          </>
        ) : (
          <>
            <Link to="/grammar">
              ‹ {w("Roadmap", "مسار التعلم", "Yol haritası")}
            </Link>
            <section className="bookhero">
              <small>
                {levelName(x.level)} · {x.order} / {book.length} ·{" "}
                {ui(status(x).status)}
              </small>
              <h2 lang="tr" dir="ltr">
                {x.tr}
              </h2>
              <div>
                {x.title} · <bdi lang="ar">{x.arabic}</bdi>
              </div>
              <button
                type="button"
                aria-pressed={starred(x)}
                onClick={() =>
                  record({}, "bookmark " + x.slug, starred(x) ? "no" : "yes")
                }
              >
                <Bookmark
                  aria-hidden
                  size={18}
                  fill={starred(x) ? "currentColor" : "none"}
                />{" "}
                {w("Bookmark", "حفظ الموضوع", "Yer imi")}
              </button>
            </section>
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
            <p dir={arabic ? "rtl" : "ltr"} lang={s.explanation}>
              {arabic ? x.ar : x.en}
            </p>
            <p lang="tr" dir="ltr" className="bookformula">
              {x.formula}
            </p>
            <h3>
              {w(
                "Formation & examples",
                "الصياغة والأمثلة",
                "Yapı ve örnekler",
              )}
            </h3>
            {x.examples.slice(0, 2).map((ex, i) => (
              <section className="bookexample" key={ex.tr}>
                <h3 dir="ltr" lang="tr">
                  {ex.tr}
                </h3>
                <Breakdown ex={ex} w={w} />
                {audio(ex.tr)}
                {card(ex, x.slug + "-" + i)}
              </section>
            ))}
            <Reading key={x.slug} slug={x.slug} arabic={arabic} />
            <FieldNotes x={x} w={w} arabic={arabic} audio={audio} />
            <h3>{w("Watch the contrast", "انتبه للفرق", "Farka dikkat")}</h3>
            <p dir="ltr" lang="tr">
              <del>{x.wrong}</del> → <b>{x.examples[x.target].tr}</b>
            </p>
            <p dir="auto">{arabic ? x.noteAr : x.note}</p>
            <details>
              <summary>
                {w("Compare patterns", "قارن التراكيب", "Yapıları karşılaştır")}
              </summary>
              <label>
                {w("Compare with", "قارن مع", "Karşılaştır")}
                <select value={compare} onChange={(e) => C(e.target.value)}>
                  {book
                    .filter((z) => z !== x)
                    .map((z) => (
                      <option key={z.id} value={z.id}>
                        {title(z)}
                      </option>
                    ))}
                </select>
              </label>
              <div className="twocol">
                {[x, compareTo].map((z) => (
                  <section key={z.id}>
                    <Link to={path(z)}>{title(z)}</Link>
                    <p dir="auto">{arabic ? z.ar : z.en}</p>
                    <bdi>{z.examples[0].parts}</bdi>
                    <p dir="auto">{arabic ? z.noteAr : z.note}</p>
                  </section>
                ))}
              </div>
            </details>
            <GrammarLab w={w} audio={audio} />
            <Workshop
              {...props}
              rows={all}
              save={record}
              topic={x}
              w={w}
              arabic={arabic}
            />
            <details>
              <summary>
                {w("Notes and mistakes", "ملاحظات وأخطاء", "Notlar ve hatalar")}
              </summary>
              <label>
                {ui("Personal note")}
                <textarea
                  dir="auto"
                  maxLength={800}
                  value={note ?? last("note " + x.slug) ?? ""}
                  onChange={(e) => N(e.target.value)}
                />
              </label>
              <button
                type="button"
                disabled={note === undefined}
                onClick={async () => {
                  if (await record({}, "note " + x.slug, note)) N(undefined);
                }}
              >
                {w("Save note", "حفظ الملاحظة", "Notu kaydet")}
              </button>
              {status(x)
                .attempts.filter((a) => !a.correct)
                .map((a) => (
                  <p key={a.time + "-" + a.answer}>
                    {a.day} · <bdi>{a.answer}</bdi>
                  </p>
                ))}
            </details>
            <details>
              <summary>{w("Recap", "الخلاصة", "Özet")}</summary>
              <p dir="auto">{arabic ? x.ar : x.en}</p>
              <p lang="tr" dir="ltr">
                {x.examples[x.target].parts}
              </p>
              <p dir="auto">{arabic ? x.noteAr : x.note}</p>
            </details>
            <details>
              <summary>
                {w(
                  "Sources · editorial draft",
                  "المصادر · مسودة",
                  "Kaynaklar · taslak",
                )}
              </summary>
              {x.sources.map((k) => {
                const r = refs[k as keyof typeof refs];
                return (
                  <a className="booklink" key={k} href={r.url}>
                    {r.title} <ArrowUpRight size={16} aria-hidden />
                  </a>
                );
              })}
            </details>
            <h3>{w("Related topics", "مواضيع ذات صلة", "İlgili konular")}</h3>
            {book.filter((z) => x.related.includes(z.id)).map(link)}
            <div className="bookbuttons">
              {x.order > 1 && (
                <Link to={path(book[x.order - 2])}>
                  ‹ {w("Previous", "السابق", "Önceki")} ·{" "}
                  {title(book[x.order - 2])}
                </Link>
              )}
              {x.order < book.length && (
                <Link to={path(book[x.order])}>
                  {ui("Next")} · {title(book[x.order])} ›
                </Link>
              )}
            </div>
          </>
        )}
      </article>
    </div>
  );
}
