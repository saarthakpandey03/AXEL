from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import logging

from backend.auth.security import verify_access_token

_bearer_scheme = HTTPBearer(auto_error=False)
logger = logging.getLogger(__name__)


def require_authenticated_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
):
    if not credentials or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        logger.warning("authentication rejected | category=missing_bearer")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )
    return verify_access_token(credentials.credentials)
