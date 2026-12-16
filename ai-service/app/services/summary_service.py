from app.services.document_service import (
    get_document,
    select_document_chunks
)

from app.services.citation_service import prepare_context

from app.services.structured_service import (
    generate_structured_output,
    validate_source_ids
)

from app.prompts.research_prompts import summary_prompt

from app.schemas.legal import LegalSummary


def summarize_document(document_id):

    document = get_document(document_id)

    metadata = document["metadata"]

    chunks = select_document_chunks(
        document_id,
        max_chunks=12
    )

    context, sources = prepare_context(chunks)

    result = generate_structured_output(
        schema=LegalSummary,
        prompt=summary_prompt,
        inputs={
            "title": metadata["title"],
            "context": context
        }
    )

    citations = validate_source_ids(
        result.source_ids,
        sources
    )

    return {
        "document_id": document_id,
        "summary": result.model_dump(),
        "citations": citations,
        "total_chunks": len(document["chunks"]),
        "analyzed_chunks": len(chunks),
        "partial_document": (
            len(chunks) < len(document["chunks"])
        )
    }