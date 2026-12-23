export type Layout = "classic" | "updated" | "ambiguous";
export type Control = { id: string; role: string; name: string };
export type Binding = Control & {
  key: string;
  method: "matched" | "healed" | "confirmed";
};
// Domain vocabulary is deliberately independent of the fixture's replacement IDs.
const names: Record<string, string[]> = {
  save: ["Save", "Save note", "Store note"],
  scroll: ["Jump to row 40", "Go to row 40"],
  open: ["Open note 40", "Read note 40"],
  back: ["Back to list", "Return to list"],
  publish: ["Edit from another session", "Publish update"],
  resume: ["Resume", "Resume notes"],
  launch: ["Open fieldnotes://note/42", "View note 42"],
  restart: ["Restart editor", "Relaunch editor"],
  connect: ["Reconnect", "Go online"],
  keyboard: ["Note", "Note title"],
};
export function candidates(route: string, key: string, controls: Control[]) {
  const role = key === "keyboard" ? "textbox" : "button";
  const labels =
    route === "QUEUE-06" && key === "save"
      ? ["Save offline", "Queue draft"]
      : Object.hasOwn(names, key)
        ? names[key]
        : [];
  const eligible = controls.filter(
    (c) =>
      c.role === role &&
      /^[a-z][a-z0-9-]{0,63}$/.test(c.id) &&
      labels.some(
        (s) =>
          s.toLowerCase() === c.name.trim().replace(/\s+/g, " ").toLowerCase(),
      ) &&
      controls.filter((t) => t.id === c.id).length === 1,
  );
  const exact = eligible.filter((c) => c.id === key);
  return exact.length ? exact : eligible;
}
export function bind(
  route: string,
  key: string,
  controls: Control[],
  choice?: string,
): Binding {
  const options = candidates(route, key, controls);
  if (!options.length) throw Error("No safe match for " + key);
  const item = choice
    ? options.find((c) => c.id === choice)
    : options.length === 1
      ? options[0]
      : undefined;
  if (!item) throw Error("Confirmation required for " + key);
  return {
    ...item,
    key,
    method:
      options.length > 1 ? "confirmed" : item.id === key ? "matched" : "healed",
  };
}
