import json

from pathlib import Path
from functools import lru_cache


PROJECT_ROOT = Path(
    __file__
).resolve().parents[3]

PROCESSED_DIR = (
    PROJECT_ROOT / "data" / "processed"
)


@lru_cache(maxsize=1)
def get_document_catalog():

    catalog = {}

    for file_path in sorted(
        PROCESSED_DIR.glob("*.json")
    ):

        document = json.loads(
            file_path.read_text(
                encoding="utf-8"
            )
        )

        metadata = document["metadata"]

        catalog[metadata["document_id"]] = (
            file_path,
            metadata
        )

    return catalog


def list_documents(document_type=None):

    documents = []

    for _, metadata in (
        get_document_catalog().values()
    ):

        if (
            document_type
            and metadata["document_type"] != document_type
        ):
            continue

        documents.append(metadata)

    return documents


def get_document(document_id):

    catalog = get_document_catalog()

    if document_id not in catalog:
        raise LookupError("Document not found")

    file_path, _ = catalog[document_id]

    return json.loads(
        file_path.read_text(
            encoding="utf-8"
        )
    )


def analysis_document(document_id, user_id=None):
    if len(document_id) == 64:
        return get_document(document_id)
    if not user_id:
        raise LookupError("Document not found")

    from app.private.retrieval import load_private_document

    return load_private_document(user_id, document_id)


def select_document_chunks(document, max_chunks=12):
    chunks = document["chunks"]

    if not chunks:
        raise ValueError("Document has no text")

    if len(chunks) > max_chunks:

        positions = [
            round(
                i * (len(chunks) - 1)
                / (max_chunks - 1)
            )
            for i in range(max_chunks)
        ]

        chunks = [
            chunks[position]
            for position in positions
        ]

    return [
        {
            **chunk["metadata"],
            "chunk_id": chunk["chunk_id"],
            "text": chunk["text"],
            "score": None
        }
        for chunk in chunks
    ]