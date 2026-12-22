import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyzeBrowser } from "./web/browser.ts";
const catalog = readFileSync("pages/catalog.json");
globalThis.fetch = async (path, opts) => {
  if(path==="./workflow.json")return new Response(readFileSync("pages/workflow.json"));
  assert.equal(opts, undefined);
  return new Response(catalog);
};
for (const [report, id] of [
  ["Back resets scroll on Android", "NAV-01"],
  ["Stale data on resume", "SYNC-02"],
  ["Дважды нажал сохранить и создалось две записи", "SAVE-03"],
  ["My deep link opens the wrong tab", "LINK-04"],
  ["Клавиатура закрывает кнопку отправки", "INPUT-05"],
  ["My offline edits vanished", "QUEUE-06"],
  ["It froze", null],
  ["Resolved: save twice created duplicates", null],
  ["Keyboard covers save and on resume the data is stale", null],
]) {
  const r = await analyzeBrowser(report, false);
  assert.equal(r.book?.id ?? null, id, report);
  if (id) assert.ok(r.test.code.includes(id));
  else assert.equal(r.test, null);
}
