from app.services.document_service import (
    analysis_document,
    select_document_chunks
)

from app.services.citation_service import prepare_context

from app.services.structured_service import (
    generate_structured_output,
    validate_source_ids
)

from app.prompts.research_prompts import comparison_prompt

from app.schemas.legal import CaseComparison


def compare_cases(case_one_id, case_two_id, user_id=None):

    if case_one_id == case_two_id:

        raise ValueError(
            "Select two different cases"
        )

    case_one = analysis_document(case_one_id, user_id)

    case_two = analysis_document(case_two_id, user_id)

    for case in [case_one, case_two]:

        if (
            case["metadata"]["document_type"]
            not in ("judgment", "private")
        ):

            raise ValueError(
                "Only court judgments can be compared"
            )

    case_one_chunks = select_document_chunks(
        case_one,
        max_chunks=8
    )

    case_two_chunks = select_document_chunks(
        case_two,
        max_chunks=8
    )

    # Files with identical names must remain distinguishable in citations.
    for side, chunks in enumerate((case_one_chunks, case_two_chunks), start=1):
        for chunk in chunks:
            chunk["comparison_side"] = side

    context, sources = prepare_context(
        case_one_chunks + case_two_chunks
    )

    result = generate_structured_output(
        schema=CaseComparison,
        prompt=comparison_prompt,
        inputs={
            "case_one_title":
                case_one["metadata"]["title"],

            "case_two_title":
                case_two["metadata"]["title"],

            "context": context
        }
    )

    source_ids = list(result.source_ids)

    for point in result.comparison:

        validate_source_ids(
            point.source_ids,
            sources
        )

        source_ids.extend(point.source_ids)

    citations = validate_source_ids(
        source_ids,
        sources
    )

    return {
        "case_one_id": case_one_id,
        "case_two_id": case_two_id,
        "comparison": result.model_dump(),
        "citations": citations,

        "partial_document": (
            len(case_one_chunks) < len(case_one["chunks"])
            or
            len(case_two_chunks) < len(case_two["chunks"])
        )
    }