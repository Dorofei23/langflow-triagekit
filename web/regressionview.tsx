import { useState } from "react";
import { Download, ListChecks, Play } from "lucide-react";
import { status, type Card } from "./review";
import { download } from "./shared";
import {
  type Cycle,
  type Verdict,
  record,
  startCycle,
  currentApproval,
  report,
  totals,
  latest,
} from "./regression";
import "./regression.css";

export function Runs({
  cards,
  cycles,
  save,
  back,
}: {
  cards: Card[];
  cycles: Cycle[];
  save: (next: Cycle[]) => void;
  back: () => void;
}) {
  const ready = cards.filter((c) => status(c) === "Approved");
  const [build, setBuild] = useState(""),
    [device, setDevice] = useState("");
  const [chosen, select] = useState(ready.map((c) => c.id));
  const selected = ready.filter((c) => chosen.includes(c.id));
  const [id, open] = useState(cycles[0]?.id);
  const cycle = cycles.find((r) => r.id === id);
  const [filter, show] = useState("All");
  function view(id: number) {
    open(id);
    show("All");
  }
  function start() {
    const run = startCycle(selected, build, device, cycles.length + 1);
    save([run, ...cycles]);
    view(run.id);
    setBuild("");
  }
  return (
    <div className="desk deskGrid">
      <aside>
        <section className="card">
          <h3>
            <Play />
            New manual run
          </h3>
          {ready.length ? (
            <>
              <label>
                Build identifier
                <input
                  value={build}
                  maxLength={100}
                  onChange={(e) => setBuild(e.target.value)}
                  placeholder="e.g. 2.4.1 (201)"
                />
              </label>
              <label>
                Device and OS
                <input
                  value={device}
                  maxLength={120}
                  onChange={(e) => setDevice(e.target.value)}
                  placeholder="e.g. Pixel 8 · Android 15"
                />
              </label>
              <b>Approved plans</b>
              {ready.map((c) => (
                <label className="caseChoice" key={c.id}>
                  <input
                    type="checkbox"
                    checked={chosen.includes(c.id)}
                    onChange={(e) =>
                      select(
                        e.target.checked
                          ? [...chosen, c.id]
                          : chosen.filter((id) => id !== c.id),
                      )
                    }
                  />
                  #{c.id} · {c.report.slice(0, 85)}
                </label>
              ))}
              <button
                className="primary"
                disabled={!build.trim() || !device.trim() || !selected.length}
                onClick={start}
              >
                Start manual run
              </button>
            </>
          ) : (
            <>
              <p>Approve a plan in Review to start a run.</p>
              <button onClick={back}>Review plans</button>
            </>
          )}
          <small>
            Test on your device and enter the results here. This tab keeps the
            history until refresh.
          </small>
        </section>
        {cycles.length > 0 && (
          <section className="card">
            <h3>Run history</h3>
            {cycles.map((r) => (
              <button
                key={r.id}
                className="deskItem"
                aria-pressed={cycle?.id === r.id}
                onClick={() => view(r.id)}
              >
                <small>
                  Run #{r.id} · {r.cases.length} tests
                </small>
                {r.build} · {r.device}
              </button>
            ))}
          </section>
        )}
      </aside>
      <div>
        {!cycle ? (
          <section className="card">
            <h3>
              <ListChecks />
              Manual regression
            </h3>
            <p>
              Each run keeps a copy of the approved steps and expected outcome.
              A retest adds an observation to that case. Use a new run for a
              different build or device.
            </p>
          </section>
        ) : (
          <>
            <section className="card">
              <div className="between">
                <h3>
                  Run #{cycle.id} · {cycle.build}
                </h3>
                <span className="tag">Manual</span>
              </div>
              <p>
                {cycle.device} · {new Date(cycle.started).toLocaleString()}
              </p>
              <div className="runCounters">
                {Object.entries(totals(cycle)).map(([k, v]) => (
                  <button
                    key={k}
                    data-state={k}
                    aria-pressed={filter === k}
                    onClick={() => show(filter === k ? "All" : k)}
                  >
                    <strong>{v}</strong>
                    {k}
                  </button>
                ))}
              </div>
              <p>
                Latest result per case ·{" "}
                {filter === "All" ? "All cases" : filter + " only"}
              </p>
              <div className="tags">
                <button onClick={() => show("All")}>Show all</button>
                <button
                  onClick={() =>
                    download("manual-" + cycle.id + ".md", report(cycle))
                  }
                >
                  <Download />
                  Run Markdown
                </button>
                <button
                  onClick={() =>
                    download(
                      "manual-" + cycle.id + ".json",
                      JSON.stringify(
                        {
                          schema: "triagekit.manual.v1",
                          cycle,
                          counts: totals(cycle),
                        },
                        null,
                        2,
                      ),
                    )
                  }
                >
                  <Download />
                  Run JSON
                </button>
              </div>
            </section>
            {cycle.cases.filter((x) => filter === "All" || latest(x) === filter)
              .length === 0 && (
              <section className="card">No cases with this status.</section>
            )}
            {cycle.cases.map((x) => (
              <div
                key={cycle.id + "-" + x.id}
                hidden={filter !== "All" && latest(x) !== filter}
              >
                <Observation
                  cycle={cycle}
                  caseId={x.id}
                  cards={cards}
                  save={(updated) =>
                    save(cycles.map((r) => (r.id === updated.id ? updated : r)))
                  }
                />
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
function Observation({
  cycle,
  caseId,
  cards,
  save,
}: {
  cycle: Cycle;
  caseId: number;
  cards: Card[];
  save: (next: Cycle) => void;
}) {
  const item = cycle.cases.find((x) => x.id === caseId)!;
  const [actual, write] = useState("");
  function log(v: Verdict) {
    save(record(cycle, caseId, cards, v, actual));
    write("");
  }
  return (
    <section className="card">
      <div className="between">
        <h3>Plan #{item.id}</h3>
        <span className="tag" data-state={latest(item)}>
          {latest(item)}
        </span>
      </div>
      <p>{item.report}</p>
      <b>Actions</b>
      <p>{item.steps}</p>
      <b>Expected</b>
      <p>{item.check}</p>
      {item.attempts.map((a, i) => (
        <p className="observation" key={i}>
          <b>
            Attempt {i + 1} · {a.verdict}
          </b>{" "}
          · {new Date(a.at).toLocaleString()}
          <br />
          {a.actual}
        </p>
      ))}
      {currentApproval(item, cards) ? (
        <>
          <label>
            Observed result
            <textarea
              value={actual}
              rows={2}
              maxLength={1200}
              onChange={(e) => write(e.target.value)}
              placeholder="What happened, or what blocked the test?"
            />
          </label>
          <div className="tags">
            {(["Passed", "Failed", "Blocked"] as const).map((v) => (
              <button
                key={v}
                data-state={v}
                disabled={!actual.trim()}
                onClick={() => log(v)}
              >
                Record {v.toLowerCase()}
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="judgeRule">
          Approval changed. This case is read-only. Start a new run after
          review.
        </p>
      )}
    </section>
  );
}
