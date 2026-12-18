from fastapi import FastAPI

from app.routes.search import (
    router as search_router
)

from app.routes.chat import (
    router as chat_router
)
from app.routes.legal import router as legal_router
from app.routes.private_documents import (
    router as private_documents_router
)
from app.routes.agents import (
    router as agents_router
)

app = FastAPI(
    title="CaseGPT AI Service",
    version="1.0.0"
)


@app.get("/health")
def health_check():

    return {
        "success": True,
        "message": "CaseGPT AI Service is running"
    }


app.include_router(search_router)

app.include_router(chat_router)

app.include_router(legal_router)

app.include_router(
    private_documents_router
)
app.include_router(agents_router)