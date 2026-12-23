import { CheckCircle2, AlertCircle, ClipboardList } from "lucide-react";
import type { ReactNode } from "react";

export function Outcome({
  state,
  title,
  children,
  next,
}: {
  state: "ok" | "attention" | "draft";
  title: string;
  children: ReactNode;
  next: string;
}) {
  const Icon =
    state === "ok"
      ? CheckCircle2
      : state === "draft"
        ? ClipboardList
        : AlertCircle;
  return (
    <section aria-label="Result summary" className={"outcome26 " + state}>
      <Icon />
      <div>
        <b>{title}</b>
        <div>{children}</div>
        <small>
          <strong>Next</strong> {next}
        </small>
      </div>
    </section>
  );
}
