from app.embeddings.embedding_model import (
    embed_query
)

from app.private.vectorstore import (
    get_private_collection,
    build_private_filter
)

from app.config.settings import (
    PRIVATE_COLLECTION_NAME,
    PRIVATE_RAG_TOP_K
)

from app.reranking.cross_encoder import (
    rerank_documents
)


def search_private_document(
    query,
    user_id,
    document_id,
    top_k=PRIVATE_RAG_TOP_K
):

    client = get_private_collection()

    query_vector = embed_query(query)

    response = client.query_points(
        collection_name=PRIVATE_COLLECTION_NAME,

        query=query_vector,

        query_filter=build_private_filter(
            user_id,
            document_id
        ),

        limit=20,

        with_payload=True,

        with_vectors=False
    )

    documents = []

    for point in response.points:

        documents.append({
            **(point.payload or {}),
            "id": str(point.id),
            "score": float(point.score)
        })

    return rerank_documents(
        query=query,
        documents=documents,
        top_k=top_k
    )