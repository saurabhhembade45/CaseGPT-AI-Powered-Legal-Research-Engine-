from fastapi import Depends, FastAPI
from app.config.internal_auth import verify_internal_key

from app.routes.search import router as search_router
from app.routes.chat import router as chat_router
from app.routes.legal import router as legal_router
from app.routes.private_documents import router as private_documents_router
from app.routes.agents import router as agents_router
from app.routes.catalog import router as catalog_router
from app.routes.reports import router as reports_router


# Create FastAPI application
app = FastAPI(
    title="CaseGPT AI Service",
    version="1.0.0"
)


# Health check
@app.get("/health")
def health_check():

    return {
        "success": True,
        "message": "CaseGPT AI Service is running"
    }


# Register all routers
internal = [Depends(verify_internal_key)]
app.include_router(search_router, dependencies=internal)
app.include_router(chat_router, dependencies=internal)
app.include_router(legal_router, dependencies=internal)
app.include_router(private_documents_router)
app.include_router(agents_router)
app.include_router(catalog_router)
app.include_router(reports_router)