import { useState } from "react";
import { columns, exportNotes, parseCSV, mapNotes, type Note } from "./csv";
import { productName } from "./identity";
import { clean } from "./logic";
import type { State } from "./main";
type Card = State["cards"][number];
const labels = {
  tr: "Turkish",
  en: "English",
  ar: "Arabic",
  deck: "Deck",
  tags: "Tags",
  example: "Personal example",
  cloze: "Hidden text",
  context: "Situation",
  pronunciation: "Pronunciation",
  note: "Private note",
};
const create = (v: Note): Card => ({
  ...v,
  id: crypto.randomUUID(),
  reviews: [],
});
export function Notes({
  cards,
  save,
}: {
  cards: Card[];
  save: (p: Partial<State>, action: string) => Promise<boolean>;
}) {
  const [query, Q] = useState(""),
    [selected, S] = useState<string[]>([]),
    [rows, R] = useState<string[][]>([]),
    [map, M] = useState<Partial<Record<(typeof columns)[number], number>>>({}),
    [msg, F] = useState(""),
    [copies, C] = useState(false),
    [deck, D] = useState("");
  const filtered = cards.filter((c) =>
    clean(columns.map((k) => c[k]).join(" ")).includes(clean(query)),
  );
  const commit = async (next: Card[], action: string) => {
    if (await save({ cards: next, revealed: -1 }, action)) {
      S([]);
      F("Changes saved.");
      return true;
    }
    return false;
  };
  const bulk = (ids: string[], patch: Partial<Note>) =>
    commit(
      cards.map((c) =>
        ids.includes(c.id)
          ? {
              ...c,
              ...patch,
              base: c.revision ?? "original",
              revision: crypto.randomUUID(),
            }
          : c,
      ),
      "edit cards",
    );
  let preview: Note[] = [],
    warning = "";
  if (rows.length)
    try {
      preview = mapNotes(rows, map);
    } catch (e) {
      warning = String(e);
    }
  const current = new Set(
    cards.filter((c) => !c.deleted).map((c) => clean(c.tr)),
  );
  const incoming = preview.filter((c) => {
    if (!copies && current.has(clean(c.tr))) return false;
    current.add(clean(c.tr));
    return true;
  });
  return (
    <>
      <details>
        <summary>Manage cards · {cards.length}</summary>
        <label>
          Search cards and decks
          <input value={query} onChange={(e) => Q(e.target.value)} />
        </label>
        <button type="button" onClick={() => S(filtered.map((c) => c.id))}>
          Select results
        </button>
        <button type="button" onClick={() => S([])}>
          Clear selection
        </button>
        {selected.length > 0 && (
          <section>
            <p>{selected.length} selected</p>
            <label>
              Destination deck
              <input value={deck} onChange={(e) => D(e.target.value)} />
            </label>
            <button type="button" onClick={() => bulk(selected, { deck })}>
              Move
            </button>
            <button
              type="button"
              onClick={() => bulk(selected, { suspended: true })}
            >
              Suspend
            </button>
            <button
              type="button"
              onClick={() =>
                bulk(selected, { deleted: false, suspended: false })
              }
            >
              Restore
            </button>
            <button
              type="button"
              onClick={() => bulk(selected, { deleted: true })}
            >
              Move to trash
            </button>
          </section>
        )}
        {filtered.map((c) => (
          <article key={c.id}>
            <button
              type="button"
              aria-pressed={selected.includes(c.id)}
              onClick={() =>
                S(
                  selected.includes(c.id)
                    ? selected.filter((id) => id !== c.id)
                    : [...selected, c.id],
                )
              }
            >
              {selected.includes(c.id) ? "Selected" : "Select"} ·{" "}
              {c.deck || "Inbox"}
            </button>
            <details>
              <summary>
                {c.favourite ? "★ " : ""}
                {c.tr}{" "}
                {c.deleted ? "· Trash" : c.suspended ? "· Suspended" : ""}
              </summary>
              {c.deleted ? (
                <button
                  type="button"
                  onClick={() => bulk([c.id], { deleted: false })}
                >
                  Undo deletion
                </button>
              ) : (
                <>
                  <form
                    key={c.revision}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const v = Object.fromEntries(
                        new FormData(e.currentTarget),
                      ) as Partial<Note>;
                      if (!v.tr?.trim()) return;
                      if (v.cloze && !v.tr.includes(v.cloze)) {
                        F("Hidden text must occur in the Turkish phrase.");
                        return;
                      }
                      if (
                        v.en !== c.en &&
                        confirm(
                          "Changed meaning? Start a new schedule and archive the old card?",
                        )
                      ) {
                        await commit(
                          [
                            ...cards.map((x) =>
                              x.id === c.id
                                ? {
                                    ...c,
                                    deleted: true,
                                    base: c.revision ?? "original",
                                    revision: crypto.randomUUID(),
                                  }
                                : x,
                            ),
                            create({
                              ...c,
                              ...v,
                              deleted: false,
                              revision: undefined,
                              base: undefined,
                            }),
                          ],
                          "replace card",
                        );
                      } else await bulk([c.id], v);
                    }}
                  >
                    {columns.map((k) => (
                      <label key={k}>
                        {labels[k]}
                        <input
                          dir={k === "ar" ? "rtl" : "auto"}
                          name={k}
                          required={k === "tr"}
                          maxLength={1000}
                          defaultValue={c[k] ?? ""}
                        />
                      </label>
                    ))}
                    <label>
                      Review formats
                      <select
                        name="variants"
                        defaultValue={c.variants ?? "one"}
                      >
                        <option value="one">Recall Turkish</option>
                        <option value="all">
                          Recall, recognise, listen and fill gaps
                        </option>
                      </select>
                    </label>
                    <small>
                      Each format has its own schedule. Enter hidden text above
                      for a gap. Listening pauses when sound is off.
                    </small>
                    <button type="submit" className="go">
                      Save changes
                    </button>
                  </form>
                  <button
                    type="button"
                    onClick={() => bulk([c.id], { favourite: !c.favourite })}
                  >
                    {c.favourite ? "Unfavourite" : "Favourite"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      commit(
                        [
                          ...cards,
                          create({
                            ...c,
                            revision: undefined,
                            base: undefined,
                          }),
                        ],
                        "duplicate",
                      )
                    }
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => bulk([c.id], { suspended: !c.suspended })}
                  >
                    {c.suspended ? "Resume" : "Suspend"}
                  </button>
                  <button
                    type="button"
                    onClick={() => bulk([c.id], { deleted: true })}
                  >
                    Delete
                  </button>
                </>
              )}
            </details>
          </article>
        ))}
      </details>
      <details>
        <summary>Import & export CSV</summary>
        <p>
          Exports include personal notes. Store the file privately. Use JSON for
          review history.
        </p>
        <button
          type="button"
          onClick={() => {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(
              new Blob([exportNotes(cards)], {
                type: "text/csv;charset=utf-8",
              }),
            );
            a.download = productName + ".csv";
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 10000);
          }}
        >
          Export CSV
        </button>
        <label>
          UTF-8 CSV
          <input
            type="file"
            accept=".csv"
            onChange={async (e) => {
              R([]);
              F("");
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                if (file.size > 2097152) throw Error("Maximum 2 MB");
                const rows = parseCSV(
                  new TextDecoder("utf-8", { fatal: true }).decode(
                    await file.arrayBuffer(),
                  ),
                );
                R(rows);
                M(
                  Object.fromEntries(
                    columns.map((k) => [k, rows[0].indexOf(k)]),
                  ),
                );
              } catch (err) {
                F(String(err));
              }
            }}
          />
        </label>
        {rows.length > 0 && (
          <>
            {columns.map((k) => (
              <label key={k}>
                {labels[k]}
                <select
                  value={map[k] ?? -1}
                  onChange={(e) => M({ ...map, [k]: Number(e.target.value) })}
                >
                  <option value="-1">Skip</option>
                  {rows[0].map((x, i) => (
                    <option key={x} value={i}>
                      {x}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <button type="button" onClick={() => C(!copies)}>
              {copies ? "Keep duplicates" : "Skip duplicates"}
            </button>
            <p>
              {warning ||
                incoming.length +
                  " new cards · " +
                  (preview.length - incoming.length) +
                  " skipped"}
            </p>
            {incoming.slice(0, 5).map((c, i) => (
              <p
                key={
                  JSON.stringify(c) +
                  incoming.slice(0, i).filter((v) => v.tr === c.tr).length
                }
              >
                {c.tr} · {c.en} <bdi lang="ar">{c.ar}</bdi>
              </p>
            ))}
            <button
              type="button"
              disabled={!incoming.length}
              onClick={async () => {
                if (
                  await commit(
                    [...cards, ...incoming.map(create)],
                    "import CSV",
                  )
                )
                  R([]);
              }}
            >
              Import cards
            </button>
          </>
        )}
      </details>
      <p role="status">{msg}</p>
    </>
  );
}
