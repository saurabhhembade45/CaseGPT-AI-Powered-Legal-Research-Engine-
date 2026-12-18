from langchain_core.output_parsers import (
    StrOutputParser
)

from app.private.retrieval import (
    search_private_document
)

from app.services.llm_service import get_llm

from app.services.citation_service import (
    prepare_context,
    extract_citations
)

from app.prompts.private_prompt import (
    private_prompt
)


INSUFFICIENT_INFORMATION = (
    "Insufficient information in the uploaded document."
)


def ask_private_document(
    question,
    user_id,
    document_id
):

    documents = search_private_document(
        query=question,
        user_id=user_id,
        document_id=document_id
    )

    if not documents:

        return {
            "answer": INSUFFICIENT_INFORMATION,
            "citations": [],
            "retrieved_count": 0,
            "citation_status": "insufficient_context"
        }

    context, sources = prepare_context(
        documents
    )

    chain = (
        private_prompt
        | get_llm()
        | StrOutputParser()
    )

    answer = chain.invoke({
        "context": context,
        "question": question
    }).strip()

    citations, invalid_citations = (
        extract_citations(
            answer,
            sources
        )
    )

    if invalid_citations or not citations:

        return {
            "answer": INSUFFICIENT_INFORMATION,
            "citations": [],
            "retrieved_count": len(documents),
            "citation_status": "unverified"
        }

    return {
        "answer": answer,
        "citations": citations,
        "retrieved_count": len(documents),
        "citation_status": "source_ids_validated"
    }