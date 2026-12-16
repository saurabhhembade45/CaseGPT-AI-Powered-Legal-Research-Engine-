from app.services.document_service import (
    get_document,
    select_document_chunks
)

from app.services.citation_service import prepare_context

from app.services.structured_service import (
    generate_structured_output,
    validate_source_ids
)

from app.prompts.research_prompts import comparison_prompt

from app.schemas.legal import CaseComparison


def compare_cases(case_one_id, case_two_id):

    if case_one_id == case_two_id:

        raise ValueError(
            "Select two different cases"
        )

    case_one = get_document(case_one_id)

    case_two = get_document(case_two_id)

    for case in [case_one, case_two]:

        if (
            case["metadata"]["document_type"]
            != "judgment"
        ):

            raise ValueError(
                "Only court judgments can be compared"
            )

    case_one_chunks = select_document_chunks(
        case_one_id,
        max_chunks=8
    )

    case_two_chunks = select_document_chunks(
        case_two_id,
        max_chunks=8
    )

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