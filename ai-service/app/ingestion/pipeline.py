
from pathlib import Path
import json

from app.ingestion.pdf_loader import load_pdf
from app.ingestion.text_cleaner import clean_text
from app.ingestion.metadata_extractor import extract_metadata
from app.ingestion.chunker import create_chunks


PROJECT_ROOT = Path(__file__).resolve().parents[3]

RAW_DATA_DIR = PROJECT_ROOT / "data" / "raw"

PROCESSED_DATA_DIR = (
    PROJECT_ROOT / "data" / "processed"
)


def process_document(file_path):

    print(f"\nProcessing: {file_path.name}")

    # Step 1: Extract metadata
    metadata = extract_metadata(file_path)

    # Step 2: Extract PDF text
    pages = load_pdf(file_path)

    # Step 3: Clean extracted text
    for page in pages:
        page["text"] = clean_text(page["text"])

    empty_pages = [
        page["page_number"]
        for page in pages
        if not page["text"]
    ]

    if empty_pages:
        print(f"Warning: Empty pages: {empty_pages}")

    metadata["total_pages"] = len(pages)
    metadata["empty_pages"] = empty_pages

    # Step 4: Create chunks
    chunks = create_chunks(pages, metadata)

    if not chunks:
        raise ValueError("No extractable text found")

    # Step 5: Prepare output
    result = {
        "metadata": metadata,
        "total_pages": len(pages),
        "total_chunks": len(chunks),
        "chunks": chunks
    }

    # Step 6: Save processed document
    output_path = (
        PROCESSED_DATA_DIR
        / f"{metadata['document_type']}_{file_path.stem}.json"
    )

    with output_path.open("w", encoding="utf-8") as file:

        json.dump(
            result,
            file,
            ensure_ascii=False,
            indent=4
        )

    print(f"Pages: {len(pages)}")
    print(f"Chunks: {len(chunks)}")
    print(f"Saved: {output_path.name}")

    return result


def run_pipeline():

    PROCESSED_DATA_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    pdf_files = sorted(
        list((RAW_DATA_DIR / "acts").glob("*.pdf"))
        +
        list((RAW_DATA_DIR / "judgments").glob("*.pdf"))
    )

    if not pdf_files:
        print("No PDF files found")
        return 1

    total_documents = 0
    total_chunks = 0
    failed_documents = 0
    duplicate_documents = 0

    seen_documents = set()

    print("=" * 50)
    print("CaseGPT Document Ingestion Pipeline")
    print("=" * 50)

    for file_path in pdf_files:

        try:

            metadata = extract_metadata(file_path)
            document_id = metadata["document_id"]

            if document_id in seen_documents:
                print(f"Duplicate skipped: {file_path.name}")
                duplicate_documents += 1
                continue

            result = process_document(file_path)

            seen_documents.add(document_id)

            total_documents += 1
            total_chunks += result["total_chunks"]

        except Exception as error:

            failed_documents += 1

            print(f"Failed: {file_path.name}")
            print(f"Error: {error}")

    print("\n" + "=" * 50)
    print("Ingestion Summary")
    print("=" * 50)

    print(f"Documents processed: {total_documents}")
    print(f"Duplicate documents: {duplicate_documents}")
    print(f"Failed documents: {failed_documents}")
    print(f"Total chunks created: {total_chunks}")

    return 1 if failed_documents else 0


if __name__ == "__main__":
    raise SystemExit(run_pipeline())
