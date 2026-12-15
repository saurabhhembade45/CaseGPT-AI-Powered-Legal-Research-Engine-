
from pathlib import Path
import json
import uuid

from qdrant_client.models import PointStruct

from app.embeddings.embedding_model import (
    embed_documents,
    validate_input_lengths
)

from app.vectorstore.qdrant_store import (
    create_collection,
    close_qdrant_client,
    COLLECTION_NAME
)


PROJECT_ROOT = Path(__file__).resolve().parents[3]

PROCESSED_DATA_DIR = (
    PROJECT_ROOT / "data" / "processed"
)

BATCH_SIZE = 64


def load_chunks():

    all_chunks = []

    seen_chunks = set()

    json_files = sorted(
        PROCESSED_DATA_DIR.glob("*.json")
    )

    for file_path in json_files:

        with file_path.open(
            "r",
            encoding="utf-8"
        ) as file:

            document = json.load(file)

        for chunk in document["chunks"]:

            chunk_id = chunk["chunk_id"]

            if chunk_id in seen_chunks:
                continue

            seen_chunks.add(chunk_id)

            all_chunks.append(chunk)

    return all_chunks


def index_documents():

    chunks = load_chunks()

    if not chunks:
        raise ValueError("No chunks found")

    validate_input_lengths(
        [chunk["text"] for chunk in chunks]
    )

    client = create_collection()

    total_chunks = len(chunks)

    print(f"Total chunks: {total_chunks}")

    for start in range(
        0,
        total_chunks,
        BATCH_SIZE
    ):

        batch = chunks[
            start:start + BATCH_SIZE
        ]

        texts = [
            chunk["text"]
            for chunk in batch
        ]

        embeddings = embed_documents(texts)

        points = []

        for chunk, embedding in zip(
            batch,
            embeddings
        ):

            point_id = str(
                uuid.uuid5(
                    uuid.NAMESPACE_URL,
                    chunk["chunk_id"]
                )
            )

            point = PointStruct(
                id=point_id,
                vector=embedding,
                payload={
                    **chunk["metadata"],
                    "chunk_id": chunk["chunk_id"],
                    "text": chunk["text"]
                }
            )

            points.append(point)

        client.upsert(
            collection_name=COLLECTION_NAME,
            points=points,
            wait=True
        )

        processed = min(
            start + BATCH_SIZE,
            total_chunks
        )

        print(
            f"Indexed: {processed}/{total_chunks}"
        )

    # Remove outdated points from earlier ingestion runs.
    expected_ids = {
        str(uuid.uuid5(
            uuid.NAMESPACE_URL,
            chunk["chunk_id"]
        ))
        for chunk in chunks
    }

    existing_ids = set()
    offset = None

    while True:

        records, offset = client.scroll(
            collection_name=COLLECTION_NAME,
            limit=256,
            offset=offset,
            with_payload=False,
            with_vectors=False
        )

        existing_ids.update(
            str(record.id)
            for record in records
        )

        if offset is None:
            break

    stale_ids = list(
        existing_ids - expected_ids
    )

    for start in range(0, len(stale_ids), 256):

        client.delete(
            collection_name=COLLECTION_NAME,
            points_selector=stale_ids[
                start:start + 256
            ],
            wait=True
        )

    count = client.count(
        collection_name=COLLECTION_NAME,
        exact=True
    ).count

    print("\nIndexing completed")
    print(f"Total vectors stored: {count}")


if __name__ == "__main__":

    try:
        index_documents()

    finally:
        close_qdrant_client()
