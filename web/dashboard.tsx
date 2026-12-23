import { useState, useRef, useEffect, useSyncExternalStore } from "react";
import {
  BarChart3,
  ChevronDown,
  Download,
  Activity,
  Play,
  Trash2,
  Timer,
  FlaskConical,
  ArrowRight,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
} from "lucide-react";
import { pages, api, download, type Result } from "./shared";
import fixture from "../evaluation/holdout.json";
import predictions from "../evaluation/benchmark.json";
import { version } from "../package.json";
import {
  scores,
  match,
  percentile,
  ratio,
  estimate,
  observe,
  clearMetrics,
  snapshot,
  subscribe,
  rate,
  type Case,
  type Method,
  type Sample,
} from "./metrics";
import "./dashboard.css";
const frozen: Case[] = predictions.map((r, i) => {
  const [language, expected, target, report] = fixture.cases[i];
  if (report !== r.report) throw Error("Mismatched benchmark rows");
  return { ...r, language: language!, expected: expected!, target };
});
const corpus = Object.entries(fixture.documents).map(([loc, text]) => ({
  name: "Policy",
  loc,
  text,
}));
const fmt = (num: number | null) =>
  num == null ? "—" : +(num * 100).toFixed(1) + "%";
const ms = (v: number | null) =>
  v == null
    ? "—"
    : v >= 1000
      ? (v / 1000).toFixed(2) + " s"
      : v.toFixed(1) + " ms";
const sources: Record<string, string> = fixture.documents;
const engines: Method[] = ["lexical", "hybrid"];
const label = { lexical: "Keyword", hybrid: "Hybrid" };
const terms = ["All", "EN", "RU"];
function Kpi({
  title,
  value,
  detail,
}: {
  title: string;
  value: string | number;
  detail: string;
}) {
  return (
    <article className="card kpi">
      <small>{title}</small>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}
function Bar({ value, tone }: { value: number | null; tone: string }) {
  return (
    <div className="meter">
      <i className={tone} style={{ width: (value || 0) * 100 + "%" }} />
    </div>
  );
}
function compare(rows: Case[], k: number) {
  return {
    lexical: scores(rows, "lexical", k),
    hybrid: scores(rows, "hybrid", k),
  };
}
function Bench() {
  const [rows, load] = useState(frozen),
    [lang, setLang] = useState("All"),
    [method, setMethod] = useState<Method>("hybrid"),
    [k, depth] = useState(3);
  const [filter, setFilter] = useState("All cases"),
    [query, search] = useState(""),
    [selected, pick] = useState<number>();
  const [running, setRun] = useState(""),
    [error, fail] = useState("");
  const [origins, tag] = useState({
    lexical: "Studio snapshot",
    hybrid: "Studio snapshot",
  });
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  const subset = rows.filter(
    (c) => lang === "All" || c.language.toUpperCase() === lang,
  );
  const both = compare(subset, k),
    s = both[method];
  const issue = (c: Case) => {
    const hit = match(c, method, k);
    return !hit.route || !hit.correct;
  };
  const visible = subset.filter(
    (c) =>
      c.report.toLowerCase().includes(query.trim().toLowerCase()) &&
      (filter === "All cases" ||
        (filter === "All errors"
          ? issue(c)
          : filter === "Route error"
            ? !match(c, method, k).route
            : filter === "No source expected"
              ? !c.target
              : !match(c, method, k).correct)),
  );
  const metrics = [
    ["Routing accuracy", both.lexical.accuracy, both.hybrid.accuracy],
    ["Recall@" + k, both.lexical.recall, both.hybrid.recall],
    ["MRR@" + k, both.lexical.mrr, both.hybrid.mrr],
    ["Citation precision", both.lexical.precision, both.hybrid.precision],
    ["Correct abstention", both.lexical.reject, both.hybrid.reject],
  ] as const;
  async function rerun(target: Method) {
    const control = new AbortController();
    abort.current = control;
    const { signal } = control;
    fail("");
    setRun("Preparing…");
    try {
      const next: Case[] = [];
      const hybrid = target === "hybrid";
      for (const row of rows) {
        signal.throwIfAborted();
        setRun("Running " + (next.length + 1) + " / " + rows.length);
        const r =
          pages || !hybrid
            ? await (
                await import("./browser")
              ).analyzeBrowser(
                row.report,
                hybrid,
                false,
                undefined,
                signal,
                undefined,
                corpus,
              )
            : await api<Result>("triage", {
                report: row.report,
                chunks: corpus,
                ai: false,
              });
        if (
          !pages &&
          hybrid &&
          !r.sources?.some((x) => x.cosine != null) &&
          next.length === 0
        ) {
          const st = await api<{ semantic: boolean }>("status");
          if (!st.semantic)
            throw Error("MiniLM is unavailable on this server.");
        }
        next.push({
          ...row,
          [target]: {
            route: r.book?.id || "ASK",
            ranked: (r.sources || []).map((x) => x.loc),
          },
        });
      }
      signal.throwIfAborted();
      load(next);
      tag({
        ...origins,
        [target]: pages || !hybrid ? "Browser run" : "Studio run",
      });
      setMethod(target);
    } catch (e) {
      if (!signal.aborted) fail(String(e));
    } finally {
      abort.current = null;
      setRun("");
    }
  }
  function exportBench() {
    download(
      "benchmark.json",
      JSON.stringify(
        { version, origins, lang, k, method, metrics: both, rows: subset },
        null,
        2,
      ),
    );
  }
  return (
    <>
      <div className="obsTools">
        <div className="seg">
          {engines.map((m) => (
            <button
              key={m}
              aria-pressed={method === m}
              onClick={() => setMethod(m)}
            >
              {label[m]}
            </button>
          ))}
        </div>
        <div className="seg">
          {terms.map((t) => (
            <button
              key={t}
              aria-pressed={lang === t}
              onClick={() => setLang(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <select
          aria-label="Retrieval depth"
          value={k}
          onChange={(e) => depth(+e.target.value)}
        >
          {[1, 2, 3].map((n) => (
            <option key={n} value={n}>
              Top {n}
            </option>
          ))}
        </select>
        <button className="push" onClick={exportBench}>
          <Download />
          Export JSON
        </button>
      </div>
      <div className="obsStats">
        <Kpi
          title="Routing accuracy"
          value={fmt(s.accuracy)}
          detail={s.routes + " / " + subset.length + " expected routes"}
        />
        <Kpi
          title={"Recall@" + k}
          value={fmt(s.recall)}
          detail={s.hits + " / " + s.positive + " sources found"}
        />
        <Kpi
          title={"MRR@" + k}
          value={s.mrr?.toFixed(3) ?? "—"}
          detail="Mean reciprocal rank"
        />
        <Kpi
          title="Citation precision"
          value={fmt(s.precision)}
          detail={s.hits + " / " + s.total + " relevant excerpts"}
        />
      </div>
      <div className="obsCharts">
        <section className="card">
          <div className="between">
            <h3>
              <BarChart3 />
              Retrieval & routing
            </h3>
            <div className="legend">
              <span>Keyword</span>
              <span>Hybrid</span>
            </div>
          </div>
          {metrics.map(([name, a, b]) => (
            <div key={name} className="pair">
              <b>{name}</b>
              <div>
                <Bar tone="keyword" value={a} />
                <Bar tone="hybrid" value={b} />
              </div>
              <div>
                <small>{fmt(a)}</small>
                <small>{fmt(b)}</small>
              </div>
            </div>
          ))}
          <small>
            Keyword · {origins.lexical} &nbsp; / &nbsp; Hybrid ·{" "}
            {origins.hybrid}
          </small>
        </section>
        <section className="card">
          <div className="between">
            <h3>
              <FlaskConical />
              Case coverage
            </h3>
            <span className="tag">{label[method]}</span>
          </div>
          <p>
            Each cell is one synthetic report. Select a case to inspect the
            ranked sources.
          </p>
          <div className="cells">
            {subset.map((c) => {
              const n = rows.indexOf(c),
                bad = issue(c);
              return (
                <button
                  key={n}
                  aria-label={"Inspect case " + (n + 1)}
                  className={bad ? "miss" : "pass"}
                  title={c.report}
                  onClick={() => {
                    pick(n);
                    search("");
                    setFilter("All cases");
                    requestAnimationFrame(() =>
                      document.getElementById("bench-" + n)?.scrollIntoView({
                        block: "center",
                        behavior: "smooth",
                      }),
                    );
                  }}
                >
                  {String(n + 1).padStart(2, "0")}
                </button>
              );
            })}
          </div>
          <div className="between">
            <small>{subset.filter((c) => !issue(c)).length} matched both</small>
            <button
              className="errLink"
              onClick={() => {
                setFilter("All errors");
                search("");
                document
                  .getElementById("caseList")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              {subset.filter(issue).length} errors <ArrowRight />
            </button>
          </div>
        </section>
      </div>
      <section className="card runPanel">
        <div>
          <h3>Holdout · 30 reports</h3>
          <p>
            12 policies, two languages and six reports without a relevant
            policy. Rerun all cases with the selected method.{" "}
            {pages && method === "hybrid"
              ? "MiniLM downloads ~145 MB on first use."
              : method === "lexical"
                ? "Runs directly in the browser."
                : "Uses local Studio."}
          </p>
        </div>
        <div>
          {rows !== frozen && (
            <button
              disabled={!!running}
              aria-label="Restore snapshot"
              onClick={() => {
                load(frozen);
                tag({ lexical: "Studio snapshot", hybrid: "Studio snapshot" });
              }}
            >
              <RotateCcw />
            </button>
          )}
          {running ? (
            <button onClick={() => abort.current?.abort()}>
              {running} · Stop
            </button>
          ) : (
            <button className="primary" onClick={() => rerun(method)}>
              <Play />
              Run benchmark
            </button>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
      </section>
      <section id="caseList" className="card">
        <div className="between">
          <h3>Case explorer · {visible.length}</h3>
          <div className="obsTools">
            <input
              aria-label="Search benchmark"
              placeholder="Search reports"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <select
              aria-label="Case filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              {[
                "All cases",
                "All errors",
                "Route error",
                "Retrieval error",
                "No source expected",
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>
        {visible.map((c) => {
          const n = rows.indexOf(c),
            m = match(c, method, k);
          return (
            <article className="obsRow" id={"bench-" + n} key={n}>
              <button
                className="rowBtn"
                aria-expanded={selected === n}
                onClick={() => pick(selected === n ? undefined : n)}
              >
                <code>
                  {String(n + 1).padStart(2, "0")} · {c.language.toUpperCase()}
                </code>
                <span>{c.report}</span>
                <b className={issue(c) ? "miss" : "pass"}>
                  {!m.route
                    ? "Route error"
                    : !m.correct
                      ? "Source error"
                      : "Matched"}
                </b>
                <ChevronDown />
              </button>
              {selected === n && (
                <div className="obsDetail">
                  <p>
                    Expected route <b>{c.expected}</b> · Expected source{" "}
                    <b>{c.target || "None"}</b>
                  </p>
                  {engines.map((t) => (
                    <p key={t}>
                      <b>{label[t]}</b> · {c[t].route} ·{" "}
                      {match(c, t, k).refs.join(" → ") || "No sources"}
                    </p>
                  ))}
                  {Array.from(new Set([c.target, ...m.refs])).map(
                    (ref) =>
                      ref && (
                        <p key={ref}>
                          <code>{ref}</code> {sources[ref]}
                        </p>
                      ),
                  )}
                </div>
              )}
            </article>
          );
        })}
        {!visible.length && <p>No matching cases. Try a different filter.</p>}
      </section>
      <details className="card">
        <summary>Definitions & limitations</summary>
        <p>
          Routing accuracy includes ASK. Each positive report has one labeled
          policy. Recall counts positives with that policy in the first K. MRR
          averages reciprocal rank over positives, with zero for misses. The
          comparison chart shows MRR as a percentage of 1. Citation precision
          counts relevant excerpts divided by all returned excerpts within K. It
          does not measure whether generated claims follow from those excerpts.
        </p>
        <p>
          Correct abstention measures empty retrieval on reports without a
          labeled source. A matched cell requires a correct route and correct
          retrieval decision. These synthetic labels are separate from the 40
          legacy examples. The saved runs use the installed Langflow graph with
          and without MiniLM. Browser routing can differ. Exports use the
          language and depth filters. The case search only filters the explorer.
        </p>
      </details>
    </>
  );
}
function Session({
  runs,
  go,
  busy,
}: {
  runs: Sample[];
  go: (i: number) => void;
  busy: boolean;
}) {
  const [kind, choose] = useState("All"),
    [engine, select] = useState("All engines"),
    [selected, pick] = useState<number>();
  const [priceIn, pIn] = useState(""),
    [priceOut, pOut] = useState(""),
    [working, run] = useState(false),
    [error, fail] = useState("");
  const list = runs.filter(
    (x) =>
      (kind === "All" || x.origin === kind) &&
      (engine === "All engines" || x.engine === engine),
  );
  const completed = list.filter((r) => r.status === "Complete");
  const durations = completed.map((r) => r.ms);
  const teams = completed.filter((r) => r.origin === "Agents");
  const graded = list.flatMap((r) => r.judge?.results.slice(0, 1) || []);
  const attempted = list.filter((r) => r.judge);
  const votes = list.filter((r) => r.rating);
  const paired = votes.filter((r) => r.judge?.results[0]);
  const spans = list.flatMap((r) => r.spans);
  const stages = Array.from(new Set(spans.map((t) => t.name)))
    .map((name) => {
      const times = spans.filter((t) => t.name === name).map((t) => t.ms);
      return {
        name,
        count: times.length,
        p95: percentile(times, 0.95)!,
        median: percentile(times, 0.5)!,
      };
    })
    .sort((a, b) => b.p95 - a.p95);
  const tokens = list.flatMap((r) => r.usage);
  const input = tokens.reduce((n, u) => n + u.input, 0),
    output = tokens.reduce((n, u) => n + u.output, 0);
  const cost = estimate(input, output, priceIn, priceOut);
  async function sample() {
    run(true);
    fail("");
    try {
      const lookup = async (report: string) =>
        pages
          ? (await import("./browser")).analyzeBrowser(report, false)
          : api<Result>("triage", { report, ai: false });
      for (const c of [frozen[0], frozen[8], frozen[24]]) {
        const record = observe(
          "Playground",
          pages ? "Quick" : "Local",
          "Sample",
        );
        try {
          record.analysis(await lookup(c.report));
        } catch (e) {
          record.end("Failed", "—");
          throw e;
        }
      }
      const record = observe("Agents", "Rules", "Sample");
      try {
        const { runTeam } = await import("./team");
        const r = await runTeam({
          report: frozen[8].report,
          engine: "Rules",
          gate: async () => {},
          lookup: () => lookup(frozen[8].report),
          signal: new AbortController().signal,
          update: record.turns,
        });
        record.end("Complete", r.verdict, r.sources.length);
      } catch (e) {
        record.end("Failed", "—");
        throw e;
      }
      choose("All");
      select("All engines");
    } catch (e) {
      fail(String(e));
    } finally {
      run(false);
    }
  }
  return (
    <>
      <div className="obsTools">
        <div className="seg">
          {["All", "Playground", "Agents"].map((t) => (
            <button key={t} aria-pressed={kind === t} onClick={() => choose(t)}>
              {t === "Playground" ? "Workspace" : t}
            </button>
          ))}
        </div>
        <select
          aria-label="Filter engine"
          value={engine}
          onChange={(e) => select(e.target.value)}
        >
          {["All engines", ...new Set(runs.map((x) => x.engine))].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <button className="push" disabled={busy || working} onClick={sample}>
          <Play />
          {working ? "Running…" : "Run 4 samples"}
        </button>
        <button
          disabled={!list.length}
          onClick={() =>
            download(
              "session.json",
              JSON.stringify({ version, runs: list }, null, 2),
            )
          }
        >
          <Download />
          Export session
        </button>
        <button
          aria-label="Clear session metrics"
          disabled={!runs.length || working}
          onClick={() => {
            clearMetrics();
            select("All engines");
            choose("All");
          }}
        >
          <Trash2 />
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="obsStats">
        <Kpi
          title="Runs"
          value={list.length}
          detail={
            completed.length +
            " complete · " +
            list.filter((r) => r.status === "Failed").length +
            " failed"
          }
        />
        <Kpi
          title="Median latency"
          value={ms(percentile(durations, 0.5))}
          detail={"P95 · " + ms(percentile(durations, 0.95))}
        />
        <Kpi
          title="Agent revisions"
          value={fmt(
            ratio(teams.filter((x) => x.revision).length, teams.length),
          )}
          detail={teams.length + " completed team runs"}
        />
        <Kpi
          title="Marked useful"
          value={fmt(
            ratio(
              votes.filter((x) => x.rating === "Useful").length,
              votes.length,
            ),
          )}
          detail={votes.length + " user ratings"}
        />
      </div>
      {attempted.length > 0 && (
        <section className="card judgeCard">
          <h3>LLM judge · Final answers</h3>
          <p>
            {graded.length} of {attempted.length} scored ·{" "}
            {graded.filter((g) => g.flagged).length} need attention ·{" "}
            {attempted.filter((r) => r.judge?.status !== "Scored").length}{" "}
            incomplete evaluations
          </p>
          {graded.length > 0 && (
            <div className="judgeGrid">
              <div className="judgeTotal">
                <strong>
                  {(
                    graded.reduce((n, g) => n + g.score, 0) / graded.length
                  ).toFixed(1)}
                  <small>/6</small>
                </strong>
                Mean score
              </div>
              <div>
                {(["relevance", "grounding", "testability"] as const).map(
                  (k) => (
                    <div className="judgeLine" key={k}>
                      <span>{k}</span>
                      <Bar
                        tone="hybrid"
                        value={
                          graded.filter((g) => g.grades[k] === "Pass").length /
                          graded.length
                        }
                      />
                      <b>
                        {fmt(
                          graded.filter((g) => g.grades[k] === "Pass").length /
                            graded.length,
                        )}
                      </b>
                    </div>
                  ),
                )}
              </div>
            </div>
          )}
          {paired.length > 0 && (
            <p>
              Human comparison ·{" "}
              {
                paired.filter(
                  (r) =>
                    (r.rating === "Needs work") !== r.judge!.results[0].flagged,
                ).length
              }{" "}
              of {paired.length} ratings disagree with the attention flag.
            </p>
          )}
          <small>
            Bars show Pass rates. The mean excludes first drafts and missing
            scores. Run times include grading.
          </small>
        </section>
      )}
      {!list.length && (
        <section className="card runPanel">
          <div>
            <h3>No runs in this view</h3>
            <p>
              Run four synthetic examples now or analyze a report in Workspace.
              Samples run the actual engines without paid model calls.
            </p>
          </div>
          <button onClick={() => go(5)} disabled={busy}>
            Agents <ArrowRight />
          </button>
        </section>
      )}
      {list.length > 0 && (
        <div className="obsCharts">
          <section className="card">
            <div className="between">
              <h3>
                <Timer />
                Stage latency
              </h3>
              <small>Median / P95</small>
            </div>
            {stages.map((x) => (
              <div key={x.name} className="stageLine">
                <b>
                  {x.name} ×{x.count}
                </b>
                <Bar tone="hybrid" value={x.p95 / (stages[0].p95 || 1)} />
                <small>
                  {ms(x.median)} / {ms(x.p95)}
                </small>
              </div>
            ))}
            <p>
              Bars show P95 relative to the slowest stage. Stage times exclude
              pauses. Run latency includes user pauses and loading.
            </p>
          </section>
          <section className="card">
            <h3>
              <Activity />
              Model usage
            </h3>
            <div className="usage">
              <strong>
                {tokens.length ? (input + output).toLocaleString() : "—"}
              </strong>{" "}
              tokens
            </div>
            <p>
              {tokens.length
                ? input +
                  " input · " +
                  output +
                  " output · " +
                  tokens.length +
                  " metered calls"
                : "No token counts reported for this selection."}
            </p>
            {pages ? (
              <p>On-device inference has no provider charge.</p>
            ) : (
              <>
                <div className="rates">
                  <label>
                    Input USD / 1M
                    <input
                      aria-label="Input price"
                      type="number"
                      min="0"
                      step="any"
                      placeholder="Rate"
                      value={priceIn}
                      onChange={(e) => pIn(e.target.value)}
                    />
                  </label>
                  <label>
                    Output USD / 1M
                    <input
                      aria-label="Output price"
                      min="0"
                      type="number"
                      step="any"
                      placeholder="Rate"
                      value={priceOut}
                      onChange={(e) => pOut(e.target.value)}
                    />
                  </label>
                </div>
                <p>
                  {cost == null || !tokens.length
                    ? "Enter both rates to estimate metered usage."
                    : "Estimated USD " + cost.toFixed(6)}
                </p>
              </>
            )}
            <small>
              Reported tokens only. Missing or interrupted responses can leave
              gaps.
            </small>
          </section>
        </div>
      )}
      <section className="card">
        <div className="between">
          <h3>Run history</h3>
          <small>Last 100 runs · This tab only</small>
        </div>
        {list.map((r) => (
          <article key={r.id} className="obsRow">
            <button
              className="rowBtn"
              aria-expanded={selected === r.id}
              onClick={() => pick(selected === r.id ? undefined : r.id)}
            >
              <code>#{r.id}</code>
              <span>
                {r.origin === "Playground" ? "Workspace" : r.origin} ·{" "}
                {r.engine} · {r.variant}
                <small>
                  {new Date(r.at).toLocaleTimeString()} · {r.result}
                </small>
              </span>
              <b className={r.status === "Complete" ? "pass" : "miss"}>
                {r.status}
              </b>
              <small>{ms(r.ms)}</small>
              <ChevronDown />
            </button>
            {selected === r.id && (
              <div className="obsDetail">
                <p>
                  {r.sources} matched passages · {r.usage.length} metered calls
                  ·{" "}
                  {r.usage.reduce((sum, u) => sum + u.input + u.output, 0) ||
                    "—"}{" "}
                  tokens
                </p>
                {r.judge && (
                  <p>
                    Judge · {r.judge.status}{" "}
                    {r.judge.results
                      .map((g) => g.version + " " + g.score + "/6 · " + g.model)
                      .join(" / ")}
                  </p>
                )}
                {r.spans.map((t, i) => (
                  <div className="stageLine" key={i}>
                    <b>
                      {i + 1} · {t.name}
                    </b>
                    <Bar
                      tone="hybrid"
                      value={t.ms / Math.max(0.01, ...r.spans.map((a) => a.ms))}
                    />
                    <small>{ms(t.ms)}</small>
                  </div>
                ))}
                <div className="obsTools">
                  <button
                    aria-pressed={r.rating === "Useful"}
                    onClick={() => rate(r.id, "Useful")}
                  >
                    <ThumbsUp />
                    Useful
                  </button>
                  <button
                    aria-pressed={r.rating === "Needs work"}
                    onClick={() => rate(r.id, "Needs work")}
                  >
                    <ThumbsDown />
                    Needs work
                  </button>
                </div>
              </div>
            )}
          </article>
        ))}
        <p>
          Each comparison counts as two runs. Agent lookup is part of the
          Investigator turn. Complete means execution finished, including
          requests for clarification. Benchmark runs and replay are excluded.
        </p>
        <small>
          No report text, documents or model outputs in telemetry. Reload to
          reset this tab.
        </small>
      </section>
    </>
  );
}
export function Dashboard({
  go,
  busy,
}: {
  go: (i: number) => void;
  busy: boolean;
}) {
  const runs = useSyncExternalStore(subscribe, snapshot);
  const [session, show] = useState(runs.length > 0);
  return (
    <div className="observe">
      <div className="obsTabs">
        <button aria-pressed={!session} onClick={() => show(false)}>
          <FlaskConical />
          Benchmark
        </button>
        <button aria-pressed={session} onClick={() => show(true)}>
          <Activity />
          Session · {runs.length}
        </button>
      </div>
      <div hidden={session}>
        <Bench />
      </div>
      <div hidden={!session}>
        <Session runs={runs} go={go} busy={busy} />
      </div>
    </div>
  );
}
