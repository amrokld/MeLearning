import { useUi } from "./Locale";
import { useState } from "react";
import { owner, cloud } from "./storage";
import type { State } from "./main";
export function Tutor({ s }: { s: State }) {
  const ui = useUi();

  const [text, T] = useState(""),
    [msg, M] = useState(""),
    [reply, R] = useState<{
      reply: string;
      correction: string;
      explanation: string;
      retry: string;
      alternatives: string[];
    }>();
  if (!owner || import.meta.env.VITE_TUTOR_ENABLED !== "true") return null;
  const level = s.placement.slice(0, 2);
  return (
    <details>
      <summary>{ui("Optional tutor")}</summary>
      <p>
        {ui("Only the sentence below, your starting band (")}
        {level}
        {ui(") explanation language and goal (")}
        {ui(s.goal)}
        {ui(
          ") are shared with the configured tutor provider. No audio or notebooks. Avoid personal details. AI suggestions can be wrong and do not change your progress.",
        )}
      </p>
      <label>
        {ui("Message in Turkish")}
        <textarea
          lang="tr"
          value={text}
          maxLength={500}
          onChange={(e) => T(e.target.value)}
        />
      </label>
      <button
        type="button"
        disabled={!text.trim() || msg === "Waiting…"}
        onClick={async () => {
          M("Waiting…");
          R(undefined);
          try {
            const token = (await cloud?.auth.getSession())?.data.session
              ?.access_token;
            if (!token) throw Error();
            const response = await fetch("/api/tutor", {
              method: "POST",
              cache: "no-store",
              headers: {
                authorization: "Bearer " + token,
                "content-type": "application/json",
              },
              body: JSON.stringify({
                text,
                goal: s.goal,
                level,
                language: s.explanation,
              }),
              signal: AbortSignal.timeout(12000),
            });
            if (!response.ok) throw Error();
            R(await response.json());
            M("");
          } catch {
            M("Tutor unavailable. Practise a conversation below instead.");
          }
        }}
      >
        {ui("Send this sentence")}
      </button>
      <p role="status">{ui(msg)}</p>
      {reply && (
        <>
          <h2 lang="tr">{reply.reply}</h2>
          <p>{reply.correction}</p>
          <p>{reply.explanation}</p>
          <p lang="tr">{reply.alternatives.join(" · ")}</p>
          <p>{reply.retry}</p>
        </>
      )}
    </details>
  );
}
