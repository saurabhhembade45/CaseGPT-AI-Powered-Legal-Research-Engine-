
from fastapi import APIRouter, Query

from app.retrieval.semantic_search import (
    search_documents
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
