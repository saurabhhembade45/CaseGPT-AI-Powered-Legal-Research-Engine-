from app.agents.state import AgentState

from app.services.summary_service import (
    summarize_document
)


def summary_agent(state: AgentState):

    result = summarize_document(
        state["document_id"]
    )

    return {

        "result": result,

        "citations": result.get(
            "citations",
            []
        ),

        "execution_trace": (
            state.get("execution_trace", [])
            + ["summary_agent"]
        )

    }