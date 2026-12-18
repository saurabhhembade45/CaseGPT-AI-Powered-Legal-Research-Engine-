from app.agents.state import AgentState

from app.services.document_service import (
    get_document
)


def verification_agent(state: AgentState):

    citations = state.get("citations", [])

    result = state.get("result", {})

    errors = []

    document_cache = {}

    chunk_cache = {}

    trace = (
        state.get("execution_trace", [])
        + ["verification_agent"]
    )

    if not citations:

        no_evidence = (

            result.get(
                "insufficient_information"
            ) is True

            or

            result.get(
                "citation_status"
            ) == "insufficient_context"

            or

            (
                state["route"] == "similar_case"
                and result.get("cases") == []
            )

        )

        return {

            "verification_status": (
                "insufficient_evidence"
                if no_evidence
                else "failed"
            ),

            "verification_errors": (
                [] if no_evidence
                else ["No supporting citations"]
            ),

            "execution_trace": trace

        }

    seen_source_ids = set()

    for citation in citations:

        source_id = citation.get("source_id")

        document_id = citation.get("document_id")

        chunk_id = citation.get("chunk_id")

        page_number = citation.get("page_number")

        if not source_id or not document_id or not chunk_id:

            errors.append(
                "Citation metadata is incomplete"
            )

            continue

        if source_id in seen_source_ids:

            errors.append(
                f"Duplicate citation: {source_id}"
            )

        seen_source_ids.add(source_id)

        try:

            if document_id not in document_cache:

                document = get_document(
                    document_id
                )

                document_cache[document_id] = (
                    document
                )

                chunk_cache[document_id] = {

                    chunk["chunk_id"]: chunk

                    for chunk in document["chunks"]

                }

            document = document_cache[
                document_id
            ]

            chunk = chunk_cache[
                document_id
            ].get(chunk_id)

        except LookupError:

            errors.append(
                f"Document not found: {source_id}"
            )

            continue

        if chunk is None:

            errors.append(
                f"Chunk not found: {source_id}"
            )

            continue

        metadata = chunk["metadata"]

        if metadata["page_number"] != page_number:

            errors.append(
                f"Page mismatch: {source_id}"
            )

        if (
            document["metadata"]["title"]
            != citation.get("title")
        ):

            errors.append(
                f"Title mismatch: {source_id}"
            )

    return {

        "verification_status": (
            "failed" if errors else "passed"
        ),

        "verification_errors": errors,

        "execution_trace": trace

    }