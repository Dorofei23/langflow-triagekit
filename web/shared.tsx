/// <reference types="vite/client" />
import { useState } from "react";
import { Search, ArrowRight } from "lucide-react";
export type Match = { id: string; title: string; score: number };
export const pages = import.meta.env.MODE === "pages";
export type Result = {
  sources?: import("./rag").Source[];
  baseline?: Result;
  usage?: import("./metrics").Usage[] | null;
  evidence?: import("./investigate").Evidence[];

  book: null | {
    title: string;
    id: string;
    steps: string;
    check: string;
    evidence: string[];
  };
  mode: string;
  draft: string;
  test: null | { code: string; source: string; fixture: string };
  semantic: Match[];
  similar: Match[];
  probe?: string;
  trace: Trace[];
};
export type Status = {
  semantic: boolean;
  ai: boolean;
  team: string;
  integrations?: Record<string, string>;
};
export type Run = {
  report: string;
  result: Result;
  auto?: boolean;
  path?: string;
  versions?: import("./adaptive").Version[];
  cursor?: number;
};
export type Trace = { id: string; ms: number; detail: string };
type Preview = {
  team: string;
  token: string;
  title: string;
  description: string;
};
export const examples = [
  [
    "Navigation",
    "On iOS, going back from an item resets scroll to top in search results.",
  ],
  ["Sync", "Android shows stale data on resume until I refresh."],
  ["Save", "Tapping Save twice created two records on a slow connection."],
  ["Deep link", "Deep link opens the wrong tab after a cold start."],
  ["Keyboard", "Клавиатура перекрывает кнопку сохранения"],
  ["Offline", "Offline edits disappeared after restart and reconnect."],
  ["Unclear", "The screen looks strange."],
];
export async function api<T>(path: string, body?: object): Promise<T> {
  const res = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw Error(
      typeof err?.detail === "string"
        ? err.detail
        : "Request failed. Check the local server.",
    );
  }
  return res.json();
}
export function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([text], { type: "text/plain;charset=utf-8" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function Linear({ run, team }: { run: Run; team: string }) {
  const [title, setTitle] = useState(run.result.book?.title || "");
  const [description, setDescription] = useState(
    run.report + "\n\n" + run.result.draft,
  );
  const [query, setQuery] = useState(title || run.report);
  const [preview, setPreview] = useState<Preview>();
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  async function send(action: string, fields: object) {
    setBusy(true);
    setMessage("");
    try {
      if (action === "preview")
        setPreview(await api<Preview>("linear/preview", fields));
      else {
        const response = await api<{ result: string }>(
          "linear/" + action,
          fields,
        );
        setMessage(response.result || "Request completed.");
        if (action === "confirm") setSent(true);
      }
    } catch (e) {
      setMessage(String(e));
    } finally {
      if (action === "confirm") setPreview(undefined);
      setBusy(false);
    }
  }
  if (!team)
    return (
      <>
        <h3>Connect Linear MCP</h3>
        <p>
          Set LINEAR_API_KEY and LINEAR_TEAM in the server environment and
          restart. Search and issue creation stay disabled until connected.
        </p>
      </>
    );
  return (
    <fieldset disabled={busy}>
      <h3>Linear · {team}</h3>
      {preview ? (
        <>
          <p>Review exactly what will be sent to {preview.team}.</p>
          <b>{preview.title}</b>
          <pre>{preview.description}</pre>
          <button onClick={() => setPreview(undefined)}>Cancel</button>{" "}
          <button
            className="primary"
            onClick={() => send("confirm", { token: preview.token })}
          >
            Confirm creation
          </button>
        </>
      ) : (
        <>
          <label>
            Search this team
            <input value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <button
            disabled={!query.trim()}
            onClick={() => send("search", { report: query })}
          >
            <Search />
            Search Linear
          </button>
          {run.result.book && !sent && (
            <>
              <label>
                Title
                <input
                  maxLength={180}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label>
                Description
                <textarea
                  rows={7}
                  maxLength={6000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </label>
              <button
                disabled={!title.trim() || !description.trim()}
                onClick={() => send("preview", { title, description })}
              >
                Review issue <ArrowRight />
              </button>
            </>
          )}
        </>
      )}
      {busy && <p>Working…</p>}
      {message && <pre>{message}</pre>}
    </fieldset>
  );
}
