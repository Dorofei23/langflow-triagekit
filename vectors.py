"""A tiny exact cosine index. SQLite persists the normalized embeddings."""

import hashlib
from contextlib import closing
import sqlite3
from pathlib import Path

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

from components.history import History
from components.retrieve import Playbooks


# A second description per issue captures vocabulary absent from the short title.
ALIASES = {
    "MOB-118": "После возврата назад список прокручивается в начало",
    "MOB-142": "After leaving the details page the list starts over from the beginning",
    "MOB-159": "После возврата в приложение данные не обновились",
    "MOB-181": "Old content visible when switching apps",
    "MOB-192": "Нажал сохранить два раза и появилось две записи",
    "MOB-208": "The same form is submitted more than once",
    "MOB-219": "Ссылка открывает главный экран вместо нужной страницы",
    "MOB-233": "Opening a URL on cold launch takes the user to the main screen instead of the target",
    "MOB-249": "Экранная клавиатура закрывает кнопку сохранения формы",
    "MOB-265": "Клавиатура перекрывает кнопку отправки",
    "MOB-271": "После подключения к сети пропали изменения в черновике",
    "MOB-310": "Unsynced draft data goes missing when connectivity returns",
}


class Index:
    def __init__(self, directory=Path(".cache")):
        options = ort.SessionOptions()
        options.intra_op_num_threads = 2
        self.session = ort.InferenceSession(
            str(directory / "model.onnx"), options, providers=["CPUExecutionProvider"]
        )
        self.tokenizer = Tokenizer.from_file(str(directory / "tokenizer.json"))
        self.tokenizer.enable_truncation(max_length=128)
        self.items = list(History.catalog().items())
        self.books = Playbooks.catalog()
        self.routes = {
            ticket: route
            for route, pair in {
                "NAV-01": ("118", "142"),
                "SYNC-02": ("159", "181"),
                "SAVE-03": ("192", "208"),
                "LINK-04": ("219", "233"),
                "INPUT-05": ("249", "265"),
                "QUEUE-06": ("271", "310"),
            }.items()
            for ticket in ("MOB-" + n for n in pair)
        }
        with closing(sqlite3.connect(directory / "index.sqlite")) as db, db:
            db.execute(
                "create table if not exists vectors (key text primary key, embedding blob)"
            )
            vectors = []
            texts = [title for _, title in self.items] + [
                ALIASES[key] for key, _ in self.items
            ]
            for title in texts:
                key = hashlib.sha256(("minilm-2c4055b:" + title).encode()).hexdigest()
                row = db.execute(
                    "select embedding from vectors where key=?", (key,)
                ).fetchone()
                if row:
                    v = np.frombuffer(row[0], dtype=np.float32)
                else:
                    v = self.embed(title)
                    db.execute(
                        "insert or replace into vectors values (?,?)",
                        (key, v.tobytes()),
                    )
                vectors.append(v)
        self.matrix = np.stack(vectors)

    def embed(self, text):
        ids = self.tokenizer.encode(text).ids
        tokens = np.array([ids], dtype=np.int64)
        inputs = dict(
            input_ids=tokens,
            attention_mask=np.ones_like(tokens),
            token_type_ids=np.zeros_like(tokens),
        )
        hidden = self.session.run(
            None, {x.name: inputs[x.name] for x in self.session.get_inputs()}
        )[0]
        vector = hidden[0].mean(axis=0).astype(np.float32)
        return vector / max(float(np.linalg.norm(vector)), 1e-8)

    def find(self, text):
        scores = (
            (self.matrix @ self.embed(text)).reshape(2, len(self.items)).max(axis=0)
        )
        return [
            dict(
                id=self.items[i][0],
                title=self.items[i][1],
                score=round(float(scores[i]), 3),
                route=self.routes[self.items[i][0]],
            )
            for i in np.argsort(-scores)[:4]
            if scores[i] >= 0.32
        ]

    def enrich(self, data):
        hits = self.find(data["report"])
        data["semantic"] = hits[:2]
        if (
            not hits
            or data["books"]
            or data["reason"] != "No matching trigger and symptom"
        ):
            return
        best = hits[0]
        runner = next((h["score"] for h in hits if h["route"] != best["route"]), 0)
        corroborated = any(
            h["route"] == best["route"] and h["score"] >= 0.4 for h in hits[1:]
        )
        if (
            len(data["report"].split()) < 4
            or best["score"] < (0.45 if corroborated else 0.50)
            or best["score"] - runner < 0.055
        ):
            return
        code, title, _, _, steps, check = next(
            b for b in self.books if b[0] == best["route"]
        )
        data.update(
            reason="",
            books=[
                dict(
                    id=code,
                    title=title,
                    evidence=["Semantic match", best["id"]],
                    steps=steps,
                    check=check,
                )
            ],
        )
