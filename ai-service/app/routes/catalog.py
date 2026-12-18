from fastapi import APIRouter, Depends, HTTPException

from app.config.internal_auth import verify_internal_key

from app.services.document_service import get_document


router = APIRouter(
    prefix="/catalog",
    tags=["Document Catalog"],
    dependencies=[Depends(verify_internal_key)]
)


@router.get("/{document_id}")
def get_document_metadata(document_id: str):

    try:

        document = get_document(document_id)

        metadata = document["metadata"]

        return {
            "success": True,
            "data": {
                "document_id": document_id,
                "title": metadata["title"],
                "category": metadata.get("category"),
                "source_url": metadata.get("source_url")
            }
        }

    except LookupError:

        raise HTTPException(
            status_code=404,
            detail="Legal document not found"
        )