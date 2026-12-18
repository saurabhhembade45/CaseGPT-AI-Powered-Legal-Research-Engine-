from typing import TypedDict, Literal, Any


AgentRoute = Literal[
    "research",
    "provision",
    "similar_case",
    "summary",
    "comparison",
    "clarification"
]


class AgentState(TypedDict, total=False):

    question: str

    history: list[dict]

    standalone_question: str

    route: AgentRoute

    document_id: str | None

    case_one_id: str | None

    case_two_id: str | None

    result: dict[str, Any]

    citations: list[dict]

    verification_status: str

    verification_errors: list[str]

    retry_count: int

    max_retries: int

    execution_trace: list[str]

    final_response: dict[str, Any]