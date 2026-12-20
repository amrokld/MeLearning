import { useUi } from "./Locale";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
type Vote = "know" | "learn";
export function Swipe({
  children,
  revealed,
  onVote,
  know,
  learn,
  disabled,
}: {
  children: ReactNode;
  revealed: boolean;
  onVote: (v: Vote) => Promise<void>;
  know: string;
  learn: string;
  disabled: boolean;
}) {
  const ui = useUi();

  const origin = useRef<{ id: number; x: number; y: number } | null>(null),
    lock = useRef(false),
    [offset, X] = useState(0),
    [leaving, L] = useState<Vote | null>(null),
    face = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const node = face.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    if (rect.top < 12 || rect.top > innerHeight - (revealed ? 220 : 145))
      node.scrollIntoView({ block: "start", behavior: "instant" });
  }, [revealed]);
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function cancel() {
    origin.current = null;
    X(0);
  }
  async function vote(v: Vote) {
    if (lock.current || disabled) return;
    lock.current = true;
    origin.current = null;
    L(v);
    try {
      if (!reduced() && face.current) {
        const sign = v === "know" ? -1 : 1;
        const animation = face.current.animate(
          [
            { transform: getComputedStyle(face.current).transform },
            {
              transform:
                "translateX(" + sign * 110 + "%) rotate(" + sign * 8 + "deg)",
            },
          ],
          { duration: 190, easing: "ease-in", fill: "forwards" },
        );
        try {
          await animation.finished;
        } catch {
          return;
        }
        if (!face.current?.isConnected) return;
        await onVote(v);
        animation.cancel();
      } else await onVote(v);
    } finally {
      lock.current = false;
      L(null);
      cancel();
    }
  }
  return (
    <div className="swipeZone">
      <section
        ref={face}
        className="paper moving"
        aria-label={ui("Flashcard")}
        aria-keyshortcuts="ArrowLeft ArrowRight"
        inert={!!leaving}
        data-drag={offset !== 0}
        data-vote={
          leaving ||
          (Math.abs(offset) > 22 ? (offset < 0 ? "know" : "learn") : "")
        }
        style={{
          transform:
            offset && !reduced()
              ? "translateX(" + offset + "px) rotate(" + offset / 28 + "deg)"
              : undefined,
        }}
        onKeyDown={(e) => {
          if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            void vote(e.key === "ArrowLeft" ? "know" : "learn");
          }
        }}
        onPointerDown={(e) => {
          if (
            disabled ||
            lock.current ||
            e.button !== 0 ||
            !e.isPrimary ||
            e.clientX < 24 ||
            e.clientX > innerWidth - 24 ||
            (e.target as Element).closest(
              "a,button,input,summary,select,textarea,audio",
            )
          )
            return;
          origin.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const o = origin.current;
          if (!o || o.id !== e.pointerId) return;
          const x = e.clientX - o.x,
            y = e.clientY - o.y;
          if (Math.abs(y) > 12 && Math.abs(y) > Math.abs(x)) return cancel();
          if (Math.abs(x) > 7 || offset) X(Math.max(-115, Math.min(115, x)));
        }}
        onPointerCancel={cancel}
        onLostPointerCapture={() => {
          if (origin.current) cancel();
        }}
        onPointerUp={(e) => {
          const o = origin.current;
          if (!o || o.id !== e.pointerId) return;
          const dx = e.clientX - o.x,
            dy = e.clientY - o.y;
          if (
            Math.abs(dx) >= Math.min(88, e.currentTarget.clientWidth * 0.24) &&
            Math.abs(dx) > Math.abs(dy) * 1.4
          )
            void vote(dx < 0 ? "know" : "learn");
          else cancel();
        }}
      >
        {children}
        {(leaving || Math.abs(offset) > 22) && (
          <b aria-hidden="true" className="stamp">
            {(leaving ?? (offset < 0 ? "know" : "learn")) === "know"
              ? know
              : learn}
          </b>
        )}
      </section>
      <div className="votes" dir="ltr">
        <button
          type="button"
          disabled={disabled || !!leaving}
          onClick={() => vote("know")}
        >
          <span aria-hidden="true">←</span>
          <bdi>{know}</bdi>
        </button>
        <button
          type="button"
          disabled={disabled || !!leaving}
          onClick={() => vote("learn")}
        >
          <bdi>{learn}</bdi>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
