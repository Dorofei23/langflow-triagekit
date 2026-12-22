export async function prepare(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 8_000_000
  )
    throw Error("Choose a PNG, JPEG or WebP image up to 8 MB.");
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.86);
}
export async function readImage(image: string, progress: (s: string) => void) {
  const { createWorker } = await import("tesseract.js");
  const root = new URL("./", document.baseURI).href;
  const worker = await createWorker(["eng", "rus"], 1, {
    workerPath: root + "worker.min.js",
    corePath: root + "tesseract-core-lstm.wasm.js",
    langPath: root,
    logger: (m) => {
      if (m.status === "recognizing text")
        progress("Reading screenshot · " + Math.round(m.progress * 100) + "%");
    },
  });
  try {
    return (await worker.recognize(image)).data.text.trim().slice(0, 900);
  } finally {
    await worker.terminate();
  }
}
