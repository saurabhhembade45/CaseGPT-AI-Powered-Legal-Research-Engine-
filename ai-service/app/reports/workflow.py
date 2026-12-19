import json
import re

from typing import TypedDict, Any

from functools import lru_cache

from langgraph.graph import StateGraph, START, END

from app.agents.workflow import run_agent_workflow

from app.services.llm_service import get_llm

from app.prompts.report_prompt import report_prompt

from app.reports.schema import ResearchReport


class ReportState(TypedDict, total=False):

    question: str

    document_id: str | None

    case_one_id: str | None

    case_two_id: str | None

    comparison: bool
    research: dict[str, Any]

    report: dict[str, Any]

    citations: list[dict]

    valid: bool

    final_response: dict[str, Any]


def research_node(state: ReportState):

    result = run_agent_workflow(

        question=state["question"],

        document_id=state.get("document_id"),

        case_one_id=state.get("case_one_id"),

        case_two_id=state.get("case_two_id")

    )

    if (
        result.get("verification_status")
        != "source_metadata_validated"
        or not result.get("citations")
    ):

        raise ValueError(
            "Insufficient verified research sources"
        )

    return {

        "comparison": result.get("route") == "comparison",
        "research": result["result"],

        "citations": result["citations"]

    }


def report_writer_node(state: ReportState):

    structured_llm = get_llm().with_structured_output(
        ResearchReport
    )

    chain = report_prompt | structured_llm

    result = chain.invoke({

        "question": state["question"],

        "research": json.dumps(
            state["research"],
            ensure_ascii=False
        ),

        "citations": json.dumps(
            state["citations"],
            ensure_ascii=False
        )

    })

    report = ResearchReport.model_validate(result)

    return {
        "report": report.model_dump()
    }


def verification_node(state: ReportState):

    available_ids = {

        citation["source_id"]

        for citation in state["citations"]

    }

    report = state["report"]

    for finding in report["findings"]:

        declared_ids = set(
            finding["source_ids"]
        )

        inline_ids = set(
            re.findall(
                r"\[(S\d+)\]",
                finding["explanation"]
            )
        )

        if not declared_ids:

            return {"valid": False}

        if not declared_ids.issubset(available_ids):

            return {"valid": False}

        if inline_ids != declared_ids:

            return {"valid": False}

    all_inline_ids = set(

        re.findall(

            r"\[(S\d+)\]",

            json.dumps(report, ensure_ascii=False)

        )

    )

    if not all_inline_ids.issubset(available_ids):

        return {"valid": False}

    return {"valid": True}


def finalize_node(state: ReportState):

    if not state.get("valid"):

        raise ValueError(
            "Report citation validation failed"
        )

    report = state["report"]

    report["limitations"].append(

        "Source references were validated, but legal "
        "claims have not been independently verified."

    )

    return {

        "final_response": {

            "comparison": state.get("comparison", False),
            "title": report["title"],

            "question": state["question"],

            "content": report,

            "citations": state["citations"],

            "verification_status":
                "source_metadata_validated"

        }

    }


@lru_cache(maxsize=1)
def build_report_workflow():

    graph = StateGraph(ReportState)

    graph.add_node("research", research_node)

    graph.add_node("writer", report_writer_node)

    graph.add_node("verify", verification_node)

    graph.add_node("finalize", finalize_node)

    graph.add_edge(START, "research")

    graph.add_edge("research", "writer")

    graph.add_edge("writer", "verify")

    graph.add_edge("verify", "finalize")

    graph.add_edge("finalize", END)

    return graph.compile()


def generate_research_report(

    question,

    document_id=None,

    case_one_id=None,

    case_two_id=None

):

    workflow = build_report_workflow()

    state = workflow.invoke({

        "question": question,

        "document_id": document_id,

        "case_one_id": case_one_id,

        "case_two_id": case_two_id

    }, config={

        "recursion_limit": 10

    })

    return state["final_response"]