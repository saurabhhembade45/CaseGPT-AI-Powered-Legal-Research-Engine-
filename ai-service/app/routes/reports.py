import logging

from typing import Any

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Response
)

from pydantic import (
    BaseModel,
    Field,
    ConfigDict
)

from app.config.internal_auth import verify_internal_key

from app.reports.workflow import generate_research_report

from app.reports.pdf_generator import generate_report_pdf

from app.reports.schema import ResearchReport


logger = logging.getLogger(__name__)


router = APIRouter(

    prefix="/reports",

    tags=["Research Reports"],

    dependencies=[
        Depends(verify_internal_key)
    ]

)


class ReportRequest(BaseModel):

    model_config = ConfigDict(

        extra="forbid",

        str_strip_whitespace=True

    )

    question: str = Field(
        min_length=1,
        max_length=1000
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


class ReportPDFRequest(BaseModel):

    model_config = ConfigDict(extra="forbid")

    title: str = Field(
        min_length=1,
        max_length=200
    )

    question: str = Field(
        min_length=1,
        max_length=1000
    )

    content: ResearchReport

    citations: list[dict[str, Any]] = Field(
        min_length=1,
        max_length=200
    )

    verification_status: str

    created_at: str


@router.post("/generate")
def generate_report(request: ReportRequest):

    try:

        result = generate_research_report(
            **request.model_dump()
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

    except ValueError:

        raise HTTPException(
            status_code=422,
            detail="Unable to generate supported report"
        )

    except Exception:

        logger.error(
            "Research report generation failed"
        )

        raise HTTPException(
            status_code=503,
            detail="Report service unavailable"
        )


@router.post("/pdf")
def create_pdf(request: ReportPDFRequest):

    try:

        buffer = generate_report_pdf(
            request.model_dump()
        )

        return Response(

            content=buffer.getvalue(),

            media_type="application/pdf",

            headers={

                "Content-Disposition":
                    'attachment; filename="research-report.pdf"',

                "Cache-Control": "no-store"

            }

        )

    except Exception:

        logger.error(
            "PDF generation failed"
        )

        raise HTTPException(
            status_code=500,
            detail="PDF generation failed"
        )