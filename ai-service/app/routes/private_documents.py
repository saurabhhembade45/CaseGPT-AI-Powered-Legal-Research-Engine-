
import logging

from uuid import UUID

from fastapi import (
    APIRouter,
    Depends,
    HTTPException
)

from pydantic import (
    BaseModel,
    Field,
    ConfigDict
)

from app.config.internal_auth import (
    verify_internal_key
)

from app.private.ingestion import (
    process_private_pdf
)

from app.private.vectorstore import (
    index_private_chunks,
    delete_private_vectors
)

from app.private.rag import (
    ask_private_document
)


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/private-documents",

    tags=["Private Documents"],

    dependencies=[
        Depends(verify_internal_key)
    ]
)


class DocumentIdentity(BaseModel):

    model_config = ConfigDict(
        extra="forbid"
    )

    user_id: UUID

    document_id: UUID


class IngestionRequest(DocumentIdentity):

    storage_key: str = Field(
        pattern=r"^[a-f0-9-]{36}\.pdf$"
    )

    title: str = Field(
        min_length=1,
        max_length=255
    )


class PrivateQuestionRequest(DocumentIdentity):

    question: str = Field(
        min_length=1,
        max_length=1000
    )


@router.post("/ingest")
def ingest_document(
    request: IngestionRequest
):

    try:

        chunks, total_pages = process_private_pdf(
            storage_key=request.storage_key,
            document_id=str(request.document_id),
            user_id=str(request.user_id),
            title=request.title
        )

        total_chunks = index_private_chunks(
            chunks=chunks,
            user_id=str(request.user_id),
            document_id=str(request.document_id)
        )

        return {
            "success": True,
            "data": {
                "total_pages": total_pages,
                "total_chunks": total_chunks
            }
        }

    except (ValueError, FileNotFoundError):

        raise HTTPException(
            status_code=400,
            detail="Unable to process uploaded PDF"
        )

    except Exception:

        logger.exception(
            "Private document ingestion failed"
        )

        raise HTTPException(
            status_code=503,
            detail="Document ingestion unavailable"
        )


@router.post("/ask")
def ask_document(
    request: PrivateQuestionRequest
):

    try:

        result = ask_private_document(
            question=request.question,
            user_id=str(request.user_id),
            document_id=str(request.document_id)
        )

        return {
            "success": True,
            "data": result
        }

    except Exception:

        logger.exception(
            "Private document question failed"
        )

        raise HTTPException(
            status_code=503,
            detail="Private document Q&A unavailable"
        )


@router.post("/delete")
def delete_document_vectors(
    request: DocumentIdentity
):

    try:

        delete_private_vectors(
            user_id=str(request.user_id),
            document_id=str(request.document_id)
        )

        return {
            "success": True,
            "data": {
                "deleted": True
            }
        }

    except Exception:

        logger.exception(
            "Private vector deletion failed"
        )

        raise HTTPException(
            status_code=503,
            detail="Vector deletion unavailable"
        )
