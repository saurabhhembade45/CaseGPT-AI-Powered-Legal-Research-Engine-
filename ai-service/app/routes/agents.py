import logging

from typing import Literal

from fastapi import (
    APIRouter,
    HTTPException,
    Depends
)

from pydantic import (
    BaseModel,
    Field,
    ConfigDict
)

from app.agents.workflow import (
    run_agent_workflow
)

from app.config.internal_auth import (
    verify_internal_key
)


logger = logging.getLogger(__name__)


router = APIRouter(

    prefix="/agents",

    tags=["Agentic AI"],

    dependencies=[
        Depends(verify_internal_key)
    ]

)


class AgentHistoryMessage(BaseModel):

    model_config = ConfigDict(
        extra="forbid"
    )

    role: Literal["USER", "ASSISTANT"]

    content: str = Field(
        min_length=1,
        max_length=4000
    )


class AgentRequest(BaseModel):

    model_config = ConfigDict(

        extra="forbid",

        str_strip_whitespace=True

    )

    question: str = Field(
        min_length=1,
        max_length=1000
    )

    history: list[AgentHistoryMessage] = Field(
        default_factory=list,
        max_length=6
    )

    document_id: str | None = Field(

        default=None,

        pattern=r"^[a-f0-9]{64}$"

    )

    case_one_id: str | None = Field(

        default=None,

        pattern=r"^[a-f0-9]{64}$"

    )

    case_two_id: str | None = Field(

        default=None,

        pattern=r"^[a-f0-9]{64}$"

    )


@router.post("/research")
def execute_agent(request: AgentRequest):

    try:

        result = run_agent_workflow(

            question=request.question,

            history=[
                message.model_dump()
                for message in request.history
            ],

            document_id=request.document_id,

            case_one_id=request.case_one_id,

            case_two_id=request.case_two_id

        )

        return {

            "success": True,

            "data": result

        }

    except LookupError:

        raise HTTPException(

            status_code=404,

            detail="Legal document not found"

        )

    except Exception as error:
        # Log the failing stage without exposing prompts, history or API credentials.
        tasks = [note.split(" with id ")[0] for note in getattr(error, "__notes__", [])
                 if note.startswith("During task with name ")]
        logger.error("Agent workflow failed (%s, %s)", type(error).__name__, tasks)

        raise HTTPException(

            status_code=503,

            detail="Agentic research service unavailable"

        )