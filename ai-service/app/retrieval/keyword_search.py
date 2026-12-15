from app.search.bm25_store import (
    get_bm25_index,
    tokenize
)

from app.retrieval.metadata_filters import (
    validate_filters,
    matches_filters
)


def keyword_search(
    query,
    top_k=20,
    filters=None
):

    filters = validate_filters(filters)

    bm25, documents = get_bm25_index()

    query_tokens = tokenize(query)

    if not query_tokens:
        return []

    scores = bm25.get_scores(query_tokens)

    query_terms = set(query_tokens)

    results = []

    for index, document in enumerate(documents):

        if not matches_filters(
            document,
            filters
        ):
            continue

        if not query_terms.intersection(
            bm25.doc_freqs[index]
        ):
            continue

        results.append({
            **document,
            "id": document["chunk_id"],
            "score": float(scores[index]),
            "retrieval_method": "keyword"
        })

    results.sort(
        key=lambda item: item["score"],
        reverse=True
    )

    return results[:top_k]


if __name__ == "__main__":

    query = input("Enter legal query: ")

    results = keyword_search(
        query,
        top_k=5
    )

    for result in results:

        print("\n" + "=" * 50)

        print(result["title"])

        print("Score:", result["score"])

        print("Page:", result["page_number"])

        print(result["text"][:400])