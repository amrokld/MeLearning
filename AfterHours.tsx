import { useUi } from "./Locale";
import { useState, type ReactNode } from "react";
import type { State } from "./main";
const episodes = [
  [
    "The last ferry",
    "Ece · Kadıköy",
    "Son vapuru kaçırdım. Telefonumun şarjı bitiyor. Yakında açık bir dükkân var mı?",
    "Şu büfeye soralım.",
    "Büfede şarj aleti varmış. Telefonu şarja taktım.",
    "Benim yedek pilimi kullan.",
    "Harika, artık annemi arayabilirim.",
  ],
  [
    "Across the water",
    "Mert · Karaköy",
    "Ece bana sesli mesaj gönderdi. Sahil yolu kapalıymış. Sizi nereden alayım?",
    "Meydanın girişinde bekliyoruz.",
    "Meydana araç girmiyor ama arabayı park edip yanınıza gelirim.",
    "Metroya yürüyelim, sen eve dön.",
    "Tamam, son tren on dakika sonra. Acele edin!",
  ],
  [
    "A missing notebook",
    "Ece · Şişhane",
    "Çantamı açınca defterimin yanımda olmadığını fark ettim. İçinde yarınki sunumun notları vardı.",
    "Büfeyi arayalım. Belki orada kalmıştır.",
    "Büfeci defteri bulmuş, sabah alabilirim.",
    "Sunumu birlikte yeniden hazırlayalım.",
    "İyi ki varsın. İlk iki sayfanın fotoğrafı bende.",
  ],
  [
    "Before opening",
    "Mert · Galata",
    "Sunum hazır ama müşteri görüşmeyi yarım saat öne almak istiyor. Ece hâlâ yolda. Nasıl cevap verelim?",
    "İlk bölümü ben anlatırım, Ece sonra katılır.",
    "Müşteri kabul etti. Açılışı sen yapıyorsun, ben de not alacağım.",
    "Hazırlığımızı aksatmamak için eski saati koruyalım.",
    "Gerekçemizi açıklayınca anlayış gösterdiler. Ece de yetişti.",
  ],
];
export function AfterHours({
  s,
  audio,
  save,
}: {
  s: State;
  audio: (x: string) => ReactNode;
  save: (p: Partial<State>, action: string, answer: string) => Promise<boolean>;
}) {
  const ui = useUi();

  const [i, I] = useState(Math.floor(Date.now() / 604800000) % 4),
    x = episodes[i],
    a = s.story[i];
  return (
    <section>
      <small>{ui("Weekly story")}</small>
      <h2>{ui("Istanbul after hours")}</h2>
      {episodes.map((ep, n) => (
        <button
          type="button"
          key={ep[0]}
          aria-pressed={i === n}
          onClick={() => I(n)}
        >
          0{n + 1}
        </button>
      ))}
      <svg
        viewBox="0 0 320 86"
        width="100%"
        role="img"
        aria-label={ui("A ferry under the moon on the Bosphorus")}
      >
        <rect width="320" height="86" fill="#112D2B" rx="12" />
        <circle cx={50 + i * 62} cy="23" r="13" fill="#ffe3a1" />
        <path d="M0 60L60 42L105 56L230 32L320 55V86H0" fill="#00685c" />
        <path d="M190 45L196 12L202 45M182 45H210V60H182Z" fill="#193331" />
        <g transform={"translate(" + (20 + i * 55) + ",0)"}>
          <path d="M0 62H95L77 74H10Z" fill="#f36c46" />
          <path d="M12 60H75V50H12ZM34 48H62V42H34Z" fill="#faf7f0" />
        </g>
        <path stroke="#d9f2e9" strokeDasharray="13 9" d="M0 80H320" />
      </svg>
      <h2>{ui(x[0])}</h2>
      <small>{x[1]}</small>
      {audio(x[2])}
      <p lang="tr">{x[2]}</p>
      {a === -1 ? (
        [3, 5].map((j) => (
          <button
            type="button"
            key={j}
            className="row"
            lang="tr"
            onClick={() =>
              save(
                { story: s.story.map((v, k) => (k === i ? j : v)) },
                "episode " + i,
                x[j],
              )
            }
          >
            {x[j]}
          </button>
        ))
      ) : (
        <>
          <p lang="tr">{x[a]}</p>
          <h2 lang="tr">{x[a + 1]}</h2>
          {audio(x[a + 1])}
          <button
            type="button"
            onClick={() =>
              save(
                { story: s.story.map((v, k) => (k === i ? -1 : v)) },
                "replay " + i,
                "",
              )
            }
          >
            {ui("Try another ending")}
          </button>
        </>
      )}
    </section>
  );
}
