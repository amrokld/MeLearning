import { HardDriveDownload } from "lucide-react";
import { useUi } from "./Locale";
import { useState } from "react";
import { db, type EventRow } from "./storage";
import type { State } from "./main";
import { productName } from "./identity";
import { validate } from "./backup";

type Preview = {
  state: State;
  events: EventRow[];
  existing: number;
  duplicates: number;
  conflicts: number;
  keys: string[];
};
export function Recovery({
  initial,
  state,
  guest,
}: {
  initial: State;
  state: State;
  guest: boolean;
}) {
  const ui = useUi();

  const [preview, P] = useState<Preview>(),
    [message, M] = useState("");
  async function download() {
    try {
      const events = await db.table("events").toArray();
      const file = new Blob(
        [
          JSON.stringify({
            version: 1,
            exportedAt: new Date().toISOString(),
            state,
            events,
          }),
        ],
        { type: "application/json" },
      );
      const a = document.createElement("a");
      a.href = URL.createObjectURL(file);
      a.download = productName + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      M("Backup failed. Check storage and try again.");
    }
  }
  async function inspect(file: File) {
    P(undefined);
    M("");
    try {
      const data = validate(initial, JSON.parse(await file.text()));
      const prior = await db.table("state").get(1);
      const keys: string[] = (await db
        .table("events")
        .orderBy("uuid")
        .keys()) as string[];
      const ids = new Set(keys);
      const existing: State["cards"] = prior?.cards ?? [];
      const cards = new Map(existing.map((c) => [c.id, c]));
      const common = data.state.cards.filter((c) => cards.has(c.id));
      const conflicts = common.filter(
        (c) => JSON.stringify(cards.get(c.id)) !== JSON.stringify(c),
      ).length;
      P({
        ...data,
        keys,
        existing: prior ? existing.length + 1 : keys.length,
        duplicates:
          common.length + data.events.filter((e) => ids.has(e.uuid)).length,
        conflicts,
      });
    } catch {
      M(
        "Unsupported or damaged backup. No data changed. Choose a version 1 JSON export.",
      );
    }
  }
  async function apply(p: Preview) {
    try {
      await db.transaction(
        "rw",
        db.table("state"),
        db.table("events"),
        async () => {
          const prior = await db.table("state").get(1);
          if (!p.existing) {
            if (prior || (await db.table("events").count())) throw Error();
            await db.table("state").add({ ...p.state, id: 1 });
            await db.table("events").bulkAdd(p.events);
          } else {
            // Add only missing cards. Never overwrite a newer revision or tombstone.
            if (!prior) throw Error();
            const ids = new Set(
              prior.cards.map((c: State["cards"][number]) => c.id),
            );
            const additions = p.state.cards.filter(
              (c) => !ids.has(c.id) && !c.deleted,
            );
            if (!additions.length) throw Error();
            await db
              .table("state")
              .put({ ...prior, cards: [...prior.cards, ...additions] });
          }
        },
      );
      window.location.assign("/today");
    } catch {
      P(undefined);
      M(
        "Could not restore. Check available space and whether the profile has changed. No records imported.",
      );
    }
  }
  return (
    <section>
      <h2>
        <HardDriveDownload aria-hidden size={20} />
        {ui("Backup & recovery")}
      </h2>
      <button type="button" onClick={download}>
        {ui("Export backup")}
      </button>
      {guest && (
        <label>
          {ui("Preview a JSON backup")}
          <input
            type="file"
            accept=".json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void inspect(f);
            }}
          />
        </label>
      )}
      {preview && (
        <div>
          <h3>{ui("Backup preview")}</h3>
          <p>
            {preview.state.cards.length} {ui("cards ·")} {preview.events.length}{" "}
            {ui("events ·")} {preview.duplicates} {ui("matching IDs ·")}{" "}
            {preview.conflicts}{" "}
            {ui("conflicting cards · 0 unsupported records")}
          </p>
          <p>
            {preview.existing
              ? ui(
                  "This profile has data. Only missing cards and their schedules are imported. Existing records, events and preferences stay unchanged. Use a fresh browser for full recovery.",
                )
              : ui(
                  "Restore all cards, history and preferences in this empty profile.",
                )}
          </p>
          <button type="button" onClick={() => apply(preview)}>
            {preview.existing
              ? ui("Import missing cards")
              : ui("Restore backup")}
          </button>
          <button type="button" onClick={() => P(undefined)}>
            {ui("Cancel")}
          </button>
        </div>
      )}
      {message && <p role="alert">{ui(message)}</p>}
    </section>
  );
}
