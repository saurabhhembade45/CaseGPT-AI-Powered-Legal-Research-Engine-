from pydantic import BaseModel

from app.agents.state import (
    AgentState,
    AgentRoute
)

from app.services.llm_service import get_llm

from app.services.history_service import (
    rewrite_question
)

from app.prompts.agent_prompts import (
    supervisor_prompt
)


class RoutingDecision(BaseModel):

    route: AgentRoute


def supervisor_agent(state: AgentState):

    question = state["question"]

    history = state.get("history", [])

    standalone_question = rewrite_question(
        question,
        history
    )

    structured_llm = get_llm().with_structured_output(
        RoutingDecision
    )

    chain = supervisor_prompt | structured_llm

    decision = RoutingDecision.model_validate(
        chain.invoke({

            "question": standalone_question,

            "document_selected": bool(
                state.get("document_id")
            ),

            "cases_selected": bool(
                state.get("case_one_id")
                and state.get("case_two_id")
            )

        })
    )

    route = decision.route

    if route == "summary":

        if not state.get("document_id"):
            route = "clarification"

    if route == "comparison":

        case_one = state.get("case_one_id")

        case_two = state.get("case_two_id")

        if (
            not case_one
            or not case_two
            or case_one == case_two
        ):

            route = "clarification"

    return {

        "standalone_question": standalone_question,

        "route": route,

        "execution_trace": (
            state.get("execution_trace", [])
            + ["supervisor"]
        )

    }