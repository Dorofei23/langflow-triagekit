import { ClipboardCheck, Download, Undo2 } from "lucide-react";
import { download } from "./shared";
import { type Card, decide, issue, status, handoff } from "./review";
import "./review.css";

export function ReviewDesk({
  cards,
  current,
  setCurrent,
  replace,
  agents,
  manual,
  addSample,
}: {
  cards: Card[];
  current: number;
  setCurrent: (id: number) => void;
  replace: (card: Card) => void;
  agents: () => void;
  manual: () => void;
  addSample: () => void;
}) {
  const c = cards.find((x) => x.id === current) || cards[0];
  if (!c)
    return (
      <section className="card desk">
        <h3>
          <ClipboardCheck />
          No plans in review
        </h3>
        <p>
          Run the agent team and choose Review plan. Or open a sample where the
          judge missed an unsupported delay.
        </p>
        <div className="tags">
          <button className="primary" onClick={addSample}>
            Open sample
          </button>
          <button onClick={agents}>Go to Agents</button>
        </div>
      </section>
    );
  const locked = status(c) !== "Pending";
  const warning = issue(c);
  const changed =
    c.plan.steps !== c.original.steps || c.plan.check !== c.original.check;
  return (
    <div className="desk deskGrid">
      <aside>
        <section className="card">
          <div className="between">
            <h3>Review queue</h3>
            <span className="tag">{cards.length}</span>
          </div>
          <p>
            {cards.filter((x) => status(x) === "Approved").length} approved ·
            This tab only
          </p>
          {cards.map((x) => (
            <button
              key={x.id}
              className="deskItem"
              aria-pressed={x.id === c.id}
              onClick={() => setCurrent(x.id)}
            >
              <small>
                #{x.id} · {status(x)}
              </small>
              {x.report.slice(0, 115)}
            </button>
          ))}
          <button onClick={agents}>Go to Agents</button>
        </section>
        <section className="card">
          <h3>Original advice</h3>
          <p>
            {c.engine} · {c.route || "Custom"}
            {c.mark && " · Judge " + c.mark.score + "/6"}
          </p>
          <p>{c.feedback}</p>
          {c.source && (
            <details>
              <summary>Top excerpt</summary>
              <p>{c.source}</p>
            </details>
          )}
          <small>
            Model scores apply only to the original answer. Review your edits
            manually.
          </small>
        </section>
      </aside>
      <div>
        <section className="card">
          <div className="between">
            <h3>
              <ClipboardCheck />
              Plan #{c.id}
            </h3>
            <span className="tag">{status(c)}</span>
          </div>
          <p>{c.report}</p>
          {(["steps", "check"] as const).map((k) => (
            <label key={k}>
              {k === "steps" ? "Reproduction steps" : "Expected result"}
              <textarea
                rows={2}
                maxLength={1500}
                disabled={locked}
                value={c.plan[k]}
                onChange={(e) =>
                  replace({ ...c, plan: { ...c.plan, [k]: e.target.value } })
                }
              />
              {c.plan[k] !== c.original[k] && (
                <small>Original · {c.original[k]}</small>
              )}
            </label>
          ))}
          {changed && !locked && (
            <button onClick={() => replace({ ...c, plan: { ...c.original } })}>
              <Undo2 />
              Restore original
            </button>
          )}
          <p className={warning ? "judgeRule" : "deskOK"} role="status">
            {warning ||
              "Rule checks clear. Verify the steps and outcome manually."}
          </p>
          {locked ? (
            <>
              <p>{c.history.at(-1)?.note}</p>
              <div className="tags">
                {status(c) === "Approved" && (
                  <button
                    className="primary"
                    onClick={() =>
                      download("approved-" + c.id + ".md", handoff(c))
                    }
                  >
                    <Download />
                    Approved plan
                  </button>
                )}
                {status(c) === "Approved" && (
                  <button onClick={manual}>Continue to manual runs</button>
                )}
                <button onClick={() => replace(decide(c, "Reopened"))}>
                  Reopen review
                </button>
              </div>
            </>
          ) : (
            <>
              <label>
                Review note
                <input
                  maxLength={500}
                  placeholder="Explain your decision"
                  value={c.note}
                  onChange={(e) => replace({ ...c, note: e.target.value })}
                />
              </label>
              <div className="tags">
                <button
                  className="primary"
                  disabled={!!warning || !c.note.trim()}
                  onClick={() => replace(decide(c, "Approved"))}
                >
                  Approve for testing
                </button>
                <button
                  disabled={!c.note.trim()}
                  onClick={() => replace(decide(c, "Changes requested"))}
                >
                  Request changes
                </button>
              </div>
            </>
          )}
          <small>
            Approval records a human decision. No test runs or tickets are
            created.
          </small>
        </section>
        <section className="card">
          <div className="between">
            <h3>Decision history</h3>
            <button
              onClick={() =>
                download(
                  "review-" + c.id + ".json",
                  JSON.stringify(
                    { schema: "triagekit.review.v1", card: c },
                    null,
                    2,
                  ),
                )
              }
            >
              <Download />
              Review JSON
            </button>
          </div>
          {!c.history.length && (
            <p>No decisions yet. Export before refreshing this tab.</p>
          )}
          {c.history.map((x, i) => (
            <details key={i}>
              <summary>
                {x.decision} · {new Date(x.at).toLocaleString()}
              </summary>
              <p>{x.note}</p>
              <p>{x.plan.steps}</p>
              <p>{x.plan.check}</p>
            </details>
          ))}
        </section>
      </div>
    </div>
  );
}
