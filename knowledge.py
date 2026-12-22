"""Request-scoped hybrid retrieval for installed Studio and stdio tools."""

from collections import Counter
import math
import re

from pydantic import BaseModel, ConfigDict, Field


class Passage(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=160)
    loc: str = Field(min_length=1, max_length=64)
    text: str = Field(min_length=1, max_length=420)


def words(text):
    stop = set(
        "the and for from this with that when after before was are had have into but при или после как это для что".split()
    )
    return [w for w in re.findall(r"[^\W_]{3,}", text.lower()) if w not in stop]


def search(report, chunks, index=None):
    if not chunks:
        return []
    query = set(words(report))
    docs = [Counter(words(c["text"])) for c in chunks]
    df = Counter(t for doc in docs for t in doc)
    n = len(docs)
    mean = sum(d.total() for d in docs) / n or 1
    scores = {}
    if index is not None:
        from qdrant_client import QdrantClient, models

        # One ephemeral collection per request avoids cross-user retrieval.
        db = QdrantClient(":memory:")
        try:
            vector = index.embed(report).tolist()
            db.create_collection(
                "sources",
                vectors_config=models.VectorParams(
                    size=len(vector), distance=models.Distance.COSINE
                ),
            )
            db.upsert(
                "sources",
                points=[
                    models.PointStruct(id=i, vector=index.embed(c["text"]).tolist())
                    for i, c in enumerate(chunks)
                ],
            )
            scores = {
                p.id: float(p.score)
                for p in db.query_points("sources", query=vector, limit=n).points
            }
        finally:
            db.close()
    hits = []
    for i, doc in enumerate(docs):
        terms = query.intersection(doc)
        cosine = scores.get(i, 0)
        if (not terms or len(terms) < min(len(query), 2)) and cosine < 0.53:
            continue
        k = 1.2 * (0.25 + 0.75 * doc.total() / mean)
        lexical = sum(
            math.log(1 + (n - df[t] + 0.5) / (df[t] + 0.5))
            * doc[t]
            * 2.2
            / (doc[t] + k)
            for t in terms
        )
        score = (
            lexical / (1 + lexical)
            + max(0, cosine)
            + 0.3 * len(terms) / max(1, len(query))
        )
        hits.append(dict(**chunks[i], score=score, bm25=lexical, cosine=scores.get(i)))
    return sorted(hits, key=lambda h: -h["score"])[:3]


def citations(sources):
    return "\n\n## Review against sources\n\n" + "\n\n".join(
        f"[{i}] {s['name']} · {s['loc']}\n> {s['text']}"
        for i, s in enumerate(sources, 1)
    )
