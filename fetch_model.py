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


if __name__ == "__main__":
    root = Path(".cache")
    root.mkdir(exist_ok=True)
    for filename, (remote, expected) in FILES.items():
        path = root / filename
        if path.exists() and digest(path) == expected:
            continue
        temp = path.with_suffix(".part")
        subprocess.run(
            [
                "curl",
                "--fail",
                "--location",
                "--retry",
                "3",
                "--max-time",
                "600",
                BASE + remote,
                "-o",
                str(temp),
            ],
            check=True,
        )
        if digest(temp) != expected:
            raise SystemExit("Model checksum mismatch")
        os.replace(temp, path)
