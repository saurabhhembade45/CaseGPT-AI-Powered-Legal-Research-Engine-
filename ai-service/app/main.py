
from fastapi import FastAPI
from contextlib import asynccontextmanager

from app.routes.search import router as search_router

from app.vectorstore.qdrant_store import (
    create_collection,
    close_qdrant_client
)


@asynccontextmanager
async def lifespan(app: FastAPI):

    try:
        create_collection()

        print("AI service started successfully")

        yield

    finally:
        close_qdrant_client()

        print("AI service stopped successfully")


app = FastAPI(
    title="CaseGPT AI Service",
    version="1.0.0",
    lifespan=lifespan
)


app.include_router(search_router)


@app.get("/")
def root():

    return {
        "message": "CaseGPT AI Service is running"
    }
