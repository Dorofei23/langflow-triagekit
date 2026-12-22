import { useState } from "react";
import {
  Network,
  ArrowUpRight,
  ChevronDown,
  Search,
  LoaderCircle,
  GitPullRequest,
  TriangleAlert,
  Layers,
} from "lucide-react";
import { api, pages, type Status } from "./shared";
import type { Chunk } from "./rag";

const providers = ["GitHub", "Linear", "Sentry"] as const;
type Provider = (typeof providers)[number];
export type Evidence = {
  provider: Provider;
  key: string;
  kind: string;
  title: string;
  detail: string;
  url: string;
};
type Group = {
  provider: Provider;
  status: "ok" | "empty" | "timeout" | "unavailable" | "unconfigured";
  items: Evidence[];
};
export const demo =
  pages && new URLSearchParams(location.search).get("demo") === "mcp";
const sampleScopes = {
  GitHub: "orbit/mobile",
  Linear: "Mobile",
  Sentry: "orbit/android",
};
const sample: Evidence[] = [
  [
    "GitHub",
    "PR",
    "#284",
    "Save twice · Move the pending guard after validation",
    "MOB-42 · SaveForm.tsx · Merged in 4.8.0. The Save button stays enabled during validation.",
  ],
  [
    "GitHub",
    "Issue",
    "#301",
    "Save twice creates duplicate records on slow networks",
    "Open · Two POST requests within 180 ms. First reported in build 4.8.0.",
  ],
  [
    "Linear",
    "Ticket",
    "MOB-42",
    "Save twice · Prevent duplicate submissions",
    "In progress · AC-17 expects one record and one confirmation. Check the pending guard in #284.",
  ],
  [
    "Sentry",
    "Error",
    "ANDROID-17",
    "Save twice · DuplicateRecordError",
    "4.8.0 · 36 events · SaveForm.submit · Two requests share a draft identifier.",
  ],
  [
    "GitHub",
    "PR",
    "#242",
    "Keyboard covers Save in portrait",
    "MOB-31 · Move the form above the keyboard on short screens.",
  ],
  [
    "Linear",
    "Ticket",
    "MOB-31",
    "Keyboard covers Save button",
    "On smaller screens the keyboard hides the Save action.",
  ],
  [
    "Sentry",
    "Error",
    "ANDROID-8",
    "Keyboard resize · LayoutError",
    "4.7.1 · FormLayout.onResize · 12 events after opening keyboard.",
  ],
  [
    "GitHub",
    "Issue",
    "#195",
    "Offline edits lost after reconnect",
    "Queue replay discards pending offline edits.",
  ],
  [
    "Linear",
    "Ticket",
    "MOB-19",
    "Offline edits disappear on retry",
    "Reproduce by reconnecting during draft sync.",
  ],
  [
    "Sentry",
    "Error",
    "ANDROID-5",
    "Offline edits · QueueConflict",
    "4.6.3 · SyncQueue.retry · 8 events during reconnect.",
  ],
].map(([provider, kind, key, title, detail]) => ({
  provider: provider as Provider,
  kind,
  key,
  title,
  detail,
  url: "",
}));
function fixtures(query: string, selected: Provider[]): Group[] {
  const words = query.toLowerCase().split(/\s+/);
  return selected.map((provider) => {
    const items = sample.filter(
      (x) =>
        x.provider === provider &&
        words.every((w) =>
          (x.key + " " + x.title + " " + x.detail).toLowerCase().includes(w),
        ),
    );
    return { provider, status: items.length ? "ok" : "empty", items };
  });
}
export const initialRecords = demo
  ? sample.filter((x) => ["#284", "MOB-42", "ANDROID-17"].includes(x.key))
  : [];
export function asPassage(x: Evidence): Chunk {
  return {
    name: (pages ? "Sample " : "") + x.provider + " " + x.kind,
    loc: x.key,
    text: [x.title, x.detail].filter(Boolean).join(" · ").slice(0, 420),
  };
}
export function hypothesis(rows: Evidence[]) {
  const change = rows.find((x) => x.kind === "PR");
  const error = rows.find((x) => x.provider === "Sentry");
  if (!change || !error) return "";
  const releases = (x: Evidence) =>
    (x.title + " " + x.detail).match(/\b\d+\.\d+\.\d+\b/g) || [];
  const matching = releases(change).find((v) =>
    new Set<string>(releases(error)).has(v),
  );
  const shared = rows.find(
    (x) =>
      x.provider === "Linear" &&
      (change.detail.includes(x.key) || x.detail.includes(change.key)),
  );
  return (
    (matching ? "Both records mention " + matching + ". " : "") +
    "Check whether " +
    change.key +
    " changed the behavior reported in " +
    error.key +
    (shared ? " for " + shared.key : "") +
    ". Repeat the same steps on builds before and after the change, then compare error frequency. A shared search term does not establish causality."
  );
}
export function evidenceText(rows: Evidence[]) {
  if (!rows.length) return "";
  return (
    "\n\n## " +
    (pages ? "Synthetic " : "") +
    "investigation records\n\n" +
    rows
      .map((x) =>
        [x.provider + " " + x.kind + " " + x.key, x.title, x.detail, x.url]
          .filter(Boolean)
          .join(" · "),
      )
      .join("\n\n") +
    (hypothesis(rows) ? "\n\nHypothesis for review · " + hypothesis(rows) : "")
  );
}
export function Panel({
  status,
  chosen,
  change,
  busy,
}: {
  status: Status;
  chosen: Evidence[];
  change: (v: Evidence[]) => void;
  busy: boolean;
}) {
  const scopes = pages ? sampleScopes : status.integrations || {};
  const [open, toggle] = useState(demo),
    [query, edit] = useState(pages ? "Save twice" : ""),
    [selected, pick] = useState<Provider[]>(pages ? [...providers] : []),
    [pending, wait] = useState(false),
    [groups, show] = useState<Group[]>(
      demo ? fixtures("Save twice", [...providers]) : [],
    ),
    [error, fail] = useState("");
  const disabled = busy || pending;
  function clear() {
    show([]);
    change([]);
    fail("");
  }
  async function run() {
    clear();
    wait(true);
    try {
      show(
        pages
          ? fixtures(query.trim(), selected)
          : (
              await api<{ groups: Group[] }>("investigate", {
                query: query.trim(),
                providers: selected,
              })
            ).groups,
      );
    } catch {
      fail("Search failed. Use plain keywords and check the local service.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="card connectors">
      <button
        className="expand"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <Network />
        MCP investigation{" "}
        <small>
          {chosen.length
            ? chosen.length + " selected"
            : pages
              ? "Sample data"
              : "Read only"}
        </small>
        <ChevronDown />
      </button>
      {open && (
        <>
          <p>
            {pages
              ? "Synthetic records · Try “Save twice”, “Keyboard” or “Offline edits”. No external calls."
              : "Only the search keywords go to the selected workspaces. Remove private data first."}
          </p>
          <div className="providers">
            {providers.map((p, i) => {
              const Icon = [GitPullRequest, Layers, TriangleAlert][i];
              return (
                <button
                  key={p}
                  aria-pressed={selected.includes(p)}
                  disabled={disabled || !scopes[p]}
                  onClick={() => {
                    clear();
                    pick(
                      selected.includes(p)
                        ? selected.filter((x) => x !== p)
                        : [...selected, p],
                    );
                  }}
                >
                  <Icon />
                  {p}
                  <small>{scopes[p] || "Not configured"}</small>
                </button>
              );
            })}
          </div>
          {!pages && !Object.keys(scopes).length && (
            <a href="https://github.com/Dorofei23/langflow-triagekit/blob/main/docs/integrations.md">
              Configure local connectors <ArrowUpRight />
            </a>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!disabled && selected.length && query.trim().length > 1)
                run();
            }}
          >
            <input
              aria-label="Search evidence"
              placeholder="Search keywords"
              maxLength={120}
              value={query}
              disabled={disabled}
              onChange={(e) => {
                clear();
                edit(e.target.value);
              }}
            />
            <button
              className="primary"
              disabled={disabled || !selected.length || query.trim().length < 2}
            >
              {pending ? <LoaderCircle className="spin" /> : <Search />}Search
            </button>
          </form>
          {error && <p role="alert">{error}</p>}
          {groups.length > 0 && (
            <>
              <small>
                Select records to include in analysis and export.{" "}
                {pages
                  ? ""
                  : "OpenAI mode may send matched excerpts to OpenAI."}
              </small>
              {groups.map((g) => (
                <div className="bucket" key={g.provider}>
                  <div className="label">
                    {g.provider} ·{" "}
                    {g.status === "ok"
                      ? g.items.length
                      : {
                          empty: "No matches",
                          timeout: "Timed out",
                          unavailable:
                            "Unavailable · Check access and tool schema",
                          unconfigured: "Not configured",
                        }[g.status]}
                  </div>
                  {g.items.map((x) => (
                    <div className="record" key={x.kind + x.key}>
                      <label>
                        <input
                          aria-label={"Include " + x.key}
                          type="checkbox"
                          disabled={disabled}
                          checked={chosen.includes(x)}
                          onChange={() =>
                            change(
                              chosen.includes(x)
                                ? chosen.filter((y) => y !== x)
                                : [...chosen, x],
                            )
                          }
                        />
                        <span>
                          <b>
                            {x.kind} {x.key}
                          </b>{" "}
                          {x.title}
                          <small>{x.detail}</small>
                        </span>
                      </label>
                      {x.url && (
                        <a
                          aria-label={"Open " + x.key}
                          href={x.url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <ArrowUpRight />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              ))}
              {hypothesis(chosen) && (
                <div className="quote">
                  <b>Hypothesis · verify</b>
                  <p>{hypothesis(chosen)}</p>
                </div>
              )}
              {chosen.length > 0 && (
                <button disabled={disabled} onClick={() => change([])}>
                  Clear selection
                </button>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
