import re

from functools import lru_cache

from rank_bm25 import BM25Okapi

from app.vectorstore.index_documents import (
    load_chunks
)


def tokenize(text):

    return re.findall(
        r"\b\w+\b",
        text.lower()
    )


@lru_cache(maxsize=1)
def get_bm25_index():

    chunks = load_chunks()

    if not chunks:
        raise ValueError("No legal chunks found")

    documents = []

    for chunk in chunks:

        documents.append({
            **chunk["metadata"],
            "chunk_id": chunk["chunk_id"],
            "text": chunk["text"]
        })

    tokenized_corpus = []

    for document in documents:

        searchable_text = (
            document["title"] + " " +
            document["text"]
        )

        tokens = tokenize(searchable_text)

        tokenized_corpus.append(tokens)

    bm25 = BM25Okapi(tokenized_corpus)

    print(
        f"BM25 index created with "
        f"{len(documents)} chunks"
    )

    return bm25, documents