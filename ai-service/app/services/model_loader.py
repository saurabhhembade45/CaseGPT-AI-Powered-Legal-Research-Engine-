"""Prefer installed retrieval weights without contacting the Hub on every start."""

from huggingface_hub.errors import LocalEntryNotFoundError


def load_model(factory, model_id, **options):
    try:
        return factory(model_id, local_files_only=True, **options)
    except (OSError, LocalEntryNotFoundError):
        # A new installation or a changed model may still need its first download.
        return factory(model_id, **options)
