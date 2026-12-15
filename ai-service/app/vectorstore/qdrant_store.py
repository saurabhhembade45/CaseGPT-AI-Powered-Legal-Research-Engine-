
from pathlib import Path
from functools import lru_cache

from qdrant_client import QdrantClient
from qdrant_client.models import (
    Distance,
    VectorParams
)

from app.embeddings.embedding_model import (
    EMBEDDING_DIMENSION
)


PROJECT_ROOT = Path(__file__).resolve().parents[3]

QDRANT_PATH = PROJECT_ROOT / "data" / "qdrant"

COLLECTION_NAME = "legal_documents"


@lru_cache(maxsize=1)
def get_qdrant_client():

    QDRANT_PATH.mkdir(
        parents=True,
        exist_ok=True
    )

    client = QdrantClient(
        path=str(QDRANT_PATH)
    )

    return client


def create_collection():

    client = get_qdrant_client()

    if not client.collection_exists(
        COLLECTION_NAME
    ):

        client.create_collection(
            collection_name=COLLECTION_NAME,
            vectors_config=VectorParams(
                size=EMBEDDING_DIMENSION,
                distance=Distance.COSINE
            )
        )

        print("Collection created successfully")

    else:

        info = client.get_collection(
            COLLECTION_NAME
        )

        config = info.config.params.vectors

        if (
            config.size != EMBEDDING_DIMENSION
            or config.distance != Distance.COSINE
        ):
            raise ValueError(
                "Existing collection configuration mismatch"
            )

        print("Collection already exists")

    return client


def close_qdrant_client():

    if get_qdrant_client.cache_info().currsize > 0:

        client = get_qdrant_client()

        try:
            client.close()
        finally:
            get_qdrant_client.cache_clear()


if __name__ == "__main__":

    try:
        create_collection()
    finally:
        close_qdrant_client()
