import { useState } from "react";
import { Files, Trash2, Upload, BookOpen, ArrowRight } from "lucide-react";
import {
  unsupportedNumbers,
  example,
  parseFile,
  sample,
  type Chunk,
} from "./rag";
import type { Result } from "./shared";
export function Library({
  docs,
  change,
  sandbox,
  remember,
  trySample,
  busy,
}: {
  docs: Chunk[];
  change: (next: Chunk[], persist: boolean) => Promise<void>;
  sandbox: boolean;
  remember: boolean;
  trySample: () => void;
  busy: boolean;
}) {
  const [msg, set] = useState(""),
    [loading, load] = useState(false);
  const names = [...new Set(docs.map((d) => d.name))];
  const disabled = loading || busy;
  async function update(action: () => Promise<void>) {
    load(true);
    set("");
    try {
      await action();
    } catch (e) {
      set(String(e));
    } finally {
      load(false);
    }
  }
  return (
    <section className="card shelf">
      <div className="between">
        <h3>
          <Files />
          My documents
        </h3>
        <small>{docs.length} / 120 passages</small>
      </div>
      <p>
        Import requirements, bug history or logs. Matched passages appear beside
        your QA plan.
      </p>
      <div className="tags">
        <label className="upload">
          <Upload />
          {loading ? "Indexing…" : "Import files"}
          <input
            type="file"
            aria-label="Import files"
            multiple
            disabled={disabled}
            accept=".md,.txt,.log,.csv,.json,.pdf"
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              e.target.value = "";
              update(async () => {
                const next = docs.slice();
                for (const file of files) {
                  if (next.some((d) => d.name === file.name))
                    throw Error(
                      "Remove the existing copy of " + file.name + " first.",
                    );
                  next.push(...(await parseFile(file)));
                  if (next.length > 120)
                    throw Error(
                      "Library limit reached. Import fewer passages.",
                    );
                }
                await change(next, remember);
              });
            }}
          />
        </label>
        <button
          disabled={disabled || names.includes(sample) || docs.length > 117}
          onClick={() =>
            update(async () => {
              await change([...docs, ...example], remember);
              trySample();
            })
          }
        >
          <BookOpen />
          Try sample policy
        </button>
      </div>
      <small>MD, TXT, LOG, CSV, JSON, text PDF · 8 MB per file</small>
      {names.map((name) => (
        <div className="between file" key={name}>
          <details>
            <summary>
              {name} · {docs.filter((d) => d.name === name).length}
            </summary>
            {docs
              .filter((d) => d.name === name)
              .map((d) => (
                <p key={d.loc}>
                  <b>{d.loc}</b> {d.text}
                </p>
              ))}
          </details>
          <button
            aria-label={"Remove " + name}
            disabled={disabled}
            onClick={() =>
              update(() =>
                change(
                  docs.filter((d) => d.name !== name),
                  remember,
                ),
              )
            }
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <label className="switch">
        <input
          type="checkbox"
          checked={remember}
          disabled={sandbox || disabled || !docs.length}
          onChange={(e) => update(() => change(docs, e.target.checked))}
        />
        Remember in this browser
      </label>
      <small>
        {sandbox
          ? "Sample session. Open the main playground to use saved files."
          : remember
            ? "Saved in IndexedDB on this site’s origin. Avoid sensitive files."
            : "Session only. Refreshing clears unsaved files."}
      </small>
      {msg && <p role="alert">{msg}</p>}
    </section>
  );
}
export function Sources({ r }: { r: Result }) {
  if (!r.sources?.length)
    return (
      <p>No matching passages. Check the wording or add a relevant document.</p>
    );
  return (
    <>
      <div className="label">RAG inspector · {r.sources.length} matches</div>
      <p>
        Exact excerpts from imported files. Ranking scores measure relevance.
        Review AI suggestions separately.
      </p>
      {r.sources.map((s, i) => (
        <div key={i} className="quote">
          <b>
            [{i + 1}] {s.name} · {s.loc}
          </b>
          <p>{s.text}</p>
          <small>
            BM25 {s.bm25.toFixed(2)}{" "}
            {s.cosine != null && " · MiniLM " + s.cosine.toFixed(3)} · Rank
            score {s.score.toFixed(2)}
          </small>
        </div>
      ))}
    </>
  );
}
export function Compare({ r }: { r: Result }) {
  return (
    <div className="comparison">
      {[r.baseline!, r].map((x, i) => (
        <article key={i}>
          <div className="label">
            {i ? "With documents" : "Without documents"}
          </div>
          <h3>{x.book?.title || "Needs clarification"}</h3>
          <p>{x.book?.steps}</p>
          <p>{x.book?.check || x.draft.split("## Review")[0]}</p>
          {x.sources?.map((s, j) => (
            <div key={j} className="quote">
              <b>
                [{j + 1}] {s.name} · {s.loc}
              </b>
              <p>{s.text}</p>
            </div>
          ))}
        </article>
      ))}
    </div>
  );
}
export function Reference({ r, show }: { r: Result; show: () => void }) {
  if (!r.sources) return null;
  const s = r.sources[0];
  const missing = unsupportedNumbers(r);
  return s ? (
    <div className="quote">
      <b>
        Verify against [1] · {s.name} · {s.loc}
      </b>
      <p>{s.text}</p>
      {!!missing.length && (
        <p className="unverified">
          Check separately · These numbers in the plan are absent from the
          excerpts — {missing.join(", ")}.
        </p>
      )}
      <button onClick={show}>
        Inspect sources <ArrowRight />
      </button>
    </div>
  ) : (
    <p>No supporting passages found.</p>
  );
}
