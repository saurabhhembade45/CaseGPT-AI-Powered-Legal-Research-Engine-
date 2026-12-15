from time import perf_counter

from app.retrieval.semantic_search import (
    search_documents
)

from app.retrieval.keyword_search import (
    keyword_search
)

from app.retrieval.hybrid_search import (
    hybrid_search
)


TEST_QUERIES = [
    (
        "Compensation for breach of contract",
        "Indian Contract Act, 1872"
    ),
    (
        "What is an arbitration agreement?",
        "Arbitration and Conciliation Act, 1996"
    ),
    (
        "Rights of an unpaid seller",
        "Sale of Goods Act, 1930"
    ),
    (
        "Duties of company directors",
        "Companies Act, 2013"
    ),
    (
        "Corporate insolvency resolution",
        "Insolvency and Bankruptcy Code, 2016"
    ),
    (
        "Specific performance of contract",
        "Specific Relief Act, 1963"
    ),
    (
        "Jurisdiction of commercial courts",
        "Commercial Courts Act, 2015"
    )
]


def evaluate(name, search_function):

    hits = 0

    reciprocal_ranks = []

    total_time = 0

    # Warm up models and indexes

    search_function(
        TEST_QUERIES[0][0],
        top_k=5
    )

    for query, expected_title in TEST_QUERIES:

        start = perf_counter()

        results = search_function(
            query,
            top_k=5
        )

        total_time += perf_counter() - start

        rank = next(
            (
                index
                for index, result in enumerate(
                    results,
                    start=1
                )
                if result["title"] == expected_title
            ),
            None
        )

        if rank:

            hits += 1

            reciprocal_ranks.append(1 / rank)

        else:

            reciprocal_ranks.append(0)

    total = len(TEST_QUERIES)

    print(f"\n{name}")
    print("-" * 40)

    print(
        f"Hit Rate@5: {hits / total:.2%}"
    )

    print(
        f"MRR@5: "
        f"{sum(reciprocal_ranks) / total:.4f}"
    )

    print(
        f"Average latency: "
        f"{total_time / total:.3f}s"
    )


if __name__ == "__main__":

    evaluate(
        "Semantic Search",
        search_documents
    )

    evaluate(
        "BM25 Keyword Search",
        keyword_search
    )

    evaluate(
        "Hybrid Search + Reranking",
        hybrid_search
    )