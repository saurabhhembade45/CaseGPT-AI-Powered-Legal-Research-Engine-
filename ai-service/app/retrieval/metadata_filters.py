from qdrant_client.models import (
    Filter,
    FieldCondition,
    MatchValue
)


ALLOWED_FILTERS = {
    "title",
    "category",
    "document_type",
    "jurisdiction",
    "year"
}


def validate_filters(filters):

    filters = filters or {}

    for key, value in filters.items():

        if key not in ALLOWED_FILTERS:
            raise ValueError(
                f"Unsupported filter: {key}"
            )

        if key == "year":

            if type(value) is not int:
                raise ValueError(
                    "Year must be an integer"
                )

        elif not isinstance(value, str):

            raise ValueError(
                f"{key} must be a string"
            )

    return filters


def build_qdrant_filter(filters):

    filters = validate_filters(filters)

    if not filters:
        return None

    conditions = [
        FieldCondition(
            key=key,
            match=MatchValue(value=value)
        )
        for key, value in filters.items()
    ]

    return Filter(must=conditions)


def matches_filters(document, filters):

    filters = validate_filters(filters)

    return all(
        document.get(key) == value
        for key, value in filters.items()
    )