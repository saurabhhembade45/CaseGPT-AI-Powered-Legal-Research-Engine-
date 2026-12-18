from app.agents.state import AgentState

from app.services.comparison_service import (
    compare_cases
)


def comparison_agent(state: AgentState):

    result = compare_cases(

        case_one_id=state["case_one_id"],

        case_two_id=state["case_two_id"]

    )

    return {

        "result": result,

        "citations": result.get(
            "citations",
            []
        ),

        "execution_trace": (
            state.get("execution_trace", [])
            + ["comparison_agent"]
        )

    }