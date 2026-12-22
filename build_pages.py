"""Package only public fixtures and model assets for the standalone web build."""

import json
import shutil
from pathlib import Path

from detox import generate
from fetch_model import digest
from vectors import Index

target = Path("pages")
index = Index()
books = []
for code, title, trigger, symptom, steps, check in index.books:
    book = dict(
        id=code, title=title, trigger=trigger, symptom=symptom, steps=steps, check=check
    )
    books.append(dict(**book, test=generate(book, "")))
issues = [
    dict(id=key, title=title, route=index.routes[key]) for key, title in index.items
]
(target / "catalog.json").write_text(json.dumps(dict(books=books, issues=issues)))
index.matrix.astype("<f4").tofile(target / "vectors.bin")
for name in ("model.onnx", "tokenizer.json"):
    shutil.copyfile(Path(".cache") / name, target / name)
wasm = "ort-wasm-simd-threaded.wasm"
shutil.copyfile(Path("node_modules/onnxruntime-web/dist") / wasm, target / wasm)
shutil.copyfile("docs/third-party.txt", target / "third-party.txt")

if json.loads(Path("web/catalog.json").read_text()) != dict(books=books, issues=issues):
    raise ValueError("Refresh web/catalog.json from pages/catalog.json")
shutil.copyfile(
    "node_modules/@wllama/wllama/esm/wasm/wllama.wasm", target / "wllama.wasm"
)
qwen = Path(".cache/qwen.gguf")
if not qwen.exists():
    import subprocess

    subprocess.run(
        [
            "curl",
            "-fsSL",
            "--retry",
            "3",
            "--max-time",
            "600",
            "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf",
            "-o",
            str(qwen),
        ],
        check=True,
    )
if digest(qwen) != "74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db":
    raise ValueError("Invalid Qwen weights")
parts = []
with qwen.open("rb") as f:
    while block := f.read(16 * 1024 * 1024):
        name = f"qwen-74a4da8c-{len(parts)}.bin"
        (target / name).write_bytes(block)
        parts.append(name)
(target / "model.json").write_text(json.dumps(parts))

shutil.copyfile("docs/playground.png", target / "playground.png")
