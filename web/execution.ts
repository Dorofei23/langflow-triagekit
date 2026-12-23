import type { Layout, Binding } from "./healing.ts";
export type Build = "buggy" | "fixed";
type Fixture = {
  title: string;
  steps: [string, string, string][];
  expected: string;
  failure: string;
};
export const fixtures: Record<string, Fixture> = {
  "SAVE-03": {
    title: "Duplicate submission",
    steps: [
      ["inspect", "Open note editor", "0 records"],
      ["save", "Double-click Save", ""],
    ],
    expected: "1 record",
    failure: "2 records",
  },
  "NAV-01": {
    title: "List position",
    steps: [
      ["inspect", "Open reading list", "Row 1"],
      ["scroll", "Jump to row 40", "Row 40"],
      ["open", "Open note", "Reading note"],
      ["back", "Return to the list", ""],
    ],
    expected: "Row 40",
    failure: "Row 1",
  },
  "SYNC-02": {
    title: "Stale data",
    steps: [
      ["inspect", "Read shared note", "Original"],
      ["publish", "Publish an edit", "Paused"],
      ["resume", "Resume the app", ""],
    ],
    expected: "Updated",
    failure: "Original",
  },
  "LINK-04": {
    title: "Deep link",
    steps: [
      ["inspect", "Start cold", "App closed"],
      ["launch", "Open note 42 from link", ""],
    ],
    expected: "Note 42",
    failure: "All notes",
  },
  "INPUT-05": {
    title: "Keyboard overlap",
    steps: [
      ["inspect", "Open editor", "Ready"],
      ["keyboard", "Tap input and test hit area", ""],
    ],
    expected: "Reachable",
    failure: "Covered",
  },
  "QUEUE-06": {
    title: "Offline changes",
    steps: [
      ["inspect", "Open offline draft", "Offline"],
      ["save", "Queue edit", "Pending"],
      ["restart", "Restart editor", "Offline"],
      ["connect", "Reconnect", ""],
    ],
    expected: "Meet at noon",
    failure: "No drafts",
  },
};
export function fixtureFor(id?: string) {
  return id && Object.hasOwn(fixtures, id) ? fixtures[id] : undefined;
}
export function verdict(f: Fixture, values: string[]) {
  if (
    values.length !== f.steps.length ||
    f.steps.some(([, , expected], i) => expected && values[i] !== expected)
  )
    return "Inconclusive";
  const last = values.at(-1);
  return last === f.expected
    ? "Not reproduced"
    : last === f.failure
      ? "Reproduced"
      : "Inconclusive";
}
export function target(id: string, build: Build, layout: Layout = "classic") {
  if (
    !["classic", "updated", "ambiguous"].includes(layout) ||
    (layout === "ambiguous" && id !== "SAVE-03") ||
    !fixtureFor(id) ||
    !["buggy", "fixed"].includes(build)
  )
    throw Error("Unknown sandbox");
  return "lab.html?route=" + id + "&build=" + build + "&layout=" + layout;
}
export function replay(
  id: string,
  build: Build,
  layout: Layout = "classic",
  bindings: Binding[] = [],
) {
  const f = fixtureFor(id)!;
  const lines = f.steps.map(([key, , state]) => {
    const binding = bindings.find((b) => b.key === key);
    if (layout !== "classic" && key !== "inspect" && !binding)
      throw Error("Incomplete execution");
    const action =
      key === "inspect"
        ? ""
        : (binding
            ? "  await expect(page.getByTestId(" +
              JSON.stringify(binding.id) +
              ")).toHaveAccessibleName(" +
              JSON.stringify(binding.name) +
              ");\n"
            : "") +
          "  await page.getByTestId(" +
          JSON.stringify(binding?.id || key) +
          ")." +
          (id === "SAVE-03" ? "dblclick" : "click") +
          "();\n";
    return (
      action +
      (key === "save" && id === "SAVE-03"
        ? '  await expect(page.getByTestId("observation")).toHaveAttribute("data-settled","true");\n'
        : "") +
      '  await expect(page.getByTestId("observation")).toHaveText(' +
      JSON.stringify(state || f.expected) +
      ");"
    );
  });
  return [
    'import { test, expect } from "@playwright/test";',
    "// Regression assertion. Build A should fail. Point BASE_URL at your own fixture directory.",
    'test("' + id + ' regression", async ({page}) => {',
    '  await page.goto(new URL("' +
      target(id, build, layout) +
      '", process.env.BASE_URL || "https://dorofei23.github.io/langflow-triagekit/").href);',
    ...lines,
    "});",
    "",
  ].join("\n");
}
