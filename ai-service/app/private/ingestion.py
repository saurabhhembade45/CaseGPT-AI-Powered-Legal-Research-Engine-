import re
import pymupdf

from pathlib import Path

from langchain_text_splitters import (
    RecursiveCharacterTextSplitter
)

from app.ingestion.text_cleaner import clean_text

from app.embeddings.embedding_model import (
    get_embedding_model
)

from app.config.settings import (
    PRIVATE_MAX_PAGES,
    PRIVATE_MAX_CHUNKS
)


PROJECT_ROOT = Path(
    __file__
).resolve().parents[3]

PRIVATE_UPLOAD_DIR = (
    PROJECT_ROOT / "data" / "private_uploads"
)


def process_private_pdf(
    storage_key,
    document_id,
    user_id,
    title
):

    if not re.fullmatch(
        r"[a-f0-9-]{36}\.pdf",
        storage_key
    ):

        raise ValueError("Invalid storage key")

    file_path = PRIVATE_UPLOAD_DIR / storage_key

    if not file_path.is_file():

        raise FileNotFoundError(
            "Uploaded PDF not found"
        )

    model = get_embedding_model()

    splitter = (
        RecursiveCharacterTextSplitter
        .from_huggingface_tokenizer(
            model.tokenizer,
            chunk_size=400,
            chunk_overlap=80,
            separators=[
                "\n\n",
                "\n",
                ". ",
                " ",
                ""
            ]
        )
    )

    chunks = []

    with pymupdf.open(file_path) as pdf:

        if not pdf.is_pdf:

            raise ValueError("Invalid PDF")

        if pdf.needs_pass:

            raise ValueError(
                "Password-protected PDFs are unsupported"
            )

        total_pages = len(pdf)

        if total_pages > PRIVATE_MAX_PAGES:

            raise ValueError(
                "PDF exceeds the page limit"
            )

        for page_number, page in enumerate(
            pdf,
            start=1
        ):

            text = clean_text(
                page.get_text(
                    "text",
                    sort=True
                )
            )

            if not text:
                continue

            page_chunks = splitter.split_text(
                text
            )

            for index, chunk_text in enumerate(
                page_chunks
            ):

                chunks.append({
                    "user_id": user_id,
                    "document_id": document_id,
                    "title": title,
                    "document_type": "private",
                    "page_number": page_number,
                    "chunk_index": index,
                    "text": chunk_text,
                    "source": "User uploaded PDF",
                    "source_url": None
                })

                if len(chunks) > PRIVATE_MAX_CHUNKS:

                    raise ValueError(
                        "Document exceeds chunk limit"
                    )

    if not chunks:

        raise ValueError(
            "No extractable text found"
        )

    return chunks, total_pages