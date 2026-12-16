from app.retrieval.hybrid_search import hybrid_search

from app.services.citation_service import prepare_context

from app.services.structured_service import (
    generate_structured_output,
    validate_source_ids
)

from app.prompts.research_prompts import provision_prompt

from app.schemas.legal import ProvisionResponse


def find_legal_provisions(question):

    documents = hybrid_search(
        query=question,
        top_k=8,
        filters={
            "document_type": "act"
        }
    )

    if not documents:

        return {
            "provisions": [],
            "citations": [],
            "insufficient_information": True
        }

    context, sources = prepare_context(documents)

    result = generate_structured_output(
        schema=ProvisionResponse,
        prompt=provision_prompt,
        inputs={
            "context": context,
            "question": question
        }
    )

    if (
        result.insufficient_information
        or not result.provisions
    ):

        return {
            "provisions": [],
            "citations": [],
            "insufficient_information": True
        }

    source_ids = []

    for provision in result.provisions:

        validate_source_ids(
            provision.source_ids,
            sources
        )

        source_ids.extend(
            provision.source_ids
        )

    citations = validate_source_ids(
        source_ids,
        sources
    )

    return {
        **result.model_dump(),
        "citations": citations
    }