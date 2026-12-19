from functools import lru_cache

from sentence_transformers import CrossEncoder

from app.services.model_loader import load_model

from app.config.settings import (
    RERANKER_MODEL
)


@lru_cache(maxsize=1)
def get_reranker():

    return load_model(
        CrossEncoder,
        RERANKER_MODEL,
        device="cpu",
        max_length=512
    )


def rerank_documents(
    query,
    documents,
    top_k=5
):

    if not documents:
        return []

    model = get_reranker()

    pairs = [
        (
            query,
            document["title"] + "\n" +
            document["text"]
        )
        for document in documents
    ]

    scores = model.predict(
        pairs,
        batch_size=8,
        show_progress_bar=False
    )

    ranked_documents = []

    for document, score in zip(
        documents,
        scores
    ):

        result = document.copy()

        result["rerank_score"] = float(score)

        result["score"] = float(score)

        ranked_documents.append(result)

    ranked_documents.sort(
        key=lambda item: item["rerank_score"],
        reverse=True
    )

    return ranked_documents[:top_k]