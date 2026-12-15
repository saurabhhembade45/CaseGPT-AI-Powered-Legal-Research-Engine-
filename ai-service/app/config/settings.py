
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