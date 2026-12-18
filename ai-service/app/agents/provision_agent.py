from app.agents.state import AgentState

from app.services.provision_service import (
    find_legal_provisions
)


def provision_agent(state: AgentState):

    result = find_legal_provisions(
        state["standalone_question"]
    )

    return {

        "result": result,

        "citations": result.get(
            "citations",
            []
        ),

        "execution_trace": (
            state.get("execution_trace", [])
            + ["provision_agent"]
        )

    }