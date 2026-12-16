import logging

from typing import Literal

from fastapi import APIRouter, HTTPException

from pydantic import (
    BaseModel,
    Field,
    ConfigDict
)

from app.services.provision_service import (
    find_legal_provisions
)

from app.services.similar_case_service import (
    find_similar_cases
)

from app.services.summary_service import (
    summarize_document
)

from app.services.comparison_service import (
    compare_cases
)

from app.services.document_service import (
    list_documents
)


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/legal",
    tags=["Legal Research"]
)


class LegalQuestion(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )

    question: str = Field(
        min_length=1,
        max_length=1000
    )


class SimilarCaseRequest(LegalQuestion):

    top_k: int = Field(
        default=5,
        ge=1,
        le=10
    )


class SummaryRequest(BaseModel):

    model_config = ConfigDict(extra="forbid")

    document_id: str = Field(
        pattern=r"^[a-f0-9]{64}$"
    )


class ComparisonRequest(BaseModel):

    model_config = ConfigDict(extra="forbid")

    case_one_id: str = Field(
        pattern=r"^[a-f0-9]{64}$"
    )

    case_two_id: str = Field(
        pattern=r"^[a-f0-9]{64}$"
    )


def execute_service(function, *args):

    try:

        result = function(*args)

        return {
            "success": True,
            "data": result
        }

    except LookupError:

        raise HTTPException(
            status_code=404,
            detail="Legal document not found"
        )

    except ValueError:

        logger.exception("Legal request failed")

        raise HTTPException(
            status_code=400,
            detail="Unable to process legal request"
        )

    except Exception:

        logger.exception("Legal service failed")

        raise HTTPException(
            status_code=503,
            detail="Legal research service unavailable"
        )


@router.get("/documents")
def get_documents(
    document_type: Literal["act", "judgment"] | None = None
):

    return execute_service(
        list_documents,
        document_type
    )


@router.post("/provisions")
def get_provisions(request: LegalQuestion):

    return execute_service(
        find_legal_provisions,
        request.question
    )


@router.post("/similar-cases")
def get_similar_cases(
    request: SimilarCaseRequest
):

    return execute_service(
        find_similar_cases,
        request.question,
        request.top_k
    )


@router.post("/summarize")
def summarize(request: SummaryRequest):

    return execute_service(
        summarize_document,
        request.document_id
    )


@router.post("/compare")
def compare(request: ComparisonRequest):

    return execute_service(
        compare_cases,
        request.case_one_id,
        request.case_two_id
    )