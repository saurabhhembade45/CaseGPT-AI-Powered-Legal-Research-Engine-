
from app.config.settings import (
    SEMANTIC_TOP_K,
    KEYWORD_TOP_K,
    RRF_K,
    RERANK_TOP_K
)

from app.retrieval.semantic_search import (
    search_documents
)

from app.retrieval.keyword_search import (
    keyword_search
)

from app.retrieval.rank_fusion import (
    reciprocal_rank_fusion
)

from app.reranking.cross_encoder import (
    rerank_documents
)

from app.vectorstore.qdrant_store import (
    close_qdrant_client
)


def hybrid_search(
    query,
    top_k=RERANK_TOP_K,
    filters=None
):

    # Step 1: Semantic search

    semantic_results = search_documents(
        query=query,
        top_k=SEMANTIC_TOP_K,
        filters=filters
    )

    # Step 2: Keyword search

    keyword_results = keyword_search(
        query=query,
        top_k=KEYWORD_TOP_K,
        filters=filters
    )

    # Step 3: Rank fusion

    fused_results = reciprocal_rank_fusion(
        [
            semantic_results,
            keyword_results
        ],
        k=RRF_K
    )

    # Step 4: Select candidates

    candidates = fused_results[:20]

    # Step 5: Reranking

    final_results = rerank_documents(
        query=query,
        documents=candidates,
        top_k=top_k
    )

    return final_results


if __name__ == "__main__":

    try:

        query = input("Enter legal query: ")

        results = hybrid_search(query)

        for rank, result in enumerate(
            results,
            start=1
        ):

            print("\n" + "=" * 50)

            print("Rank:", rank)

            print("Title:", result["title"])

            print("Page:", result["page_number"])

            print("RRF:", result["rrf_score"])

            print("Rerank:", result["rerank_score"])

            print(result["text"][:500])

    finally:
        close_qdrant_client()
