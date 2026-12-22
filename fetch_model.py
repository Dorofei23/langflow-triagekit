"""Download fixed model artifacts once, independently of report processing."""

import hashlib
import os
from pathlib import Path
import subprocess

BASE = "https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/resolve/2c4055b12046f11709e9df2c122e59ffbdc2f900/"
FILES = {
    "model.onnx": (
        "onnx/model_quantized.onnx",
        "66fc00f5f29afcaff34092e1bdd20008ca3918265a82fb9695a551e510cc4ebc",
    ),
    "tokenizer.json": (
        "tokenizer.json",
        "b60b6b43406a48bf3638526314f3d232d97058bc93472ff2de930d43686fa441",
    ),
}


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def ensure_model(path, upstream, expected):
    if path.exists() and digest(path) == expected:
        return
    temp = path.with_suffix(".part")
    mirror = "https://github.com/Dorofei23/langflow-triagekit/releases/download/models-v1/"
    for url in (mirror + path.name, upstream):
        result = subprocess.run([
            "curl", "-fsSL", "--retry", "3", "--max-time", "600",
            url, "-o", str(temp),
        ])
        if result.returncode == 0 and digest(temp) == expected:
            os.replace(temp, path)
            return
    raise RuntimeError(f"Could not download and verify {path.name}")


if __name__ == "__main__":
    root = Path(".cache")
    root.mkdir(exist_ok=True)
    for filename, (remote, expected) in FILES.items():
        ensure_model(root / filename, BASE + remote, expected)
