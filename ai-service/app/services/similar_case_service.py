from app.retrieval.hybrid_search import hybrid_search


def find_similar_cases(question, top_k=5):

    results = hybrid_search(
        query=question,
        top_k=20,
        filters={
            "document_type": "judgment"
        }
    )

    cases = {}

    for result in results:

        document_id = result["document_id"]

        if document_id not in cases:

            cases[document_id] = {
                "document_id": document_id,
                "title": result["title"],
                "court": result.get("court"),
                "year": result.get("year"),
                "category": result.get("category"),
                "case_number": result.get("case_number"),
                "source_url": result.get("source_url"),
                "relevance_score": result["rerank_score"],
                "supporting_passages": []
            }

        cases[document_id][
            "supporting_passages"
        ].append({
            "chunk_id": result["chunk_id"],
            "page_number": result["page_number"],
            "text": result["text"],
            "score": result["rerank_score"]
        })

    ranked_cases = sorted(
        cases.values(),
        key=lambda item: item["relevance_score"],
        reverse=True
    )

    return ranked_cases[:top_k]