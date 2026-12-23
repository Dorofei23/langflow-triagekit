import { Help } from "./help";
import { useRef, useEffect, useState } from "react";
import {
  ArrowUpRight,
  Activity,
  BookOpen,
  Boxes,
  ChartNoAxesCombined,
  ChevronDown,
  ClipboardCheck,
  Layers,
  Moon,
  Sun,
  Users,
  Waypoints,
  Bug,
  ListChecks,
  Sparkles,
} from "lucide-react";
import { version } from "../package.json";
import { repo } from "./workspace";

export const sections = [
  "Workspace",
  "Workflow",
  "Knowledge base",
  "Evaluations",
  "Architecture",
  "Agents",
  "Observability",
  "Review",
  "History",
  "Home",
];
export function Navigation({
  page,
  go,
  dark,
  theme,
  locked,
  busy,
}: {
  page: number;
  go: (i: number) => void;
  dark: boolean;
  theme: (v: boolean) => void;
  locked: boolean;
  busy: boolean;
}) {
  const [open, toggle] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function dismiss(e: Event) {
      if (!menu.current?.contains(e.target as Node)) toggle(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        toggle(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  function visit(i: number) {
    toggle(false);
    go(i);
    window.scrollTo(0, 0);
  }
  function item(i: number) {
    const Icon = [
      null,
      Waypoints,
      BookOpen,
      Activity,
      Boxes,
      Users,
      ChartNoAxesCombined,
      ClipboardCheck,
      null,
    ][i];
    return (
      <button
        key={i}
        disabled={locked || (i === 5 && busy)}
        aria-pressed={page === i}
        onClick={() => visit(i)}
      >
        {Icon && <Icon />}
        {sections[i]}
      </button>
    );
  }
  return (
    <header className="shell">
      <nav>
        <button className="logo" onClick={() => visit(9)} disabled={locked}>
          <i>
            <Layers />
          </i>
          TriageKit <sup>{version}</sup>
        </button>
        <div className="mainNav">
          {item(9)}
          {item(8)}
          <div className="tools">
            <Help />
          </div>
          <div ref={menu} className="moreWrap">
            <button
              ref={trigger}
              disabled={locked}
              aria-expanded={open}
              aria-controls="more-tools"
              aria-pressed={page > 0 && page < 8}
              onClick={() => toggle(!open)}
            >
              More <ChevronDown />
            </button>
            {open && (
              <div id="more-tools" className="moreMenu">
                <div className="label">Test planning</div>
                {item(0)}
                {item(7)}
                {item(2)}
                {item(5)}
                <div className="label">AI Lab</div>
                {item(6)}
                {item(3)}
                {item(1)}
                {item(4)}
                <div className="label">Resources</div>
                <a href="?demo=docs" target="_blank" rel="noreferrer">
                  Documentation <ArrowUpRight />
                </a>
                <a href="?demo=new" target="_blank" rel="noreferrer">
                  What's new <ArrowUpRight />
                </a>
                <a href={repo}>
                  GitHub <ArrowUpRight />
                </a>
              </div>
            )}
          </div>
        </div>
        <div className="tools">
          <button aria-label="Toggle theme" onClick={() => theme(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
      </nav>
    </header>
  );
}
export function Hero() {
  return (
    <div className="welcome">
      <div className="kicker23">
        <span />
        Workspace
      </div>
      <h1>Describe the bug</h1>
      <p>Tell us what you did, what went wrong and what you expected.</p>
    </div>
  );
}
