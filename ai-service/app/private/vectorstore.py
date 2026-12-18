from uuid import uuid5, NAMESPACE_URL
from threading import Lock

from qdrant_client.models import (
    Distance,
    VectorParams,
    PointStruct,
    Filter,
    FieldCondition,
    MatchValue,
    FilterSelector
)

from app.vectorstore.qdrant_store import (
    get_qdrant_client
)

from app.embeddings.embedding_model import (
    embed_documents,
    EMBEDDING_DIMENSION
)

from app.config.settings import (
    PRIVATE_COLLECTION_NAME
)


collection_lock = Lock()

BATCH_SIZE = 32


def get_private_collection():

    client = get_qdrant_client()

    with collection_lock:

        if not client.collection_exists(
            PRIVATE_COLLECTION_NAME
        ):

            client.create_collection(
                collection_name=PRIVATE_COLLECTION_NAME,

                vectors_config=VectorParams(
                    size=EMBEDDING_DIMENSION,
                    distance=Distance.COSINE
                )
            )

    return client


def build_private_filter(
    user_id,
    document_id
):

    return Filter(
        must=[
            FieldCondition(
                key="user_id",
                match=MatchValue(
                    value=user_id
                )
            ),
            FieldCondition(
                key="document_id",
                match=MatchValue(
                    value=document_id
                )
            )
        ]
    )


def delete_private_vectors(
    user_id,
    document_id
):

    client = get_private_collection()

    client.delete(
        collection_name=PRIVATE_COLLECTION_NAME,

        points_selector=FilterSelector(
            filter=build_private_filter(
                user_id,
                document_id
            )
        ),

        wait=True
    )


def index_private_chunks(
    chunks,
    user_id,
    document_id
):

    client = get_private_collection()

    # Remove existing vectors for this document.

    delete_private_vectors(
        user_id,
        document_id
    )

    try:

        for start in range(
            0,
            len(chunks),
            BATCH_SIZE
        ):

            batch = chunks[
                start:start + BATCH_SIZE
            ]

            embeddings = embed_documents([
                chunk["text"]
                for chunk in batch
            ])

            points = []

            for chunk, embedding in zip(
                batch,
                embeddings
            ):

                unique_value = (
                    f"{user_id}:"
                    f"{document_id}:"
                    f"{chunk['page_number']}:"
                    f"{chunk['chunk_index']}"
                )

                point_id = str(
                    uuid5(
                        NAMESPACE_URL,
                        unique_value
                    )
                )

                points.append(
                    PointStruct(
                        id=point_id,

                        vector=embedding,

                        payload={
                            **chunk,
                            "chunk_id": point_id
                        }
                    )
                )

            client.upsert(
                collection_name=PRIVATE_COLLECTION_NAME,
                points=points,
                wait=True
            )

    except Exception:

        delete_private_vectors(
            user_id,
            document_id
        )

        raise

    return len(chunks)