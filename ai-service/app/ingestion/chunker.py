import hashlib

from langchain_text_splitters import (
    RecursiveCharacterTextSplitter
)
from app.embeddings.embedding_model import get_embedding_model

CHUNK_SIZE = 400
CHUNK_OVERLAP = 80


text_splitter = (
    RecursiveCharacterTextSplitter.from_huggingface_tokenizer(
        get_embedding_model().tokenizer,
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
        separators=[
            "\n\n",
            "\n",
            ". ",
            " ",
            ""
        ]
    )
)


def create_chunks(pages, metadata):

    chunks = []

    for page in pages:

        page_number = page["page_number"]
        text = page["text"]

        if not text.strip():
            continue

        page_chunks = text_splitter.split_text(text)

        for index, chunk_text in enumerate(page_chunks):

            unique_value = (
                f"{metadata['document_id']}:"
                f"{page_number}:"
                f"{index}:"
                f"{chunk_text}"
            )

            chunk_id = hashlib.sha256(
                unique_value.encode("utf-8")
            ).hexdigest()

            chunks.append({
                "chunk_id": chunk_id,
                "text": chunk_text,
                "metadata": {
                    **metadata,
                    "page_number": page_number,
                    "chunk_index": index
                }
            })

    return chunks