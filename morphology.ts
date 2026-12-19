export const nouns = [
  ["ev", "ev", "house", "بيت"],
  ["okul", "okul", "school", "مدرسة"],
  ["iş", "iş", "work", "عمل"],
  ["park", "park", "park", "حديقة"],
  ["göl", "göl", "lake", "بحيرة"],
  ["yol", "yol", "road", "طريق"],
  ["araba", "araba", "car", "سيارة"],
  ["kitap", "kitab", "book", "كتاب"],
  ["çocuk", "çocuğ", "child", "طفل"],
  ["ağaç", "ağac", "tree", "شجرة"],
  ["renk", "reng", "colour", "لون"],
  ["ağız", "ağz", "mouth", "فم"],
  ["saat", "saat", "hour", "ساعة"],
  ["kapı", "kapı", "door", "باب"],
  ["gül", "gül", "rose", "وردة"],
  ["şehir", "şehr", "city", "مدينة"],
  ["masa", "masa", "table", "طاولة"],
  ["süt", "süt", "milk", "حليب"],
];
const vowel = /[aeıioöuü]$/u;
export function harmony(s: string) {
  const last = s.match(/[aeıioöuü]/gu)?.at(-1);
  if (!last) throw Error("No vowel");
  const v = s === "saat" ? "e" : last;
  return {
    last,
    A: "aıou".includes(v) ? "a" : "e",
    I: "ıiuü"[["aı", "ei", "ou", "öü"].findIndex((x) => x.includes(v))],
    D: /[fstkçşhp]$/.test(s) ? "t" : "d",
  };
}
export function decline(
  root: string,
  plural: boolean,
  ours: boolean,
  k: number,
) {
  const row = nouns.find((x) => x[0] === root);
  if (!row || !Number.isInteger(k) || k < 0 || k > 6)
    throw Error("Unsupported noun");
  let s = root;
  const parts = [root];
  const add = (suffix: string) => {
    if (!suffix) return;
    if (s === root && /^[aeıioöuü]/.test(suffix)) s = parts[0] = row[1];
    s += suffix;
    parts.push(suffix);
  };
  if (plural) add("l" + harmony(s).A + "r");
  if (ours) {
    const i = harmony(s).I;
    add((vowel.test(s) ? "" : i) + "m" + i + "z");
  }
  const { A, I, D } = harmony(s),
    y = vowel.test(s) ? "y" : "";
  add(
    [
      "",
      y + I,
      y + A,
      D + A,
      D + A + "n",
      (y ? "n" : "") + I + "n",
      y + "l" + A,
    ][k],
  );
  return { parts, value: s };
}
// Infinitive, ordinary stem, progressive stem including high vowel, aorist,
// future base, English base, third person, past, Arabic verbal noun.
export const verbs = `gelmek gel geli gelir gel come comes came المجيء
gitmek git gidi gider gid go goes went الذهاب
yazmak yaz yazı yazar yaz write writes wrote الكتابة
okumak oku oku okur oku read reads read القراءة
almak al alı alır al buy buys bought الشراء
vermek ver veri verir ver give gives gave الإعطاء
yapmak yap yapı yapar yap do does did الفعل
çalışmak çalış çalışı çalışır çalış work works worked العمل
koşmak koş koşu koşar koş run runs ran الركض
beklemek bekle bekli bekler bekle wait waits waited الانتظار
aramak ara arı arar ara call calls called الاتصال
başlamak başla başlı başlar başla start starts started البدء
bakmak bak bakı bakar bak look looks looked النظر
sormak sor soru sorar sor ask asks asked السؤال
içmek iç içi içer iç drink drinks drank الشرب
görmek gör görü görür gör see sees saw الرؤية
sevmek sev sevi sever sev love loves loved الحب
dönmek dön dönü döner dön return returns returned العودة
yemek ye yi yer yi eat eats ate الأكل
demek de di der di say says said القول
etmek et edi eder ed do does did الفعل
bilmek bil bili bilir bil know knows knew المعرفة
bulmak bul bulu bulur bul find finds found العثور
kalmak kal kalı kalır kal stay stays stayed البقاء
açmak aç açı açar aç open opens opened الفتح
kapatmak kapat kapatı kapatır kapat close closes closed الإغلاق
dinlemek dinle dinli dinler dinle listen listens listened الاستماع
konuşmak konuş konuşu konuşur konuş speak speaks spoke الكلام
yürümek yürü yürü yürür yürü walk walks walked المشي
düşünmek düşün düşünü düşünür düşün think thinks thought التفكير`
  .split("\n")
  .map((x) => x.split(" "));
export const persons = ["ben", "sen", "o", "biz", "siz", "onlar"];
export const tenses = ["-iyor", "-DI", "-mIş", "-AcAk", "-Ar"];
export function conjugate(
  id: number,
  t: number,
  p: number,
  neg: boolean,
  q: boolean,
) {
  const v = verbs[id];
  if (!v || !persons[p] || !tenses[t]) throw Error("Unsupported verb");
  const [, root, prog, aor, future] = v;
  const h = harmony(root),
    n = neg ? "m" + h.A : "",
    s = root + n;
  const { A, I, D } = harmony(s);
  const bits: string[] = [];
  if (t === 0)
    bits.push(
      neg ? root : prog.slice(0, -1),
      neg ? "m" + h.I : prog.slice(-1),
      "yor",
    );
  if (t === 1 || t === 2) bits.push(root, n, t === 1 ? D + I : "m" + I + "ş");
  if (t === 3) {
    const stem = neg ? s : future;
    // ye and de have a special future stem but retain front harmony.
    bits.push(
      neg ? root : future,
      n,
      (vowel.test(stem) ? "y" : "") +
        A +
        "c" +
        A +
        (!q && (p === 0 || p === 3) ? "ğ" : "k"),
    );
  }
  if (t === 4) {
    if (neg) bits.push(root, n + (!q && (p === 0 || p === 3) ? "" : "z"));
    else {
      const head = aor.startsWith(root) ? root : future;
      bits.push(head, aor.slice(head.length));
    }
  }
  const str = () => bits.join("");
  if (p === 5) bits.push("l" + harmony(str()).A + "r");
  if (q && t !== 1) bits.push(" m" + harmony(str()).I);
  if (p !== 5) {
    const i = harmony(str()).I,
      y = vowel.test(str()) ? "y" : "";
    bits.push(
      t === 1
        ? ["m", "n", "", "k", "n" + i + "z"][p]
        : t === 4 && neg && !q && p === 0
          ? "m"
          : [
              y + i + "m",
              "s" + i + "n",
              "",
              y + i + "z",
              "s" + i + "n" + i + "z",
            ][p],
    );
  }
  if (q && t === 1) bits.push(" m" + harmony(str()).I);
  const parts = bits.filter(Boolean);
  return { value: str() + (q ? "?" : ""), parts };
}
export function lookup(s: string) {
  return s
    .normalize("NFC")
    .toLocaleLowerCase("tr")
    .replaceAll("’", "'")
    .replace(/[\u064B-\u065F\u0640]/gu, "")
    .trim();
}

const progressive =
  "coming going writing reading buying giving doing working running waiting calling starting looking asking drinking seeing loving returning eating saying doing knowing finding staying opening closing listening speaking walking thinking".split(
    " ",
  );
const pastRows = `أتي آتي أتى أتي أتوا
ذهب أذهب ذهب ذهب ذهبوا
كتب أكتب كتب كتب كتبوا
قرأ أقرأ قرأ قرأ قرؤوا
شتري أشتري اشترى اشتري اشتروا
عطي أعطي أعطى أعطي أعطوا
فعل أفعل فعل فعل فعلوا
عمل أعمل عمل عمل عملوا
ركض أركض ركض ركض ركضوا
نتظر أنتظر انتظر انتظر انتظروا
تصل أتصل اتصل اتصل اتصلوا
بدأ أبدأ بدأ بدأ بدؤوا
نظر أنظر نظر نظر نظروا
سأل أسأل سأل سأل سألوا
شرب أشرب شرب شرب شربوا
رى أرى رأى رأي رأوا
حب أحب أحب أحبب أحبوا
عود أعود عاد عد عادوا
أكل آكل أكل أكل أكلوا
قول أقول قال قل قالوا
فعل أفعل فعل فعل فعلوا
عرف أعرف عرف عرف عرفوا
جد أجد وجد وجد وجدوا
بقى أبقى بقي بقي بقوا
فتح أفتح فتح فتح فتحوا
غلق أغلق أغلق أغلق أغلقوا
ستمع أستمع استمع استمع استمعوا
تحدث أتحدث تحدث تحدث تحدثوا
مشي أمشي مشى مشي مشوا
فكر أفكر فكر فكر فكروا`
  .split("\n")
  .map((x) => x.split(" "));
export function verbMeaning(
  id: number,
  t: number,
  p: number,
  neg: boolean,
  q: boolean,
) {
  const [, , , , , base, third, past] = verbs[id];
  const who = ["I", "you", "he", "we", "you", "they"][p];
  const helper =
    t === 0 && ![15, 16, 21].includes(id)
      ? ["am", "are", "is", "are", "are", "are"][p]
      : t === 3
        ? "will"
        : t === 1 || t === 2
          ? "did"
          : p === 2
            ? "does"
            : "do";
  const ongoing = ["am", "is", "are"].includes(helper);
  const main = ongoing ? progressive[id] : base;
  const phrase = q
    ? [helper, who, neg ? "not" : "", main]
    : neg || ongoing || t === 3
      ? [who, helper, neg ? "not" : "", main]
      : [who, t === 1 || t === 2 ? past : p === 2 ? third : base];
  const en =
    (t === 2 ? "Apparently, " : "") +
    phrase.filter(Boolean).join(" ") +
    (q ? "?" : ".");
  const [stem, first, past3, short, plural] = pastRows[id];
  const pl = p === 4 || p === 5;
  const prefix = ["", "ت", "ي", "ن", "ت", "ي"][p];
  const pluralStem = stem.replace(/[ىي]$/, "").replace(/أ$/, "ؤ");
  const present = p === 0 ? first : prefix + (pl ? pluralStem + "ون" : stem);
  const completed = [
    short + "تُ",
    short + "تَ",
    past3,
    short + "نا",
    short + "تم",
    plural,
  ][p];
  // ما with the perfect preserves the stem. لن takes a subjunctive.
  const future = neg
    ? "لن " + (pl ? prefix + pluralStem + "وا" : present)
    : "س" + present;
  const ar =
    (q ? "هل " : "") +
    (t === 2 ? "على ما يبدو، " : "") +
    (t === 3
      ? future
      : t === 1 || t === 2
        ? (neg ? "ما " : "") + completed
        : (neg ? "لا " : "") + present + (t === 4 ? " عادةً" : " الآن")) +
    (q ? "؟" : ".");
  return { en: en[0].toUpperCase() + en.slice(1), ar };
}
