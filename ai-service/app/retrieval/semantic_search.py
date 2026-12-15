from app.embeddings.embedding_model import (
    embed_query
)

from app.vectorstore.qdrant_store import (
    get_qdrant_client,
    COLLECTION_NAME
)


def search_documents(query, top_k=5):

    client = get_qdrant_client()

    query_vector = embed_query(query)

    response = client.query_points(
        collection_name=COLLECTION_NAME,
        query=query_vector,
        limit=top_k,
        with_payload=True,
        with_vectors=False
    )

    results = []

    for point in response.points:

        payload = point.payload or {}

        results.append({
            "id": str(point.id),
            "chunk_id": payload.get("chunk_id"),
            "score": float(point.score),
            "text": payload.get("text"),
            "title": payload.get("title"),
            "page_number": payload.get(
                "page_number"
            ),
            "category": payload.get("category"),
            "source": payload.get("source"),
            "source_url": payload.get("source_url"),
            "document_id": payload.get(
                "document_id"
            )
        })

    return results


if __name__ == "__main__":

    query = input("Enter legal query: ")

    results = search_documents(query)

    for index, result in enumerate(
        results,
        start=1
    ):

        print("\n" + "=" * 50)

        print(f"Result: {index}")
        print(f"Title: {result['title']}")
        print(f"Score: {result['score']:.4f}")
        print(f"Page: {result['page_number']}")

        print(result["text"][:500])