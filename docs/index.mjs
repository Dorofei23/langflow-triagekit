import { readFileSync, writeFileSync } from "node:fs";
const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const guides = JSON.parse(read("../web/guides.json"));
let index =
  "# TriageKit user guide\n\nStart with a task. The sample store and test planner work in your browser. Testing your own website requires Chrome and Local Runner.\n";
let previous;
const seen = new Set();
for (const [
  group,
  title,
  body,
  path,
  demo,
  slug,
  steps,
  example,
  gif,
] of guides) {
  if (!slug || seen.has(slug) || !steps || !example)
    throw Error("Invalid guide " + slug);
  seen.add(slug);
  if (gif)
    readFileSync(
      new URL("../web/public/guides/" + gif + ".gif", import.meta.url),
    );
  const [file, anchor] = path.split("#");
  const content = read(file);
  if (
    anchor &&
    !content.split("\n").some(
      (line) =>
        line
          .replace(/^#+ /, "")
          .toLowerCase()
          .replace(/[^a-z0-9 -]/g, "")
          .replaceAll(" ", "-") === anchor,
    )
  )
    throw Error("Missing section in " + path);
  if (previous !== group) {
    index += "\n## " + group + "\n";
    previous = group;
  }
  const url =
    "https://dorofei23.github.io/langflow-triagekit/" +
    (demo ? "?demo=" + demo : "");
  index +=
    "\n### " +
    title +
    "\n\n" +
    body +
    "\n\n" +
    steps
      .split("|")
      .map((step, i) => i + 1 + ". " + step)
      .join("\n") +
    "\n\n" +
    example +
    "\n\n[Read online](https://dorofei23.github.io/langflow-triagekit/?demo=docs#" +
    slug +
    ")" +
    (gif ? " · [Short GIF](../web/public/guides/" + gif + ".gif)" : "") +
    "\n\n[Open TriageKit](" +
    url +
    ") · [Full guide](" +
    path +
    ")\n";
}
index +=
  "\n---\n\nTo update this guide and the in-app Help together, edit [guides.json](../web/guides.json) and run `node docs/index.mjs`. Validate the links and generated text with `node docs/index.mjs --check`.\n";
if (process.argv.includes("--check")) {
  if (read("README.md") !== index)
    throw Error("Run node docs/index.mjs to update the user guide.");
} else writeFileSync(new URL("README.md", import.meta.url), index);
console.log(guides.length + " help topics checked");
