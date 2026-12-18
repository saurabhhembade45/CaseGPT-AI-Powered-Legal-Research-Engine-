from app.agents.state import AgentState

from app.services.similar_case_service import (
    find_similar_cases
)


def similar_case_agent(state: AgentState):

    cases = find_similar_cases(
        question=state["standalone_question"],
        top_k=5
    )

    citations = []

    for case in cases:

        for passage in case.get(
            "supporting_passages",
            []
        ):

            citations.append({

                "source_id": (
                    f"S{len(citations) + 1}"
                ),

                "document_id": case["document_id"],

                "chunk_id": passage["chunk_id"],

                "title": case["title"],

                "page_number": passage["page_number"],

                "source_url": case.get(
                    "source_url"
                )

            })

    return {

        "result": {
            "cases": cases
        },

        "citations": citations,

        "execution_trace": (
            state.get("execution_trace", [])
            + ["similar_case_agent"]
        )

    }