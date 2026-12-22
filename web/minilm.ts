import { Tokenizer } from "@huggingface/tokenizers";
import { InferenceSession, env, Tensor } from "onnxruntime-web/wasm";

async function asset(path: string) {
  const res = await fetch("./" + path);
  if (!res.ok) throw Error("Model file unavailable");
  return res;
}
async function load() {
  env.wasm.numThreads = 1;
  env.wasm.wasmPaths = {
    wasm: new URL("ort-wasm-simd-threaded.wasm", document.baseURI).href,
  };
  const [model, json, vectors] = await Promise.all([
    asset("model.onnx").then((r) => r.arrayBuffer()),
    asset("tokenizer.json").then((r) => r.json()),
    asset("vectors.bin").then((r) => r.arrayBuffer()),
  ]);
  return {
    session: await InferenceSession.create(new Uint8Array(model), {
      executionProviders: ["wasm"],
    }),
    tokenizer: new Tokenizer(json, {}),
    vectors: new Float32Array(vectors),
  };
}
let ready: ReturnType<typeof load> | undefined;
export async function find(
  text: string,
  issues: { id: string; route: string; title: string }[],
) {
  try {
    const query = await embed(text);
    const { vectors } = await (ready ??= load());
    const size = query.length;
    const score = (i: number) =>
      query.reduce((sum, x, j) => sum + x * vectors[i * size + j], 0);
    return issues
      .map((issue, i) => ({
        ...issue,
        score: +Math.max(score(i), score(i + issues.length)).toFixed(3),
      }))
      .filter((x) => x.score >= 0.32)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  } catch (error) {
    console.error(error);
    ready = undefined;
    throw Error(
      "MiniLM could not load. Disable semantic search to continue in lightweight mode.",
    );
  }
}

export async function embed(text: string) {
  const { session, tokenizer } = await (ready ??= load());
  const ids = tokenizer.encode(text).ids;
  if (ids.length > 128) ids.splice(127, ids.length - 128);
  const tensor = (a: number[]) =>
    new Tensor("int64", BigInt64Array.from(a, BigInt), [1, a.length]);
  const output = await session.run({
    input_ids: tensor(ids),
    attention_mask: tensor(ids.map(() => 1)),
    token_type_ids: tensor(ids.map(() => 0)),
  });
  const hidden = output[session.outputNames[0]].data as Float32Array;
  const size = hidden.length / ids.length;
  const query = new Float32Array(size);
  hidden.forEach((v, i) => (query[i % size] += v));
  const norm = Math.hypot(...query) || 1;

  return query.map((v) => v / norm);
}
