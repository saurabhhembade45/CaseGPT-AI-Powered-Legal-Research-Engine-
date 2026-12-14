from pathlib import Path
import pymupdf


def load_pdf(file_path):
    file_path = Path(file_path)

    if not file_path.is_file():
        raise FileNotFoundError(f"PDF not found: {file_path}")

    pages = []

    with pymupdf.open(file_path) as document:

        for page_number, page in enumerate(document, start=1):

            text = page.get_text("text", sort=True)

            pages.append({
                "page_number": page_number,
                "text": text
            })

    return pages