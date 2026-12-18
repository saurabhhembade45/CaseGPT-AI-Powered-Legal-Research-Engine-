from app.agents.state import AgentState

from app.services.rag_service import (
    generate_legal_answer
)


def research_agent(state: AgentState):

    question = state["standalone_question"]

    result = generate_legal_answer(
        question=question
    )

    return {

        "result": result,

        "citations": result.get(
            "citations",
            []
        ),

        "execution_trace": (
            state.get("execution_trace", [])
            + ["research_agent"]
        )

    }