import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, Play } from "lucide-react";
import { version } from "../package.json";
import guides from "./guides.json";
import { repo } from "./workspace";

export function filterGuides(query: string) {
  const words = query.toLowerCase().trim().split(/\s+/);
  return guides
    .filter((row) =>
      words.every((term) => row.join(" ").toLowerCase().includes(term)),
    )
    .sort(
      (a, b) =>
        Number(b[1].toLowerCase().includes(query.trim().toLowerCase())) -
        Number(a[1].toLowerCase().includes(query.trim().toLowerCase())),
    );
}
function Tutorial({ name, title }: { name: string; title: string }) {
  const [playing, toggle] = useState(false);
  return (
    <div className="tutorial26">
      <button onClick={() => toggle(!playing)} aria-expanded={playing}>
        <Play />
        {playing ? "Hide animation" : "Watch short guide"}
      </button>
      {playing && (
        <img src={"./guides/" + name + ".gif"} alt={title + " walkthrough"} />
      )}
    </div>
  );
}
const updates = [
  [
    "Start with a task",
    "Make a plan, practice recording or check your own app directly from Home.",
    "./",
  ],
  [
    "Connect in three steps",
    "Check requirements, run the command and pair with a one-time code.",
    "?demo=docs#app",
  ],
  [
    "Understand a result",
    "Find the outcome and next action together. Plans remain separate from executed tests.",
    "?demo=docs#intro",
  ],
  [
    "Follow a short animation",
    "Play the walkthrough for each of the four starting tasks when you need it.",
    "?demo=docs#record",
  ],
  [
    "Search from any screen",
    "Help keeps your draft open. Search all guides and jump to a working example.",
    "?demo=docs",
  ],
  [
    "Find release notes",
    "Open More → What's new to revisit the changes for this version.",
    "https://github.com/Dorofei23/langflow-triagekit/blob/main/CHANGELOG.md",
  ],
];
export function Docs({ news }: { news: boolean }) {
  const [query, search] = useState("");
  const [slug, set] = useState(location.hash.slice(1));
  useEffect(() => {
    document.title =
      (news ? "What's new" : "Documentation") + " · TriageKit " + version;
    const change = () => {
      set(location.hash.slice(1));
      search("");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, [news]);
  const rows = filterGuides(query);
  const row = rows.find((r) => r[5] === slug) || rows[0];
  return (
    <main className="docs26">
      <header>
        <a href="./">
          <BookOpen /> TriageKit
        </a>
        <a href={news ? "?demo=docs" : "?demo=new"}>
          {news ? "Documentation" : "What's new"} <ArrowRight />
        </a>
      </header>
      {news ? (
        <section className="news26">
          <div className="kicker23">Release {version}</div>
          <h1>What's new</h1>
          {updates.map(([title, body, url]) => (
            <a key={title} href={url}>
              <div>
                <b>{title}</b>
                <p>{body}</p>
              </div>
              <ArrowRight />
            </a>
          ))}
        </section>
      ) : (
        <>
          <h1>Documentation</h1>
          <input
            type="search"
            aria-label="Search documentation"
            value={query}
            placeholder="Search tasks, tools and examples"
            onChange={(e) => search(e.target.value)}
          />
          {!row ? (
            <p role="status">No matching guides. Try “record” or “plan”.</p>
          ) : (
            <div className="docGrid26">
              <aside>
                <select
                  aria-label="Select a guide"
                  value={row[5]}
                  onChange={(e) => (location.hash = e.target.value)}
                >
                  {rows.map((r) => (
                    <option key={r[5]} value={r[5]}>
                      {r[1]}
                    </option>
                  ))}
                </select>
                {Array.from(new Set(rows.map((r) => r[0]))).map((group) => (
                  <div key={group}>
                    <h3>{group}</h3>
                    {rows
                      .filter((r) => r[0] === group)
                      .map((r) => (
                        <a
                          key={r[5]}
                          href={"#" + r[5]}
                          aria-current={row === r ? "page" : undefined}
                        >
                          {r[1]}
                        </a>
                      ))}
                  </div>
                ))}
              </aside>
              <article key={row[5]}>
                <div className="kicker23">{row[0]}</div>
                <h2>{row[1]}</h2>
                <p>{row[2]}</p>
                <ol>
                  {row[6].split("|").map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <div className="hint26">{row[7]}</div>
                <div className="actions">
                  <a
                    className="primary"
                    href={row[4] ? "?demo=" + row[4] : "./"}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Try it <ArrowUpRight />
                  </a>
                  <a
                    href={new URL(row[3], repo + "/blob/main/docs/").href}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Technical guide <ArrowUpRight />
                  </a>
                </div>
                {row[8] && <Tutorial name={row[8]} title={row[1]} />}
              </article>
            </div>
          )}
        </>
      )}
    </main>
  );
}
