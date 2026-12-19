import { ArrowUpRight } from "lucide-react";
import { useUi } from "./Locale";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { State } from "./main";
import { grade } from "./logic";
type Props = {
  s: State;
  save: (p: Partial<State>, event: string, answer: string) => Promise<boolean>;
};
export function Win({ s, save, first }: Props & { first: string }) {
  const ui = useUi();

  const [picked, P] = useState(""),
    [show, S] = useState(false),
    [busy, B] = useState(false);
  const choices = [
    ...new Set([first, ...s.cards.filter((c) => !c.deleted).map((c) => c.tr)]),
  ];
  const text = choices.includes(picked)
    ? picked
    : choices.includes(s.wins[0])
      ? s.wins[0]
      : first;
  return (
    <aside className="life">
      <small>{ui("Out in Istanbul")}</small>
      <p lang="tr">{text}</p>
      <details>
        <summary>{ui("Choose another phrase")}</summary>
        <select
          lang="tr"
          aria-label={ui("Phrase used")}
          value={text}
          onChange={(e) => {
            P(e.target.value);
            S(false);
          }}
        >
          {choices.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </details>
      <button
        className="logWin"
        type="button"
        disabled={busy}
        onClick={async () => {
          B(true);
          S(await save({ wins: [text, ...s.wins] }, "win", text));
          B(false);
        }}
      >
        {ui("I said that today")}
      </button>
      {show && (
        <div className="success" role="status">
          {ui("✓ Logged.")}{" "}
          <Link to="/cards#heard">
            {ui("Save what you heard back")}
            <ArrowUpRight size={16} aria-hidden />
          </Link>
        </div>
      )}
    </aside>
  );
}
export function Street({
  s,
  save,
  audio,
}: Props & { audio: (s: string) => ReactNode }) {
  const ui = useUi();

  const saved = s.cards.filter(
    (c) => !c.deleted && !c.suspended && c.tags?.split(",").includes("heard"),
  );
  const [id, I] = useState(""),
    [reply, R] = useState(""),
    [seen, V] = useState(false),
    [busy, B] = useState(false);
  const c = saved.find((x) => x.id === id) ?? saved.at(-1);
  if (!c) return null;
  return (
    <section className="street" id="street">
      <small>{ui("Personal role-play · Unverified")}</small>
      <h2>{ui("What would you say back?")}</h2>
      {saved.length > 1 && (
        <select
          aria-label={ui("Personal scene")}
          value={c.id}
          onChange={(e) => {
            I(e.target.value);
            R("");
            V(false);
          }}
        >
          {saved.map((x, i) => (
            <option key={x.id} value={x.id}>
              {i + 1} · {x.context || x.tr}
            </option>
          ))}
        </select>
      )}
      <p>{c.context}</p>
      <div className="bubble" lang="tr">
        {c.tr}
      </div>
      {audio(c.tr)}
      <details>
        <summary>{ui("My guess")}</summary>
        {c.en}
      </details>
      {seen ? (
        <>
          <div className="bubble mine" lang="tr">
            {reply}
          </div>
          {audio(reply)}
          {c.example ? (
            <p role="status">
              {grade(reply, [c.example]) === "match"
                ? ui("Matches your saved response.")
                : ui("Compare your response with your saved version.")}{" "}
              <bdi lang="tr">{c.example}</bdi>
            </p>
          ) : (
            <p role="status">
              {ui(
                "Saved for self-review. Check whether your answer fits the situation.",
              )}
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              R("");
              V(false);
            }}
          >
            {ui("Try another reply")}
          </button>
        </>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!reply.trim() || busy) return;
            B(true);
            V(await save({}, "personal " + c.id, reply.trim()));
            B(false);
          }}
        >
          <label>
            {ui("Reply in Turkish")}
            <textarea
              lang="tr"
              maxLength={500}
              value={reply}
              onChange={(e) => R(e.target.value)}
            />
          </label>
          <button type="submit" className="go" disabled={busy || !reply.trim()}>
            {ui("Review reply")}
          </button>
        </form>
      )}
    </section>
  );
}
