from app.embeddings.embedding_model import (
    embed_query
)

from app.private.vectorstore import (
    get_private_collection,
    build_private_filter
)

from app.config.settings import (
    PRIVATE_COLLECTION_NAME,
    PRIVATE_MAX_CHUNKS,
    PRIVATE_RAG_TOP_K
)

from app.reranking.cross_encoder import (
    rerank_documents
)


def load_private_document(user_id, document_id):
    """Read the indexed PDF in page order for document-wide analysis."""
    points, offset = get_private_collection().scroll(
        collection_name=PRIVATE_COLLECTION_NAME,
        scroll_filter=build_private_filter(user_id, document_id),
        limit=PRIVATE_MAX_CHUNKS,
        with_payload=True,
        with_vectors=False
    )
    if not points:
        raise LookupError("Document not found")
    if offset is not None:
        raise ValueError("Document exceeds chunk limit")

    parts = [point.payload for point in points]
    parts.sort(key=lambda part: (part["page_number"], part["chunk_index"]))
    metadata = {
        "document_id": document_id,
        "document_type": "private",
        "title": parts[0]["title"],
        "source": "User uploaded PDF",
        "source_url": None
    }
    return {
        "metadata": metadata,
        "chunks": [
            {
                "metadata": {**metadata, "page_number": part["page_number"]},
                "chunk_id": part["chunk_id"],
                "text": part["text"]
            }
            for part in parts
        ]
    }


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