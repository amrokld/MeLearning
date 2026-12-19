import { useUi } from "./Locale";
import { useCallback, useState, useEffect, useRef } from "react";
export default function Recorder() {
  const ui = useUi();

  const rec = useRef<MediaRecorder | null>(null),
    live = useRef(true),
    clip = useRef(""),
    [status, S] = useState(""),
    [active, A] = useState(false),
    [url, U] = useState("");
  const stop = useCallback(() => {
    const r = rec.current;
    if (!r) return;
    if (r.state !== "inactive") r.stop();
    r.stream.getTracks().forEach((t) => {
      t.stop();
    });
    rec.current = null;
  }, []);
  function clear() {
    if (clip.current) URL.revokeObjectURL(clip.current);
    clip.current = "";
    U("");
    S("");
  }
  useEffect(() => {
    live.current = true;
    const interrupt = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", interrupt);
    return () => {
      live.current = false;
      stop();
      document.removeEventListener("visibilitychange", interrupt);
      if (clip.current) URL.revokeObjectURL(clip.current);
    };
  }, [stop]);
  async function start() {
    clear();
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      S("Recording unavailable. Try saying the line or typing it.");
      return;
    }
    let stream: MediaStream | undefined;
    try {
      S("Waiting for microphone…");
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!live.current || document.hidden) {
        if (live.current) S("Recording interrupted. Return and try again.");
        stream.getTracks().forEach((t) => {
          t.stop();
        });
        return;
      }
      const r = new MediaRecorder(stream);
      rec.current = r;
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      r.onstop = () => {
        r.stream.getTracks().forEach((t) => {
          t.stop();
        });
        if (!live.current) return;
        A(false);
        if (!chunks.length) {
          S("No sound captured. Try again.");
          return;
        }
        clip.current = URL.createObjectURL(
          new Blob(chunks, { type: r.mimeType }),
        );
        U(clip.current);
        S("Listen back, then compare with the model. Self-assessment only.");
      };
      r.start();
      A(true);
      S("Recording · up to 30 seconds");
      window.setTimeout(() => {
        if (rec.current === r) stop();
      }, 30000);
    } catch {
      stream?.getTracks().forEach((t) => {
        t.stop();
      });
      S(
        "Microphone unavailable. Continue by typing or speaking without recording.",
      );
    }
  }
  return (
    <div>
      <p>
        {ui(
          "Record only your own voice. Your clip stays in this tab and disappears when you leave the exercise.",
        )}
      </p>
      {active ? (
        <button type="button" onClick={stop}>
          {ui("Stop recording")}
        </button>
      ) : (
        <button
          type="button"
          disabled={status.startsWith("Waiting")}
          onClick={start}
        >
          {ui("Record my voice")}
        </button>
      )}
      <p role="status">{ui(status)}</p>
      {url && (
        <>
          {/* biome-ignore lint/a11y/useMediaCaption: transient learner recording has no supplied transcript */}
          <audio controls src={url} aria-label={ui("My recording")} />
          <button type="button" onClick={clear}>
            {ui("Delete recording")}
          </button>
        </>
      )}
    </div>
  );
}
