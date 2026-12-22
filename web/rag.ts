import type { Result } from "./shared";
export type Chunk = { name: string; loc: string; text: string };
export type Source = Chunk & { bm25: number; cosine?: number; score: number };
export const sample = "Save policy.md";
export const example = [
  {
    name: sample,
    loc: "§1",
    text: "AC-17 · Tapping Save twice on a slow connection must create exactly one record. Disable Save until the first request completes and show one confirmation within 3 seconds.",
  },
  {
    name: sample,
    loc: "§2",
    text: "AC-18 · After a timeout, retry with the original request identifier. Keep the pending draft visible.",
  },
  {
    name: sample,
    loc: "§3",
    text: "AC-19 · Exported invoices must include the currency and the billing date.",
  },
];
export async function library(chunks?: Chunk[]): Promise<Chunk[]> {
  return new Promise((resolve, reject) => {
    const db = indexedDB.open("triagekit-documents-v1", 1);
    db.onupgradeneeded = () => db.result.createObjectStore("library");
    db.onerror = () => reject(db.error);
    db.onsuccess = () => {
      const tx = db.result.transaction(
          "library",
          chunks ? "readwrite" : "readonly",
        ),
        s = tx.objectStore("library");
      if (chunks) s.put(chunks, "sources");
      const req = s.get("sources");
      tx.oncomplete = () => {
        db.result.close();
        resolve(req.result || []);
      };
      tx.onabort = () => {
        db.result.close();
        reject(tx.error);
      };
    };
  });
}
export async function parseFile(file: File) {
  if (file.size > 8 * 1024 * 1024 || file.name.length > 160)
    throw Error("Use a file up to 8 MB with a short name.");
  const chunks: Chunk[] = [];
  function add(raw: string, prefix: string) {
    const text = raw.replace(/\s+/g, " ").trim();
    for (let start = 0, n = 1; start < text.length; n++) {
      let end = Math.min(text.length, start + 420);
      if (end < text.length) {
        const space = text.lastIndexOf(" ", end);
        if (space > start + 300) end = space;
      }
      chunks.push({
        name: file.name,
        loc: prefix + (n > 1 ? "." + n : ""),
        text: text.slice(start, end),
      });
      if (chunks.length > 120)
        throw Error(
          "Split this file into smaller documents (120 passages maximum).",
        );
      if (end === text.length) break;
      start = end - 45;
    }
  }
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext === "pdf") {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = (
      await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
    ).default;
    const task = pdf.getDocument({
      data: await file.arrayBuffer(),
      useWorkerFetch: false,
      disableFontFace: true,
    });
    try {
      const doc = await task.promise;
      if (doc.numPages > 80) throw Error("Maximum 80 PDF pages.");
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        add(
          (await page.getTextContent()).items
            .map((x) => ("str" in x ? x.str : ""))
            .join(" "),
          "p. " + i,
        );
      }
    } finally {
      await task.destroy();
    }
  } else {
    const text = await file.text();
    if (ext === "json") {
      const data = JSON.parse(text),
        rows = Array.isArray(data) ? data : (data?.issues ?? [data]);
      if (!Array.isArray(rows)) throw Error("Expected an array of issues.");
      rows.forEach((x, i) => add(JSON.stringify(x), "item " + (i + 1)));
    } else if (ext === "csv") {
      const { default: csv } = await import("papaparse");
      const parsed = csv.parse<string[]>(text, { skipEmptyLines: true });
      if (parsed.errors.length)
        throw Error("Check CSV delimiters and quoting.");
      const [headers, ...rows] = parsed.data;
      rows.forEach((row, i) =>
        add(
          row.map((s, j) => headers[j] + " = " + s).join(" · "),
          "row " + (i + 2),
        ),
      );
    } else if (["md", "txt", "log"].includes(ext || "")) {
      text.split(/\r?\n\s*\r?\n/).forEach((x, i) => add(x, "§" + (i + 1)));
    } else throw Error("Unsupported document type.");
  }
  if (!chunks.length)
    throw Error("No readable text. Scanned PDFs need OCR first.");
  return chunks;
}
const stop = new Set(
  "the and for from this with that when after before was are had have into but при или после как это для что".split(
    " ",
  ),
);
function words(t: string) {
  return (t.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(
    (x) => x.length > 2 && !stop.has(x),
  );
}
const passageVectors = new WeakMap<Chunk, Float32Array>();
export async function retrieve(
  report: string,
  chunks: Chunk[],
  semantic: boolean,
  notify: (s: string) => void,
  signal: AbortSignal,
) {
  const docs = chunks.map((c) => words(c.text)),
    q = [...new Set(words(report))];
  const avg = docs.reduce((a, d) => a + d.length, 0) / docs.length || 1;
  const idf = q.map((t) =>
    Math.log(
      1 +
        (docs.length - docs.filter((d) => d.includes(t)).length + 0.5) /
          (docs.filter((d) => d.includes(t)).length + 0.5),
    ),
  );
  const vectors: number[] = [];
  if (semantic) {
    const { embed } = await import("./minilm");
    const query = await embed(report);
    for (const c of chunks) {
      signal.throwIfAborted();
      notify(
        "Indexing documents · " + (vectors.length + 1) + "/" + chunks.length,
      );
      const v = passageVectors.get(c) ?? (await embed(c.text));
      passageVectors.set(c, v);
      vectors.push(query.reduce((a, b, j) => a + b * v[j], 0));
    }
  }
  return docs
    .flatMap((d, i) => {
      let hits = 0,
        bm25 = 0;
      q.forEach((t, j) => {
        const f = d.filter((x) => x === t).length;
        if (f) {
          hits++;
          bm25 +=
            (idf[j] * f * 2.2) / (f + 1.2 * (0.25 + (0.75 * d.length) / avg));
        }
      });
      const cosine = vectors[i];
      if ((!hits || hits < Math.min(q.length, 2)) && !(cosine >= 0.53))
        return [];
      const score =
        bm25 / (1 + bm25) +
        Math.max(0, cosine || 0) +
        (hits / Math.max(q.length, 1)) * 0.3;
      return [{ ...chunks[i], score, bm25, cosine }];
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
export function cite(r: Result) {
  if (!r.sources?.length) return;
  r.draft +=
    "\n\n## Review against sources\n\n" +
    r.sources
      .map(
        (s, i) =>
          "[" + (i + 1) + "] " + s.name + " · " + s.loc + "\n> " + s.text,
      )
      .join("\n\n");
}

// This checks numeric literals only. It cannot verify the meaning of a sentence.
export function unsupportedNumbers(r: Result) {
  const numbers = (s: string) => s.match(/\d+(?:[.,]\d+)?/g) || [];
  const evidence = new Set(
    numbers(r.sources?.map((s) => s.text).join(" ") || ""),
  );
  return [
    ...new Set(numbers([r.book?.steps, r.book?.check, r.probe].join(" "))),
  ].filter((n) => !evidence.has(n));
}
