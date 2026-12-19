
import re


def prepare_context(documents):

    context_parts = []
    sources = []

    for index, document in enumerate(
        documents,
        start=1
    ):

        source_id = f"S{index}"

        side = document.get("comparison_side")
        label = f"Case {side} - " if side else ""
        context_parts.append(
            f"[{source_id}]\n"
            f"Title: {label}{document['title']}\n"
            f"PDF Page: {document['page_number']}\n"
            f"Text:\n{document['text']}"
        )

        sources.append({
            "source_id": source_id,
            "document_id": document["document_id"],
            "chunk_id": document["chunk_id"],
            "title": document["title"],
            "page_number": document["page_number"],
            "category": document.get("category"),
            "source": document.get("source"),
            "source_url": document.get("source_url"),
            "score": document["score"]
        })

    context = "\n\n".join(context_parts)

    return context, sources


def extract_citations(answer, sources):

    # Step 1: Find individual and grouped citations

    citation_groups = re.findall(
        r"\[\s*(S\d+(?:\s*,\s*S\d+)*)\s*\]",
        answer
    )

    # Step 2: Extract individual source IDs

    cited_ids = []

    for group in citation_groups:

        source_ids = re.findall(r"S\d+", group)

        cited_ids.extend(source_ids)

    # Step 3: Remove duplicate source IDs

    cited_ids = list(
        dict.fromkeys(cited_ids)
    )

    # Step 4: Create source mapping

    source_map = {
        source["source_id"]: source
        for source in sources
    }

    # Step 5: Find valid citations

    valid_citations = [
        source_map[source_id]
        for source_id in cited_ids
        if source_id in source_map
    ]

    # Step 6: Find invalid citations

    invalid_citations = [
        source_id
        for source_id in cited_ids
        if source_id not in source_map
    ]

    return valid_citations, invalid_citations
