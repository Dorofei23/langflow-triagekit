import { summary, type Evaluation, type Mark } from "./judge.ts";
import type { Result } from "./shared";
import type { Turn } from "./team";

export type Prediction = { route: string; ranked: string[] };
export type Case = {
  report: string;
  language: string;
  expected: string;
  target: string | null;
  lexical: Prediction;
  hybrid: Prediction;
};
export type Method = "lexical" | "hybrid";
export type Usage = { input: number; output: number };
export type Span = { name: string; ms: number };
export type Sample = {
  id: number;
  at: string;
  origin: "Playground" | "Agents";
  engine: string;
  variant: string;
  status: "Complete" | "Failed" | "Stopped" | "Degraded";
  result: string;
  ms: number;
  spans: Span[];
  usage: Usage[];
  sources: number;
  revision: boolean;
  judge?: { status: Evaluation["status"]; results: Mark[] };
  rating?: "Useful" | "Needs work";
};
export function ratio(n: number, d: number) {
  return d ? n / d : null;
}
export function percentile(values: number[], p: number) {
  if (!values.length) return null;
  return [...values].sort((a, b) => a - b)[
    Math.max(0, Math.ceil(values.length * p) - 1)
  ];
}
export function match(c: Case, m: Method, k: number) {
  const refs = c[m].ranked.slice(0, k);
  const rank = c.target ? refs.indexOf(c.target) + 1 : 0;
  return {
    refs,
    rank,
    route: c[m].route === c.expected,
    correct: c.target ? rank > 0 : refs.length === 0,
  };
}
export function scores(rows: Case[], method: Method, k: number) {
  let routes = 0,
    positive = 0,
    hits = 0,
    rr = 0,
    total = 0,
    rejected = 0,
    wrongDrafts = 0;
  for (const row of rows) {
    const { refs, rank, route, correct } = match(row, method, k);
    if (route) routes++;
    if (row.target) positive++;
    else if (correct) rejected++;
    if (rank) {
      hits++;
      rr += 1 / rank;
    }
    if (row.expected === "ASK" && !route) wrongDrafts++;
    total += refs.length;
  }
  return {
    accuracy: ratio(routes, rows.length),
    recall: ratio(hits, positive),
    mrr: ratio(rr, positive),
    precision: ratio(hits, total),
    reject: ratio(rejected, rows.length - positive),
    routes,
    hits,
    total,
    positive,
    rejected,
    wrongDrafts,
  };
}
export function estimate(
  input: number,
  output: number,
  rateIn: string,
  rateOut: string,
) {
  if (
    [rateIn, rateOut].some((x) => !x.trim() || !Number.isFinite(+x) || +x < 0)
  )
    return null;
  return (input * +rateIn + output * +rateOut) / 1e6;
}
let serial = 0;
let runs: Sample[] = [];
const listeners = new Set<() => void>();
function emit(next: Sample[]) {
  runs = next;
  listeners.forEach((f) => f());
}
export function subscribe(f: () => void) {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
}
export function snapshot() {
  return runs;
}
export function clearMetrics() {
  emit([]);
}
export function rate(id: number, rating: Sample["rating"]) {
  emit(
    runs.map((r) =>
      r.id === id
        ? { ...r, rating: r.rating === rating ? undefined : rating }
        : r,
    ),
  );
}
export function observe(
  origin: Sample["origin"],
  engine: string,
  variant: string,
) {
  const start = performance.now(),
    at = new Date().toISOString();
  const usage: Usage[] = [];
  const meter = ({ input, output }: Usage) => {
    if (
      Number.isSafeInteger(input) &&
      Number.isSafeInteger(output) &&
      input >= 0 &&
      output >= 0
    )
      usage.push({ input, output });
  };
  let spans: Span[] = [],
    revision = false,
    finished = false;
  function turns(events: Turn[]) {
    spans = events.flatMap((e) =>
      e.ms == null ? [] : [{ name: e.role, ms: e.ms }],
    );
    revision = events.some((e) => e.round === 2);
  }
  let judge: Sample["judge"];
  function record(e: Evaluation) {
    judge = { status: e.status, results: e.results.map(summary) };
  }
  function timing(ms: number) {
    spans.push({ name: "Judge", ms });
  }
  function end(status: Sample["status"], result: string, sources = 0) {
    if (finished) return;
    finished = true;
    const entry: Sample = {
      id: ++serial,
      at,
      origin,
      engine,
      variant,
      status,
      result,
      ms: performance.now() - start,
      spans,
      usage,
      sources,
      revision,
      judge,
    };
    emit([entry, ...runs].slice(0, 100));
  }
  function analysis(r: Result) {
    spans = r.trace.map((t) => ({ name: t.id, ms: t.ms }));
    r.usage?.forEach(meter);
    const degraded =
      r.mode === "Model unavailable" ||
      !!r.test?.source.includes("unavailable");
    end(
      degraded ? "Degraded" : "Complete",
      r.book?.id || "ASK",
      r.sources?.length,
    );
  }
  return { meter, turns, end, analysis, record, timing };
}
