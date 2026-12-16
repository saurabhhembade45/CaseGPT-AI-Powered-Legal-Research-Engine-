from app.services.llm_service import get_llm


def generate_structured_output(
    schema,
    prompt,
    inputs
):

    llm = get_llm()

    structured_llm = llm.with_structured_output(
        schema
    )

    chain = prompt | structured_llm

    result = chain.invoke(inputs)

    return schema.model_validate(result)


def validate_source_ids(source_ids, sources):

    source_map = {
        source["source_id"]: source
        for source in sources
    }

    unique_ids = list(
        dict.fromkeys(source_ids)
    )

    if not unique_ids:
        raise ValueError(
            "No supporting citations generated"
        )

    invalid_ids = [
        source_id
        for source_id in unique_ids
        if source_id not in source_map
    ]

    if invalid_ids:
        raise ValueError(
            "Invalid source citations generated"
        )

    return [
        source_map[source_id]
        for source_id in unique_ids
    ]