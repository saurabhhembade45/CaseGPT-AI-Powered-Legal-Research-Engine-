def reciprocal_rank_fusion(
    result_lists,
    k=60
):

    scores = {}

    documents = {}

    retrieval_methods = {}

    for results in result_lists:

        seen = set()

        for rank, document in enumerate(
            results,
            start=1
        ):

            chunk_id = document["chunk_id"]

            if chunk_id in seen:
                continue

            seen.add(chunk_id)

            if chunk_id not in scores:

                scores[chunk_id] = 0.0

                documents[chunk_id] = document.copy()

                retrieval_methods[chunk_id] = {}

            scores[chunk_id] += (
                1 / (k + rank)
            )

            method = document["retrieval_method"]

            retrieval_methods[chunk_id][method] = {
                "rank": rank,
                "score": document["score"]
            }

    fused_results = []

    for chunk_id, score in scores.items():

        document = documents[chunk_id]

        document["rrf_score"] = score

        document["retrieval_details"] = (
            retrieval_methods[chunk_id]
        )

        fused_results.append(document)

    return sorted(
        fused_results,
        key=lambda item: (
            -item["rrf_score"],
            item["chunk_id"]
        )
    )