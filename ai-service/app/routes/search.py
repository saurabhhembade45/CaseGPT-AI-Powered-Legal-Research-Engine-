
from fastapi import APIRouter, Query, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from app.retrieval.semantic_search import (
    search_documents
)

from app.retrieval.hybrid_search import (
    hybrid_search
)


router = APIRouter(
    prefix="/search",
    tags=["Search"]
)


@router.get("/semantic")
def semantic_search(
    query: str = Query(..., min_length=1),
    top_k: int = Query(5, ge=1, le=20)
):

    results = search_documents(
        query=query,
        top_k=top_k
    )

    return {
        "query": query,
        "total_results": len(results),
        "results": results
    }


class SearchRequest(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )

    query: str = Field(min_length=1)

    top_k: int = Field(
        default=5,
        ge=1,
        le=20
    )


class SearchFilters(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )

    title: str | None = None
    category: str | None = None
    document_type: str | None = None
    jurisdiction: str | None = None

    year: int | None = Field(
        default=None,
        ge=1,
        le=2100
    )


class HybridSearchRequest(SearchRequest):

    filters: SearchFilters | None = None


@router.post("/hybrid")
def hybrid_search_endpoint(
    request: HybridSearchRequest
):

    try:

        filters = (
            request.filters.model_dump(
                exclude_none=True
            )
            if request.filters
            else None
        )

        results = hybrid_search(
            query=request.query,
            top_k=request.top_k,
            filters=filters
        )

        return {
            "success": True,
            "query": request.query,
            "total_results": len(results),
            "data": results
        }

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception:

        raise HTTPException(
            status_code=503,
            detail="Hybrid search is unavailable"
        )
