
from langchain_core.output_parsers import (
    StrOutputParser
)

from app.config.settings import RAG_TOP_K

from app.retrieval.semantic_search import (
    search_documents
)

from app.services.llm_service import get_llm

from app.services.citation_service import (
    prepare_context,
    extract_citations
)

from app.prompts.legal_prompt import legal_prompt


INSUFFICIENT_INFORMATION = (
    "Insufficient information in the "
    "available legal documents."
)


def generate_legal_answer(question):

    # Step 1: Retrieve relevant documents

    documents = search_documents(
        query=question,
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

    # Step 2: Prepare context and sources

    context, sources = prepare_context(
        documents
    )

    print("\n===== RETRIEVED CONTEXT =====")
    print(context)

    print("\n===== AVAILABLE SOURCES =====")
    print(sources)

    # Step 3: Load LLM

    llm = get_llm()

    # Step 4: Create LangChain pipeline

    chain = (
        legal_prompt
        | llm
        | StrOutputParser()
    )

    # Step 5: Generate answer

    answer = chain.invoke({
        "context": context,
        "question": question
    }).strip()

    print("\n===== GENERATED ANSWER =====")
    print(answer)

    # Step 6: Process citations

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

    # Step 7: Reject unsupported citation IDs

    if invalid_citations or not citations:

        print("\n===== VALIDATION FAILED =====")

        return {
            "answer": INSUFFICIENT_INFORMATION,
            "citations": [],
            "retrieved_count": len(documents),
            "citation_status": "unverified"
        }

    # Step 8: Return answer and citations

    print("\n===== VALIDATION SUCCESSFUL =====")

    return {
        "answer": answer,
        "citations": citations,
        "retrieved_count": len(documents),
        "citation_status": "source_ids_validated"
    }
