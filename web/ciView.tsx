import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, ArrowUpRight } from "lucide-react";
import { version } from "../package.json";
import { fixtures } from "./execution";
import { baseline, validateSnapshot, type Snapshot } from "./ci";
import { examples } from "./shared";
import { repo } from "./workspace";
import "./ci.css";

export const ciDemo = new URLSearchParams(location.search).get("demo") === "ci";
const sha = import.meta.env.VITE_GIT_SHA || "local";
const exampleIndex: Record<string, number> = {
  "SAVE-03": 2,
  "NAV-01": 0,
  "SYNC-02": 1,
  "LINK-04": 3,
  "INPUT-05": 4,
  "QUEUE-06": 5,
};
export function CiView({
  select,
  busy,
}: {
  select: (report: string) => void;
  busy: boolean;
}) {
  const panel = useRef<HTMLDetailsElement>(null);
  const [report, set] = useState<Snapshot | null>();
  const [open, toggle] = useState(ciDemo);
  useEffect(() => {
    const abort = new AbortController();
    fetch("./regression.json", { signal: abort.signal, cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!abort.signal.aborted)
          set(validateSnapshot(data, version, sha) ? data : null);
      })
      .catch(() => {
        if (!abort.signal.aborted) set(null);
      });
    return () => abort.abort();
  }, []);
  useEffect(() => {
    if (ciDemo && report && document.activeElement === document.body)
      panel.current?.scrollIntoView({ block: "nearest" });
  }, [report]);
  if (!report)
    return ciDemo ? (
      <p className="ciEmpty" role="status">
        {report === null
          ? "No verified report for this build."
          : "Checking regression report…"}
      </p>
    ) : null;
  return (
    <details
      ref={panel}
      className="ciView"
      open={open}
      onToggle={(e) => toggle(e.currentTarget.open)}
    >
      <summary>
        <CheckCircle2 />
        {report.run === "local" ? "Local regression" : "GitHub Actions"} ·{" "}
        {report.checks.length}/{report.checks.length} checks passed{" "}
        <ChevronDown />
      </summary>
      <div className="ciBody">
        <div className="ciMeta">
          <strong>Fieldnotes · v{report.version}</strong>
          {report.run !== "local" && (
            <a
              href={
                repo +
                "/actions/runs/" +
                report.run +
                "/attempts/" +
                report.attempt
              }
              target="_blank"
              rel="noreferrer"
            >
              Run · {report.sha.slice(0, 7)} <ArrowUpRight />
            </a>
          )}
        </div>
        <p>
          Each scenario ran on both layouts. Build A reproduced the bug and B
          passed the same check. Choose a scenario to try it.
        </p>
        <div className="ciGrid">
          <b>Scenario</b>
          <b>A · Buggy</b>
          <b>B · Fixed</b>
        </div>
        {Object.keys(baseline).map((id) => {
          const rows = report.checks.filter((c) => c.route === id);
          return (
            <button
              className="ciGrid"
              key={id}
              disabled={busy}
              aria-label={"Try " + fixtures[id].title}
              onClick={() => {
                toggle(false);
                select(examples[exampleIndex[id]][1]);
              }}
            >
              <span>{fixtures[id].title}</span>
              <span>{rows[0].actual}</span>
              <span>{rows[1].actual}</span>
            </button>
          );
        })}
        <div className="ciMeta">
          <small>
            Build snapshot · {new Date(report.finished).toLocaleString()}
          </small>
          <a href="./regression.json" download>
            Report JSON
          </a>
        </div>
      </div>
    </details>
  );
}
