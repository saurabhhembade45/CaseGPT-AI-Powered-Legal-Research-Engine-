from app.embeddings.embedding_model import (
    embed_query
)

from app.vectorstore.qdrant_store import (
    get_qdrant_client,
    COLLECTION_NAME
)

from app.retrieval.metadata_filters import (
    build_qdrant_filter
)


def search_documents(
    query,
    top_k=5,
    filters=None
):

    client = get_qdrant_client()

    query_vector = embed_query(query)

    response = client.query_points(
        collection_name=COLLECTION_NAME,
        query=query_vector,
        query_filter=build_qdrant_filter(filters),
        limit=top_k,
        with_payload=True,
        with_vectors=False
    )

    results = []

    for point in response.points:

        payload = point.payload or {}

        results.append({
            **payload,
            "id": str(point.id),
            "score": float(point.score),
            "retrieval_method": "semantic"
        })

    return results


if __name__ == "__main__":

    query = input("Enter legal query: ")

    for result in search_documents(query):

        print(result["title"])
        print(result["score"])
        print(result["text"][:300])
        print("-" * 50)