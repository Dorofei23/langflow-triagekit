import { copyFileSync as copy, readFileSync, writeFileSync } from "node:fs";
const dir = process.argv[2] + "/";
for (const lang of ["eng", "rus"])
  copy(
    "node_modules/@tesseract.js-data/" +
      lang +
      "/4.0.0_best_int/" +
      lang +
      ".traineddata.gz",
    dir + lang + ".traineddata.gz",
  );
copy("node_modules/tesseract.js/dist/worker.min.js", dir + "worker.min.js");
copy(
  "node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js",
  dir + "tesseract-core-lstm.wasm.js",
);
copy("evaluation/results.json", dir + "results.json");
copy("web/catalog.json", dir + "catalog.json");
const { nodes, edges } = JSON.parse(readFileSync("Studio.json")).data;
let node = nodes.find((n) => n.id.startsWith("ChatInput-"));
const operations = [];
while (!node.id.startsWith("ChatOutput-")) {
  node = nodes.find(
    (n) => n.id === edges.find((e) => e.source === node.id)?.target,
  );
  if (node.data.node.template.operation)
    operations.push(node.data.node.template.operation.value);
  if (operations.length > nodes.length) throw Error("Cycle in Studio graph");
}
if (operations.length !== 6) throw Error("Invalid Studio graph");
writeFileSync(dir + "workflow.json", JSON.stringify(operations));

const { version } = JSON.parse(readFileSync("package.json"));
const html = dir + "index.html";
writeFileSync(
  html,
  readFileSync(html, "utf8").replace(
    "<title>TriageKit ·",
    "<title>TriageKit " + version + " ·",
  ),
);
