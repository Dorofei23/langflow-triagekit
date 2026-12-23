import { matrix, baseline } from "../web/ci.ts";
import { fixtureFor, verdict } from "../web/execution.ts";
export function evaluate(entry, log) {
  const { route, layout, build, expected } = entry;
  const fixture = fixtureFor(route);
  const problem = (reason) => ({
    ...entry,
    passed: false,
    actual: String(log?.frames?.at?.(-1)?.actual ?? "missing"),
    reason,
  });
  if (
    !log ||
    log.route !== route ||
    log.layout !== layout ||
    log.build !== build ||
    log.attempt !== 1
  )
    return problem("Missing or mismatched evidence");
  if (!Array.isArray(log.errors) || log.errors.length)
    return problem("Runner error");
  if (
    !Array.isArray(log.frames) ||
    log.frames.length !== fixture.steps.length ||
    !Array.isArray(log.bindings) ||
    log.bindings.length !== fixture.steps.length - 1
  )
    return problem("Incomplete run");
  if (
    !fixture.steps.every(
      ([key, step], i) =>
        log.frames[i]?.step === step &&
        (!i ||
          (log.bindings[i - 1]?.key === key &&
            log.bindings[i - 1]?.method ===
              (layout === "updated" ? "healed" : "matched"))),
    )
  )
    return problem("Unexpected actions or locator resolution");
  const actual = log.frames.at(-1).actual;
  const outcome = build === "fixed" ? "Not reproduced" : "Reproduced";
  if (
    actual !== expected ||
    log.expected !== baseline[route][1] ||
    log.outcome !== outcome ||
    verdict(
      fixture,
      log.frames.map((f) => f.actual),
    ) !== outcome
  )
    return problem("Observation or verdict mismatch");
  return { ...entry, actual, passed: true };
}
export function summary(rows) {
  const n = rows.filter((r) => r.passed).length;
  return [
    "## Fieldnotes regression · " + n + "/" + matrix.length,
    "",
    "A must reproduce each known bug. B must satisfy the corrected behavior.",
    "",
    "| Scenario | UI | Build | Expected | Observed | Result |",
    "|---|---|---|---|---|---|",
    ...rows.map(
      (r) =>
        "| " +
        [
          r.route,
          r.layout,
          r.build,
          r.expected,
          r.actual.replace(/[^a-zA-Z0-9 ]/g, " ").slice(0, 60),
          r.passed ? "Pass" : r.reason,
        ].join(" | ") +
        " |",
    ),
    "",
  ].join("\n");
}
function escapeXml(s) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
export function junit(rows) {
  return (
    '<testsuite name="Fieldnotes" tests="' +
    rows.length +
    '" failures="' +
    rows.filter((r) => !r.passed).length +
    '">\n' +
    rows
      .map(
        (r) =>
          '<testcase classname="' +
          r.route +
          '" name="' +
          r.layout +
          "-" +
          r.build +
          '">' +
          (r.passed ? "" : '<failure message="' + escapeXml(r.reason) + '"/>') +
          "</testcase>",
      )
      .join("\n") +
    "\n</testsuite>\n"
  );
}
