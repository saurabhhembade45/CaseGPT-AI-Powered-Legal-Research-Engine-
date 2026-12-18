
import os

from pathlib import Path
from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parents[2]

load_dotenv(BASE_DIR / ".env")


GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")

GEMINI_MODEL = os.getenv(
    "GEMINI_MODEL",
    "gemini-3.5-flash-lite"
)

LLM_TEMPERATURE = float(
    os.getenv("LLM_TEMPERATURE", "0.1")
)

RAG_TOP_K = int(
    os.getenv("RAG_TOP_K", "5")
)

SEMANTIC_TOP_K = int(
    os.getenv("SEMANTIC_TOP_K", "20")
)

KEYWORD_TOP_K = int(
    os.getenv("KEYWORD_TOP_K", "20")
)

RRF_K = int(
    os.getenv("RRF_K", "60")
)

RERANKER_MODEL = os.getenv(
    "RERANKER_MODEL",
    "cross-encoder/ms-marco-MiniLM-L-6-v2"
)

RERANK_TOP_K = int(
    os.getenv("RERANK_TOP_K", "5")
)

INTERNAL_SERVICE_KEY = os.getenv(
    "INTERNAL_SERVICE_KEY"
)

PRIVATE_COLLECTION_NAME = os.getenv(
    "PRIVATE_COLLECTION_NAME",
    "private_legal_documents"
)

PRIVATE_MAX_PAGES = int(
    os.getenv("PRIVATE_MAX_PAGES", "100")
)

PRIVATE_MAX_CHUNKS = int(
    os.getenv("PRIVATE_MAX_CHUNKS", "1000")
)

PRIVATE_RAG_TOP_K = int(
    os.getenv("PRIVATE_RAG_TOP_K", "5")
)

AGENT_MAX_RETRIES = min(
    2,
    max(
        0,
        int(os.getenv("AGENT_MAX_RETRIES", "1"))
    )
)
