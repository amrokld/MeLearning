import { ArrowUpRight } from "lucide-react";
import { useUi } from "./Locale";
import { useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Swipe } from "./Swipe";
import { schedule, history, queue, type Review } from "./reviews";
import { interval } from "./Icons";
import { label } from "./Setup";
import type { State } from "./main";
type Card = State["cards"][number];
type Vote = "know" | "learn";
function membership(card: Card, learning: boolean) {
  return card.learning === learning
    ? card
    : {
        ...card,
        learning,
        base: card.revision ?? "original",
        revision: crypto.randomUUID(),
      };
}
export function Deck({
  s,
  pending,
  children,
  audio,
  save,
}: {
  s: State;
  children: ReactNode;
  pending: ReturnType<typeof queue>;
  audio: (line: string) => ReactNode;
  save: (
    patch: Partial<State>,
    action?: string,
    answer?: string,
  ) => Promise<boolean>;
}) {
  const ui = useUi();

  const t = (x: string) => label(s.language, x);
  const [mode, M] = useState<"due" | "folder" | "new">("due"),
    [session, S] = useState<string[] | null>(null),
    [visible, V] = useState(false),
    [busy, B] = useState(false),
    [undoId, U] = useState(""),
    [msg, F] = useState(""),
    [again, A] = useState<string[]>([]);
  const guard = useRef(false);
  const [since] = useState(() => Date.now());
  const recent = s.cards.flatMap((c) =>
    history(c.reviews)
      .filter((r) => r.time >= since)
      .map((r) => ({ c, r })),
  );
  const upcoming =
    queue(s.cards, s.mute, Date.now() + 86400000).length - pending.length;
  const folder = s.cards.filter(
    (c) => c.learning && !c.deleted && !c.suspended,
  );
  const rest = session?.filter((id) => folder.some((c) => c.id === id)) ?? [];
  const revision = mode === "folder";
  const active =
    (s.revealed >= 0 && pending.find((x) => x.id === s.revealId)) || pending[0];
  const due = active?.index ?? -1;
  const card = revision ? folder.find((c) => c.id === rest[0]) : s.cards[due];
  const kind = revision ? "production" : (active?.kind ?? "production");
  const open = revision
    ? visible
    : !!card && s.revealed === due && (!s.revealId || active.id === s.revealId);
  const undo = undoId
    ? s.cards.findIndex((c) => history(c.reviews).some((r) => r.id === undoId))
    : -1;
  async function run(task: () => Promise<void>) {
    if (guard.current) return;
    guard.current = true;
    B(true);
    try {
      await task();
    } finally {
      guard.current = false;
      B(false);
    }
  }
  function switchMode(next: typeof mode) {
    M(next);
    S(null);
    A([]);
    V(false);
    F("");
  }
  function start(ids: string[]) {
    S(ids);
    A([]);
    V(false);
    F("");
  }
  function entry(g: Review["g"]): Review {
    return {
      time: Date.now(),
      kind,
      g,
      elapsed: open ? Math.max(0, Date.now() - s.started) : undefined,
    };
  }
  async function grade(g: Review["g"], vote?: Vote) {
    if (!card) return;
    if (revision) {
      if (vote === "learn") A([...again, card.id]);
      S(rest.slice(1));
      V(false);
      return;
    }
    await run(async () => {
      const id = crypto.randomUUID();
      const row: Review = {
        ...entry(g),
        id,
        ...(vote ? { priorLearning: !!card.learning } : {}),
      };
      const updated = vote === "learn" ? membership(card, true) : card;
      if (
        await save(
          {
            revealed: -1,
            revealId: "",
            cards: s.cards.map((c) =>
              c.id === card.id
                ? { ...updated, reviews: [...c.reviews, row] }
                : c,
            ),
          },
          "review " + due,
          String(g),
        )
      ) {
        U(id);
        F(
          vote === "learn"
            ? t("Saved in I learn")
            : vote === "know"
              ? t("Marked as known")
              : "",
        );
      }
    });
  }
  async function reverse() {
    await run(async () => {
      const c = s.cards[undo],
        r = c.reviews.find((x) => x.id === undoId)!;
      const original =
        r.priorLearning === undefined ? c : membership(c, r.priorLearning);
      const change: Review = {
        id: crypto.randomUUID(),
        time: Date.now(),
        kind: r.kind,
        g: 1,
        undo: undoId,
      };
      if (
        await save(
          {
            revealed: -1,
            revealId: "",
            cards: s.cards.map((x) =>
              x === c ? { ...original, reviews: [...c.reviews, change] } : x,
            ),
          },
          "undo " + undo,
        )
      ) {
        U("");
        F(t("Review undone"));
      }
    });
  }
  return (
    <>
      <div className="title">
        <h1>{t("Cards")}</h1>
        <button
          type="button"
          className="newNote"
          disabled={busy}
          onClick={() => switchMode(mode === "new" ? "due" : "new")}
        >
          {mode === "new" ? t("Cancel") : "+ " + t("New")}
        </button>
      </div>
      <div className="segment modes">
        <button
          type="button"
          disabled={busy}
          aria-pressed={mode === "due"}
          onClick={() => switchMode("due")}
        >
          {t("Due")} · {pending.length}
        </button>
        <button
          type="button"
          disabled={busy}
          aria-pressed={revision}
          onClick={() => switchMode("folder")}
        >
          <svg
            aria-hidden="true"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M3 6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          </svg>
          {t("I learn")} · {folder.length}
        </button>
      </div>
      {mode === "due" && recent.length > 0 && (
        <details>
          <summary>
            {ui("Review summary ·")} {recent.length} {ui("ratings")}
          </summary>
          <p>
            {new Set(recent.filter((x) => x.r.g <= 2).map((x) => x.c.id)).size}{" "}
            {ui("difficult cards ·")}{" "}
            {
              new Set(
                recent
                  .filter((x) => history(x.c.reviews)[0]?.time >= since)
                  .map((x) => x.c.id),
              ).size
            }{" "}
            {ui("newly reviewed")}
          </p>
          <p>
            {pending.length} {ui("due prompts ·")} {Math.max(0, upcoming)}{" "}
            {ui("more over the next 24 hours.")}
          </p>
        </details>
      )}
      {msg && (
        <p className="statusLine" role="status">
          {msg}
        </p>
      )}
      {mode === "new" ? (
        <form
          className="customNote"
          onSubmit={async (e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget),
              value = (name: string) => String(data.get(name) ?? "").trim();
            if (!value("front") || !value("back")) return;
            const c: Card = {
              id: crypto.randomUUID(),
              tr: value("back"),
              en: value("front"),
              deck: value("deck") || t("My cards"),
              example: value("example"),
              learning: data.has("learning"),
              reviews: [],
            };
            await run(async () => {
              if (await save({ cards: [...s.cards, c] }, "create custom")) {
                switchMode(c.learning ? "folder" : "due");
                F(t("Card created"));
              }
            });
          }}
        >
          <h2>{t("Custom flashcard")}</h2>
          <label>
            {t("Front · prompt")}
            <input
              required
              name="front"
              pattern=".*\S.*"
              maxLength={500}
              dir="auto"
            />
          </label>
          <label>
            {t("Back · Turkish")}
            <input
              required
              name="back"
              pattern=".*\S.*"
              maxLength={500}
              lang="tr"
            />
          </label>
          <label>
            {t("Deck")}
            <input name="deck" maxLength={80} placeholder={t("My cards")} />
          </label>
          <label>
            {t("Example (optional)")}
            <input name="example" maxLength={500} />
          </label>
          <label className="include">
            <input name="learning" type="checkbox" />
            {t("Also save in I learn")}
          </label>
          <button type="submit" className="go" disabled={busy}>
            {t("Create card")}
          </button>
        </form>
      ) : revision && !session ? (
        <div className="folderList">
          <h2>{t("I learn")}</h2>
          <p>{t("Revision only. Your review dates stay the same.")}</p>
          {folder.length === 0 ? (
            <p>{t("Swipe a card right to save it here.")}</p>
          ) : (
            <>
              <button
                type="button"
                className="go"
                onClick={() => start(folder.map((c) => c.id))}
              >
                {t("Start revision")}
              </button>
              {folder.map((c) => (
                <article key={c.id}>
                  <button
                    type="button"
                    className="single"
                    onClick={() => start([c.id])}
                  >
                    <bdi>{c.en}</bdi>
                    <small>{c.deck || t("My cards")}</small>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        if (
                          await save(
                            {
                              cards: s.cards.map((x) =>
                                x === c ? membership(x, false) : x,
                              ),
                            },
                            "leave folder",
                          )
                        ) {
                          U("");
                          F(t("Removed from folder. Original card kept."));
                        }
                      })
                    }
                  >
                    {t("Remove")}
                  </button>
                </article>
              ))}
            </>
          )}
        </div>
      ) : revision && !card ? (
        <section>
          <h2>{t("Revision complete")}</h2>
          {again.length > 0 && (
            <button type="button" className="go" onClick={() => start(again)}>
              {t("Retry difficult cards")} · {again.length}
            </button>
          )}
          <button type="button" onClick={() => start(folder.map((c) => c.id))}>
            {t("Review all again")}
          </button>
          <button type="button" onClick={() => switchMode("folder")}>
            {t("Back to folder")}
          </button>
        </section>
      ) : card ? (
        <div className="reviewStack">
          <Swipe
            revealed={open}
            key={(revision ? "folder" + rest.length : active.id) + card.id}
            disabled={busy}
            know={t("I know")}
            learn={t("I learn")}
            onVote={(v) => grade(v === "know" ? 3 : 1, v)}
          >
            <small>
              {card.deck || ui("Everyday Turkish")} ·{" "}
              {revision
                ? rest.length + " " + t("left")
                : pending.length + " " + t("due")}
            </small>
            {kind === "listening" ? (
              <>
                <h2>{t("Listen and recall")}</h2>
                {audio(card.tr)}
              </>
            ) : kind === "recognition" ? (
              <>
                <p>{t("What does this mean?")}</p>
                <h2 lang="tr">{card.tr}</h2>
              </>
            ) : kind === "cloze" ? (
              <>
                <p>{t("Fill the gap")}</p>
                <h2 lang="tr">{card.tr.replaceAll(card.cloze!, "______")}</h2>
              </>
            ) : (
              <>
                <p>{t("Say it in Turkish")}</p>
                <h2 dir="auto">
                  {s.explanation === "ar" && card.ar ? card.ar : card.en}
                </h2>
              </>
            )}
            {open ? (
              <>
                <h2 className="unfold" lang="tr" aria-live="polite">
                  {card.tr}
                </h2>
                {kind !== "listening" && audio(card.tr)}
                {kind !== "production" && <p>{card.en}</p>}
                {card.pronunciation && <p>{card.pronunciation}</p>}
                {card.ar && (
                  <p dir="rtl" lang="ar">
                    {card.ar}
                  </p>
                )}
                {card.example && <p>{card.example}</p>}
                {card.id.startsWith("lesson:") && (
                  <Link to={"/unit/" + card.id.slice(7).split(".")[0]}>
                    {ui("Return to lesson")}
                    <ArrowUpRight size={16} aria-hidden />
                  </Link>
                )}
                {card.context && <p>{card.context}</p>}
                {!revision && (
                  <>
                    <small>
                      {active.at
                        ? ui("FSRS · due") +
                          " " +
                          schedule(card, kind).due.toLocaleString(s.language)
                        : ui("New · first review")}
                    </small>
                    <div className="grades">
                      {([1, 2, 3, 4] as const).map((g) => (
                        <button
                          type="button"
                          key={g}
                          disabled={busy}
                          onClick={() => grade(g)}
                        >
                          {ui(["Again", "Hard", "Good", "Easy"][g - 1])} ·{" "}
                          {interval(
                            schedule(
                              { reviews: [...card.reviews, entry(g)] },
                              kind,
                            ).due,
                          )}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <button
                type="button"
                className="go"
                disabled={busy}
                onClick={() =>
                  revision
                    ? V(true)
                    : save(
                        {
                          revealed: due,
                          revealId: active.id,
                          started: Date.now(),
                        },
                        "reveal",
                      )
                }
              >
                {t("Reveal")}
              </button>
            )}
          </Swipe>
          <p className="swipeHint">
            {revision
              ? t("Swipe left to finish or right to retry.")
              : t("Swipe left for Good or right for Again and save.")}
          </p>
        </div>
      ) : (
        <section>
          <p>{ui("All caught up.")}</p>
          <Link to="/learn">
            {ui("Explore unit decks")}
            <ArrowUpRight size={16} aria-hidden />
          </Link>
        </section>
      )}
      {mode === "due" && undo >= 0 && (
        <button
          type="button"
          className="undoGrade"
          disabled={busy}
          onClick={reverse}
        >
          {t("Undo")}
        </button>
      )}
      <div hidden={mode !== "due"}>{children}</div>
    </>
  );
}
