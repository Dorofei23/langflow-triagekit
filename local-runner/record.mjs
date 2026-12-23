import { validate } from "./browser.mjs";

// Installed only in the new, explicitly started recording tab, after any login.
function toolbar(origin) {
  if (window !== top || location.origin !== origin || window.__tkInstalled)
    return;
  window.__tkInstalled = true;
  function start() {
    const host = document.createElement("aside");
    host.setAttribute("aria-label", "TriageKit recorder");
    host.style.cssText =
      "position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:2147483647;width:max-content;max-width:95vw";
    const root = host.attachShadow({ mode: "open" });
    const bar = document.createElement("div");
    bar.style.cssText =
      "font:13px system-ui;color:white;background:#1d1934;display:flex;flex-wrap:wrap;align-items:center;gap:8px;border-radius:14px;padding:9px 12px;box-shadow:0 5px 30px #0004";
    const status = document.createElement("span");
    status.textContent = "🔴 Recording";
    status.setAttribute("role", "status");
    bar.append(status);
    let picking = false;
    function send(kind, label) {
      void window
        .__tkAction({ kind, label })
        .then((message) => {
          status.textContent = message;
        })
        .catch(() => {
          status.textContent = "Paused";
        });
    }
    function button(text, fn) {
      const el = document.createElement("button");
      el.textContent = text;
      el.type = "button";
      el.style.cssText =
        "font:600 13px system-ui;background:#f3f0ff;color:#322282;border:0;border-radius:8px;padding:9px;cursor:pointer";
      el.onclick = (e) => {
        if (e.isTrusted) fn();
      };
      bar.append(el);
      return el;
    }
    const picker = button("Pick result", () => {
      picking = !picking;
      picker.textContent = picking ? "Cancel pick" : "Pick result";
      status.textContent = picking ? "Select visible text" : "🔴 Recording";
    });
    button("Finish", () => send("finish"));
    button("Discard", () => send("discard"));
    root.append(bar);
    document.documentElement.append(host);
    const name = (el) =>
      (
        el.getAttribute("aria-label") ||
        el
          .getAttribute("aria-labelledby")
          ?.split(/\s+/)
          .map((id) => document.getElementById(id)?.innerText)
          .join(" ") ||
        el.labels?.[0]?.innerText ||
        el.innerText ||
        ""
      )
        .replace(/\s+/g, " ")
        .trim();
    const skip = (el) =>
      el.closest(
        'input[type=password], [contenteditable], [autocomplete*="password"], [autocomplete^="cc-"],[autocomplete="one-time-code"]',
      );
    window.addEventListener(
      "click",
      (e) => {
        const el = e.target;
        if (!e.isTrusted || !(el instanceof Element) || el === host) return;
        if (picking) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (
            skip(el) ||
            el.closest("input,textarea,select,form:has(input[type=password])")
          ) {
            status.textContent = "Select a non-sensitive result";
            return;
          }
          const text = el.innerText?.trim().replace(/\s+/g, " ");
          if (!text || text.length > 120) {
            status.textContent = "Pick a short text label";
            return;
          }
          picking = false;
          picker.textContent = "Pick result";
          send("expect", text);
          return;
        }
        const control = el.closest(
          "button,a[href],[role=button],[role=link],[role=tab],[role=menuitem],[role=checkbox],input[type=checkbox]",
        );
        if (!control || skip(control)) return;
        send("click", name(control));
      },
      true,
    );
    // Record the field name on commit. Never read its value, key events or clipboard.
    window.addEventListener(
      "change",
      (e) => {
        const el = e.target;
        if (
          !e.isTrusted ||
          !(el instanceof Element) ||
          skip(el) ||
          !el.matches(
            "textarea,input:not([type]),input[type=text],input[type=search]",
          ) ||
          /pass|token|secret|otp|credit|card|pin|парол/i.test(
            [el.id, el.name, el.autocomplete, name(el)].join(" "),
          )
        )
          return;
        send("fill", name(el));
      },
      true,
    );
    if (performance.getEntriesByType("navigation")[0]?.type === "reload")
      send("reload");
    else send("ready");
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
}

export async function record(page, plan, emit, check) {
  const origin = new URL(plan.url).origin;
  const steps = [];
  let expected = "",
    closed = false;
  const { promise, resolve, reject } = Promise.withResolvers();
  // Observe cancellation even if the tab closes during installation.
  void promise.catch(() => {});
  const stop = () => reject(Error("Recording window closed. No test was run."));
  page.once("close", stop);
  await page.exposeBinding("__tkAction", ({ frame }, event) => {
    if (
      closed ||
      frame !== page.mainFrame() ||
      new URL(frame.url()).origin !== origin
    )
      return "Inactive";
    try {
      check();
    } catch (error) {
      reject(error);
      return "Blocked";
    }
    const kind = event?.kind,
      label = event?.label;
    if (kind === "discard") {
      closed = true;
      reject(Error("Recording discarded."));
      return "Discarded";
    }
    if (kind === "finish") {
      if (!steps.length) return "Record an action first";
      closed = true;
      resolve({ steps, expected });
      return "Finished";
    }
    if (kind !== "ready") {
      if (kind !== "expect") expected = "";
      if (
        kind !== "reload" &&
        (typeof label !== "string" ||
          !label.trim() ||
          label.length > 120 ||
          /["“”\x00-\x1f]/.test(label))
      )
        return "Unsupported label · check steps";
      if (kind === "expect") expected = label;
      else {
        if (steps.length === 6) return "Limit reached · finish now";
        try {
          const clean = validate(
            {
              ...plan,
              steps: [{ kind, label, value: "test" }],
              expected: "sample",
            },
            origin,
            false,
          ).steps[0];
          delete clean.value;
          steps.push(clean);
          expected = "";
        } catch {
          return "Unsupported action · check steps";
        }
      }
    }
    emit({ recording: { steps: [...steps], expected } });
    return "🔴 " + steps.length + "/6" + (expected ? " · Result selected" : "");
  });
  await page.addInitScript(toolbar, origin);
  await page.evaluate(toolbar, origin);
  try {
    return await promise;
  } finally {
    closed = true;
    page.off("close", stop);
  }
}
