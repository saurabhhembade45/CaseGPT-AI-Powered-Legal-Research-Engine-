
import logging

from typing import Literal

from fastapi import APIRouter, HTTPException

from pydantic import (
    BaseModel,
    Field,
    ConfigDict
)

from app.services.rag_service import (
    generate_legal_answer
)


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/chat",
    tags=["Legal Chat"]
)


class HistoryMessage(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )

    role: Literal["USER", "ASSISTANT"]

    content: str = Field(
        min_length=1,
        max_length=4000
    )


class ChatRequest(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )

    question: str = Field(
        min_length=1,
        max_length=1000
    )

    history: list[HistoryMessage] = Field(
        default_factory=list,
        max_length=6
    )


@router.post("/ask")
def ask_question(request: ChatRequest):

    try:

        result = generate_legal_answer(
            question=request.question,
            history=[
                message.model_dump()
                for message in request.history
            ]
        )

        return {
            "success": True,
            "data": result
        }

    except ValueError:

        logger.exception("RAG input or configuration error")

        raise HTTPException(
            status_code=400,
            detail="Unable to process the question"
        )

    except Exception:

        logger.exception("RAG generation failed")

        raise HTTPException(
            status_code=503,
            detail="AI service is temporarily unavailable"
        )
