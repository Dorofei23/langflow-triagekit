import { Outcome } from "./outcome";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, ShoppingBag, Trash2 } from "lucide-react";
import type { Action } from "./localPlan";
import "./record.css";

export type Tape = { steps: Action[]; expected: string };
export function title(s: Action) {
  return s.kind === "reload"
    ? "Reload"
    : (s.kind === "click" ? "Click" : "Fill") + ' "' + s.label + '"';
}
export function Steps({
  tape,
  edit,
}: {
  tape: Tape;
  edit?: (v: Tape) => void;
}) {
  return (
    <div className="tape25">
      {tape.steps.map((s, i) => (
        <div className="item25" key={i}>
          <span>{i + 1}</span>
          <div>
            {title(s)}
            {edit && s.kind === "fill" && (
              <input
                type="text"
                aria-label={"Test value for " + s.label}
                placeholder="Enter synthetic test data"
                maxLength={120}
                value={s.value || ""}
                onChange={(e) =>
                  edit({
                    ...tape,
                    steps: tape.steps.map((step, j) =>
                      i === j ? { ...step, value: e.target.value } : step,
                    ),
                  })
                }
              />
            )}
          </div>
          {edit && (
            <button
              aria-label={"Remove step " + (i + 1)}
              onClick={() =>
                edit({ ...tape, steps: tape.steps.filter((_, j) => i !== j) })
              }
            >
              <Trash2 />
            </button>
          )}
        </div>
      ))}
      {edit ? (
        <label>
          Expected visible text
          <input
            value={tape.expected}
            maxLength={120}
            placeholder="Exact text after the last step"
            onChange={(e) => edit({ ...tape, expected: e.target.value })}
          />
        </label>
      ) : (
        tape.expected && (
          <div className="step24">
            <CheckCircle2 />
            Expect “{tape.expected}”
          </div>
        )
      )}
    </div>
  );
}
export function compile(tape: Tape) {
  if (
    !tape.steps.length ||
    !tape.expected.trim() ||
    tape.steps.some((s) => s.kind === "fill" && !s.value?.trim())
  )
    throw Error("Add test data, at least one action and the expected result.");
  if (
    [tape.expected, ...tape.steps.map((s) => s.value)].some(
      (v) => v && /["“”]/.test(v),
    )
  )
    throw Error("Use plain text without double quotes.");
  return [
    ...tape.steps.map(
      (s) => title(s) + (s.kind === "fill" ? ' with "' + s.value + '"' : ""),
    ),
    'Expect "' + tape.expected.trim() + '"',
  ].join(", ");
}

const count = (n: number) => n + " item" + (n === 1 ? "" : "s");
export function RecorderDemo({
  exit,
  save,
}: {
  exit: () => void;
  save: (text: string, name: string) => void;
}) {
  const [steps, update] = useState<Action[]>([]),
    [qty, setQty] = useState(0),
    [phase, state] = useState<"record" | "play" | "pass" | "fail">("record");
  const [expected, expectText] = useState("");
  const active = phase === "play",
    record = phase === "record";
  const cart = useRef<HTMLDivElement>(null);
  const timer = useRef<number[]>([]);
  useEffect(() => () => timer.current.forEach(clearTimeout), []);
  function perform(label: string) {
    setQty((q) => Math.max(0, q + (label === "Add to cart" ? 1 : -1)));
    if (record) update((prev) => [...prev, { kind: "click", label }]);
  }
  function play() {
    const result = count(qty);
    expectText(result);
    state("play");
    setQty(0);
    timer.current = steps.map((step, i) =>
      window.setTimeout(
        () => {
          const button = Array.from(
            cart.current?.querySelectorAll("button") || [],
          ).find((b) => b.textContent === step.label);
          button?.click();
        },
        (i + 1) * 500,
      ),
    );
    timer.current.push(
      window.setTimeout(
        () =>
          state(
            cart.current?.querySelector("strong")?.textContent === result
              ? "pass"
              : "fail",
          ),
        (steps.length + 1) * 500,
      ),
    );
  }
  const target = new URL("?demo=record", location.href).href;
  const source =
    'import { test, expect } from "@playwright/test";\n\ntest("Shopping bag quantity", async ({ page }) => {\n  await page.goto(' +
    JSON.stringify(target) +
    ");\n" +
    steps
      .map(
        (s) =>
          '  await page.getByRole("button", { name: ' +
          JSON.stringify(s.label) +
          ", exact: true }).click();",
      )
      .join("\n") +
    '\n  await expect(page.getByTestId("bag-count")).toHaveText(' +
    JSON.stringify(expected) +
    ");\n});\n";
  return (
    <section className="local24">
      <div className="between">
        <button onClick={exit}>Back to your app</button>
        <span className="kicker23">Sample store</span>
      </div>
      <h1>Record a test</h1>
      <p>
        Change the quantity below. Finish to replay your clicks from an empty
        bag and check the final count.
      </p>
      <article>
        <div className="shop25" ref={cart}>
          <span>
            <ShoppingBag />
          </span>
          <div>
            <b>Canvas tote</b>
            <strong data-testid="bag-count">{count(qty)}</strong>
          </div>
          <div
            className="actions"
            style={{ pointerEvents: active ? "none" : "auto" }}
          >
            {["Add to cart", "Remove"].map((s) => (
              <button
                key={s}
                className={s === "Remove" ? "" : "primary"}
                disabled={
                  (!active && (!record || steps.length >= 6)) ||
                  (s === "Remove" && !qty)
                }
                onClick={(e) => {
                  if (!active || !e.nativeEvent.isTrusted) perform(s);
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <div role="status" className="status25">
          {record
            ? "● Recording · " + steps.length + " / 6"
            : active
              ? "Replaying…"
              : phase === "pass"
                ? "✓ Replay passed"
                : "Replay failed"}
        </div>
        {!active && !record && (
          <Outcome
            state={phase === "pass" ? "ok" : "attention"}
            title="Final bag count"
            next={
              phase === "pass"
                ? "Export the test and run it with Playwright."
                : "Start over and review each click."
            }
          >
            Expected {expected} · Observed {count(qty)}
          </Outcome>
        )}
        <Steps
          tape={{
            steps,
            expected: record && steps.length ? count(qty) : expected,
          }}
        />
        <div className="actions">
          {record && (
            <button className="primary" disabled={!steps.length} onClick={play}>
              Finish & replay
            </button>
          )}
          {phase === "pass" && (
            <button
              className="primary"
              onClick={() => save(source, "bag.spec.js")}
            >
              <Download />
              Export test
            </button>
          )}
          {!active && steps.length > 0 && (
            <button
              onClick={() => {
                update([]);
                setQty(0);
                state("record");
                expectText("");
              }}
            >
              Start over
            </button>
          )}
        </div>
      </article>
    </section>
  );
}
