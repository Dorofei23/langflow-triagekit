import { useRef, useState } from "react";
import { BookOpen, X, ArrowUpRight } from "lucide-react";
import { filterGuides } from "./docs26";
export { Docs } from "./docs26";
import "./start.css";

export function Help() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, search] = useState("");
  const visible = filterGuides(query);
  return (
    <>
      <button
        className="guide26"
        aria-label="Help"
        title="Help"
        onClick={() => dialog.current?.showModal()}
      >
        <BookOpen />
        <span>Help</span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="help-title"
        className="help26"
        onClose={() => search("")}
      >
        <div className="between">
          <h2 id="help-title">How do I…?</h2>
          <button
            aria-label="Close help"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <div className="actions">
          <a href="?demo=docs" target="_blank" rel="noreferrer">
            Documentation <ArrowUpRight />
          </a>
          <a href="?demo=new" target="_blank" rel="noreferrer">
            What's new <ArrowUpRight />
          </a>
        </div>
        <input
          autoFocus
          type="search"
          aria-label="Search guides"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="Search for recording, screenshots, GitHub…"
        />
        {!visible.length && <p>No matching guides. Try “record” or “plan”.</p>}
        {Array.from(new Set(visible.map((row) => row[0]))).map((group) => (
          <section key={group}>
            <h3>{group}</h3>
            {visible
              .filter((row) => row[0] === group)
              .map(([, title, body, , demo, slug]) => (
                <details key={title}>
                  <summary>{title}</summary>
                  <p>{body}</p>
                  <div className="actions">
                    <a
                      href={demo ? "?demo=" + demo : "./"}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open in new tab <ArrowUpRight />
                    </a>
                    <a
                      href={"?demo=docs#" + slug}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Full guide <ArrowUpRight />
                    </a>
                  </div>
                </details>
              ))}
          </section>
        ))}
      </dialog>
    </>
  );
}
