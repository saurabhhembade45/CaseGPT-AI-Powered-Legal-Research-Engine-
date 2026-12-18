import secrets

from fastapi import Header, HTTPException

from app.config.settings import (
    INTERNAL_SERVICE_KEY
)


def verify_internal_key(
    x_internal_key: str | None = Header(
        default=None
    )
):

    if not INTERNAL_SERVICE_KEY:

        raise HTTPException(
            status_code=503,
            detail="Internal authentication unavailable"
        )

    if (
        not x_internal_key
        or not secrets.compare_digest(
            x_internal_key,
            INTERNAL_SERVICE_KEY
        )
    ):

        raise HTTPException(
            status_code=401,
            detail="Unauthorized internal request"
        )