from functools import lru_cache
from sentence_transformers import SentenceTransformer

from app.services.model_loader import load_model


MODEL_NAME = "BAAI/bge-small-en-v1.5"

EMBEDDING_DIMENSION = 384

QUERY_PREFIX = (
    "Represent this sentence for searching "
    "relevant passages: "
)


@lru_cache(maxsize=1)
def get_embedding_model():

    model = load_model(
        SentenceTransformer,
        MODEL_NAME,
        device="cpu"
    )

    return model


def validate_input_lengths(texts):

    model = get_embedding_model()

    for index, text in enumerate(texts):

        token_ids = model.tokenizer(
            text,
            truncation=False,
            verbose=False
        )["input_ids"]

        if len(token_ids) > model.max_seq_length:

            raise ValueError(
                f"Text {index} exceeds model token limit: "
                f"{len(token_ids)} tokens"
            )


def embed_documents(texts):

    model = get_embedding_model()

    validate_input_lengths(texts)

    embeddings = model.encode(
        texts,
        batch_size=16,
        normalize_embeddings=True,
        show_progress_bar=True
    )

    return embeddings.tolist()


def embed_query(query):

    model = get_embedding_model()

    formatted_query = QUERY_PREFIX + query

    validate_input_lengths([formatted_query])

    embedding = model.encode(
        formatted_query,
        normalize_embeddings=True,
        show_progress_bar=False
    )

    return embedding.tolist()