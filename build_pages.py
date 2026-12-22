"""Package only public fixtures and model assets for the standalone web build."""

import json
import shutil
from pathlib import Path

from detox import generate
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
