
from langchain_core.output_parsers import (
    StrOutputParser
)

from app.config.settings import RAG_TOP_K

from app.retrieval.hybrid_search import (
    hybrid_search
)

from app.services.llm_service import get_llm

from app.services.citation_service import (
    prepare_context,
    extract_citations
)

from app.prompts.legal_prompt import legal_prompt

from app.services.history_service import (
    rewrite_question
)


INSUFFICIENT_INFORMATION = (
    "Insufficient information in the "
    "available legal documents."
)


def generate_legal_answer(question, history=None):

    # Step 1: Rewrite question using history

    standalone_question = rewrite_question(
        question,
        history
    )

    print("\n===== ORIGINAL QUESTION =====")
    print(question)

    print("\n===== STANDALONE QUESTION =====")
    print(standalone_question)

    # Step 2: Retrieve relevant documents

    documents = hybrid_search(
        query=standalone_question,
        top_k=RAG_TOP_K
    )

    print("\n===== RETRIEVED DOCUMENTS =====")
    print("Total documents:", len(documents))

    if not documents:

        return {
            "answer": INSUFFICIENT_INFORMATION,
            "citations": [],
            "retrieved_count": 0,
            "citation_status": "insufficient_context"
        }

    # Step 3: Prepare context and sources

    context, sources = prepare_context(
        documents
    )

    print("\n===== RETRIEVED CONTEXT =====")
    print(context)

    print("\n===== AVAILABLE SOURCES =====")
    print(sources)

    # Step 4: Load LLM

    llm = get_llm()

    # Step 5: Create LangChain pipeline

    chain = (
        legal_prompt
        | llm
        | StrOutputParser()
    )

    # Step 6: Generate answer

    answer = chain.invoke({
        "context": context,
        "question": standalone_question
    }).strip()

    print("\n===== GENERATED ANSWER =====")
    print(answer)

    # Step 7: Process citations

    citations, invalid_citations = (
        extract_citations(
            answer,
            sources
        )
    )

    print("\n===== VALID CITATIONS =====")
    print(citations)

    print("\n===== INVALID CITATIONS =====")
    print(invalid_citations)

    # Step 8: Reject unsupported citation IDs

    if invalid_citations or not citations:

        print("\n===== VALIDATION FAILED =====")

        return {
            "answer": INSUFFICIENT_INFORMATION,
            "citations": [],
            "retrieved_count": len(documents),
            "citation_status": "unverified"
        }

    # Step 9: Return answer and citations

    print("\n===== VALIDATION SUCCESSFUL =====")

    return {
        "answer": answer,
        "citations": citations,
        "retrieved_count": len(documents),
        "citation_status": "source_ids_validated"
    }
