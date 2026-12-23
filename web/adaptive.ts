import type { Result, Run } from "./shared";
import { review, type Plan } from "./team.ts";
import { cite } from "./rag.ts";
import { missingDetail } from "./browser.ts";

export type Followup = {
  action: string;
  actual: string;
  expected: string;
  platform: string;
};
export type Version = { result: Result; label: string };
export const paymentExample = "After the update, payment sometimes fails.";
export const isPayment = (s: string) =>
  /\b(payment|pay|checkout|paying)\b|оплат|плат[её]ж/i.test(s);
export function blocked(r: Result) {
  return (
    !r.book &&
    /negation|resolved|multiple (issues|candidates)|unavailable|review the evidence/i.test(
      r.draft.split("\n")[0],
    )
  );
}
export function questions(report: string) {
  const ru = /[а-яё]/i.test(report),
    payment = isPayment(report);
  const platform =
    report.match(/\b(?:iOS|Android|iPhone|iPad)\b|андроид/iu)?.[0] || "";
  const parts = report.split(
    /\bexpected(?: result)?\s*[:—-]|ожида(?:лось|емый результат|ю)\s*[:—-]/i,
  );
  const details = parts[0];
  const action = payment
    ? ru
      ? "Повторить оплату в тестовой среде"
      : "Attempt payment in a test environment"
    : details
        .match(/(?:when I |after I |когда я )([^,.!?\n]{4,160})/i)?.[1]
        ?.trim() || "";
  const actual =
    /crash|spinner|hangs|stuck|freez|ошибк|завис|вылет|бесконечн/i.test(details)
      ? details.trim()
      : "";
  const expected = parts[1]?.trim() || "";
  return { ru, payment, fields: { platform, action, actual, expected } };
}
export function canSuggestSearch(report: string, r: Result) {
  return (
    !r.book &&
    !blocked(r) &&
    !missingDetail(report) &&
    report.trim().split(/\s+/).length >= 4 &&
    !isPayment(report)
  );
}
export function guidedPlan(report: string, f: Followup) {
  const ru = /[а-яё]/i.test(report);
  const platform =
    f.platform && f.platform !== "Not sure" && f.platform !== "Не знаю"
      ? f.platform + " · "
      : "";
  const steps =
    platform +
    f.action.trim() +
    (ru
      ? " · Проверить, повторяется ли симптом: "
      : " · Check for recurrence of: ") +
    f.actual.trim().replace(/([^.!?])$/, "$1.");
  const check = f.expected.trim();
  if (
    !f.actual.trim() ||
    !f.action.trim() ||
    !check ||
    check.toLowerCase() === f.actual.trim().toLowerCase()
  )
    throw Error("Describe a distinct expected result.");
  return {
    steps,
    check: check.replace(/([^.!?])$/, "$1."),
    title: isPayment(report)
      ? ru
        ? "Проверка оплаты"
        : "Payment regression"
      : ru
        ? "Проверка по описанию"
        : "Reported behavior",
  };
}
export function describe(report: string, f: Followup) {
  const labels = /[а-яё]/i.test(report)
    ? ["Платформа", "Действие", "Наблюдение", "Ожидание"]
    : ["Platform", "Action", "Observed", "Expected"];
  return [
    report,
    ...[f.platform, f.action, f.actual, f.expected]
      .map((s, i) => (s && s !== report ? labels[i] + " · " + s.trim() : ""))
      .filter(Boolean),
  ].join("\n");
}
export function withPlan(r: Result, plan: Plan, mode: string, title?: string) {
  const book = {
    id: title ? "CUSTOM" : r.book!.id,
    title: title || r.book!.title,
    steps: plan.steps,
    check: plan.check,
    evidence: [title ? "User-provided details" : "Revised proposal"],
  };
  const next: Result = {
    ...r,
    book,
    mode,
    probe: undefined,
    test: title ? null : r.test,
    draft: [
      "## " + book.title,
      "**Reproduce** " + plan.steps,
      "**Regression check** " + plan.check,
      "Draft for human review · " + mode,
    ].join("\n\n"),
  };
  cite(next);
  return next;
}
export function confidence(run: Run) {
  const { book, sources, mode } = run.result;
  if (!book)
    return {
      label: "Insufficient information",
      reason: blocked(run.result)
        ? "The report is ambiguous, resolved or needs rechecking. Describe one current failure."
        : "No verified plan matches this report yet. Add the trigger and expected outcome.",
    };
  const warning = review(
    book,
    run.report.slice(0, 700) + " " + (sources?.[0]?.text.slice(0, 280) || ""),
    book.id,
  );
  const exact =
    book.evidence.length >= 2 &&
    book.evidence.every(
      (t) => t && run.report.toLowerCase().includes(t.toLowerCase()),
    ) &&
    !/semantic match/i.test(book.evidence[0]);
  const strong =
    !warning &&
    exact &&
    book.id !== "CUSTOM" &&
    ["Browser", "Offline", "MiniLM + BM25"].includes(mode);
  const reason =
    warning ||
    (strong
      ? "The report matches both playbook clues (" +
        book.evidence.join(" · ") +
        "). Basic plan checks passed."
      : book.evidence[0] === "Semantic match"
        ? "A similar ticket suggested this plan. Confirm the steps match your issue."
        : "This proposal needs a human check against the reported behavior.");
  return {
    label: strong ? "Strong evidence" : "Needs verification",
    reason:
      reason +
      (sources?.length
        ? " Matched passages: " +
          sources.length +
          ". Check that they support the plan."
        : "") +
      " No device test has run.",
  };
}

export function localEdit(plan: Plan, request: string): Plan | null {
  const ru = /[а-яё]/i.test(request);
  let steps = plan.steps,
    check = plan.check;
  const ios = /\bios\b|айфон/i.test(request),
    android = /android|андроид/i.test(request);
  if (ios && android) return null;
  if (/\b(don't|without|remove|not)\b|(?:^|\s)(не|без|убери)\s/i.test(request))
    return null;
  if (ios || android)
    steps =
      (ios ? "iOS" : "Android") +
      " · " +
      steps.replace(/^(iOS|Android) · /, "");
  if (/slow|unstable|flaky|слаб|нестабил|медленн/i.test(request)) {
    steps = steps.replace(/Delay the response by [\d.]+ seconds and /i, "");
    steps =
      (ru
        ? "Имитируйте нестабильное соединение. "
        : "Simulate an unstable connection. ") + steps;
    check += ru
      ? " После восстановления сети проверьте состояние ещё раз."
      : " Recheck the state after connectivity returns.";
  }
  if (/negative|негатив|ошибоч/i.test(request)) {
    steps += ru
      ? " Повторите действие с отклонённым запросом."
      : " Repeat with a rejected request.";
    check += ru
      ? " При отказе не должно быть ложного подтверждения успеха."
      : " On rejection, no false success confirmation appears.";
  }
  if (/edge[ -]?case|граничн|краевн/i.test(request)) {
    steps += ru
      ? " Сверните и снова откройте приложение во время действия."
      : " Background and resume the app during the action.";
    check += ru
      ? " Состояние после возврата должно оставаться согласованным."
      : " State must remain consistent after resuming.";
  }
  return steps !== plan.steps || check !== plan.check ? { steps, check } : null;
}
export function revise(run: Run, result: Result, label: string) {
  const versions = [
    ...(run.versions || [{ result: run.result, label: "Original" }]),
    { result, label },
  ];
  return { ...run, result, versions, cursor: versions.length - 1 };
}
export function restore(run: Run, cursor: number) {
  const version = run.versions?.[cursor];
  if (!version) throw Error("Unknown revision");
  return { ...run, result: version.result, cursor };
}
