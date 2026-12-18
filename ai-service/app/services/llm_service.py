
from functools import lru_cache

from langchain_google_genai import ChatGoogleGenerativeAI

from app.config.settings import (
    GOOGLE_API_KEY,
    GEMINI_MODEL,
    LLM_TEMPERATURE
)


@lru_cache(maxsize=1)
def get_llm():

    if not GOOGLE_API_KEY:
        raise ValueError(
            "GOOGLE_API_KEY is not configured"
        )

    llm = ChatGoogleGenerativeAI(
        api_key=GOOGLE_API_KEY,
        model=GEMINI_MODEL,
        max_tokens=1500,
        timeout=30,
        max_retries=3
    )

    return llm
