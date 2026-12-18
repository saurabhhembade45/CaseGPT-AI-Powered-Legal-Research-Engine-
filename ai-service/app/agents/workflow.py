from functools import lru_cache

from langgraph.graph import (
    StateGraph,
    START,
    END
)

from app.agents.state import AgentState

from app.agents.supervisor import supervisor_agent

from app.agents.research_agent import research_agent

from app.agents.provision_agent import provision_agent

from app.agents.similar_case_agent import (
    similar_case_agent
)

from app.agents.summary_agent import summary_agent

from app.agents.comparison_agent import comparison_agent

from app.agents.verification_agent import (
    verification_agent
)

from app.config.settings import AGENT_MAX_RETRIES


def select_agent(state: AgentState):

    return state["route"]


def after_verification(state: AgentState):

    status = state["verification_status"]

    if status == "passed":

        return "finalize"

    if status == "insufficient_evidence":

        return "fallback"

    if (
        state.get("retry_count", 0)
        < state.get("max_retries", 1)
    ):

        return "retry"

    return "fallback"


def retry_agent(state: AgentState):

    return {

        "retry_count": (
            state.get("retry_count", 0) + 1
        ),

        "result": {},

        "citations": [],

        "execution_trace": (
            state.get("execution_trace", [])
            + ["retry"]
        )

    }


def finalize_agent(state: AgentState):

    trace = (
        state.get("execution_trace", [])
        + ["finalize"]
    )

    return {

        "execution_trace": trace,

        "final_response": {

            "question": state["question"],

            "route": state["route"],

            "result": state["result"],

            "citations": state["citations"],

            "verification_status": (
                "source_metadata_validated"
            ),

            "retry_count": state["retry_count"],

            "execution_trace": trace

        }

    }


def fallback_agent(state: AgentState):

    trace = (
        state.get("execution_trace", [])
        + ["fallback"]
    )

    return {

        "execution_trace": trace,

        "final_response": {

            "question": state["question"],

            "route": state["route"],

            "result": {

                "answer": (
                    "Unable to provide a sufficiently "
                    "supported legal research result."
                )

            },

            "citations": [],

            "verification_status": (
                state.get("verification_status")
            ),

            "retry_count": state["retry_count"],

            "execution_trace": trace

        }

    }


def clarification_agent(state: AgentState):

    trace = (
        state.get("execution_trace", [])
        + ["clarification"]
    )

    return {

        "execution_trace": trace,

        "final_response": {

            "question": state["question"],

            "route": "clarification",

            "result": {

                "answer": (
                    "Please clarify your legal research "
                    "request or select the required "
                    "document or judgments."
                )

            },

            "citations": [],

            "verification_status": "not_required",

            "retry_count": state["retry_count"],

            "execution_trace": trace

        }

    }


@lru_cache(maxsize=1)
def build_agent_workflow():

    graph = StateGraph(AgentState)

    graph.add_node(
        "supervisor",
        supervisor_agent
    )

    graph.add_node(
        "research",
        research_agent
    )

    graph.add_node(
        "provision",
        provision_agent
    )

    graph.add_node(
        "similar_case",
        similar_case_agent
    )

    graph.add_node(
        "summary",
        summary_agent
    )

    graph.add_node(
        "comparison",
        comparison_agent
    )

    graph.add_node(
        "verify",
        verification_agent
    )

    graph.add_node(
        "retry",
        retry_agent
    )

    graph.add_node(
        "finalize",
        finalize_agent
    )

    graph.add_node(
        "fallback",
        fallback_agent
    )

    graph.add_node(
        "clarification",
        clarification_agent
    )

    graph.add_edge(
        START,
        "supervisor"
    )

    route_map = {

        "research": "research",

        "provision": "provision",

        "similar_case": "similar_case",

        "summary": "summary",

        "comparison": "comparison",

        "clarification": "clarification"

    }

    graph.add_conditional_edges(

        "supervisor",

        select_agent,

        route_map

    )

    specialist_nodes = [

        "research",

        "provision",

        "similar_case",

        "summary",

        "comparison"

    ]

    for node in specialist_nodes:

        graph.add_edge(
            node,
            "verify"
        )

    graph.add_conditional_edges(

        "verify",

        after_verification,

        {

            "finalize": "finalize",

            "retry": "retry",

            "fallback": "fallback"

        }

    )

    graph.add_conditional_edges(

        "retry",

        select_agent,

        route_map

    )

    graph.add_edge(
        "finalize",
        END
    )

    graph.add_edge(
        "fallback",
        END
    )

    graph.add_edge(
        "clarification",
        END
    )

    return graph.compile()


def run_agent_workflow(

    question,

    history=None,

    document_id=None,

    case_one_id=None,

    case_two_id=None

):

    workflow = build_agent_workflow()

    initial_state = {

        "question": question,

        "history": history or [],

        "document_id": document_id,

        "case_one_id": case_one_id,

        "case_two_id": case_two_id,

        "retry_count": 0,

        "max_retries": AGENT_MAX_RETRIES,

        "execution_trace": []

    }

    final_state = workflow.invoke(

        initial_state,

        config={
            "recursion_limit": 20
        }

    )

    return final_state["final_response"]