from fastapi import (
    APIRouter,
    HTTPException,
    status,
    Request,
    Response,
)
from fastapi.responses import JSONResponse
from datetime import datetime, timezone

from backend.schemas.auth import (
    SignupRequest,
    SigninRequest,
    AuthResponse
)

from backend.auth.service import (
    signup_user,
    signin_user
)
from backend.auth.sessions import revoke_refresh_session, rotate_refresh_session
from backend.security.rate_limit import rate_limiter
from backend.security.origins import trusted_origin
import logging


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)
logger = logging.getLogger(__name__)


def _enforce_auth_rate_limit(request: Request, email: str, route: str, limit: int, window_seconds: int):
    client_host = request.client.host if request.client else "unknown"
    allowed, retry_after = rate_limiter.allow(
        f"{client_host}:{email.strip().lower()}", route, limit, window_seconds
    )
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail="Too many authentication attempts. Please wait before trying again.",
            headers={"Retry-After": str(retry_after)},
        )


def _cookie_settings(request: Request) -> dict:
    origin = request.headers.get("origin")
    secure = origin is None or origin.startswith("https://")
    return {
        "httponly": True,
        "secure": secure,
        "samesite": "none" if secure else "lax",
        "path": "/auth",
    }


def _set_refresh_cookie(response: Response, request: Request, token: str, expires_at: datetime):
    settings = _cookie_settings(request)
    response.set_cookie(
        "axel_refresh",
        token,
        max_age=max(0, int((expires_at - datetime.now(timezone.utc)).total_seconds())),
        expires=expires_at,
        **settings,
    )
    if settings["secure"] and settings["samesite"] == "none":
        response.raw_headers = [
            (key, value + b"; Partitioned" if key.lower() == b"set-cookie" and value.startswith(b"axel_refresh=") else value)
            for key, value in response.raw_headers
        ]


def _require_trusted_origin(request: Request):
    if not trusted_origin(request.headers.get("origin")):
        raise HTTPException(status_code=403, detail="This session request has an untrusted origin.")


def _delete_refresh_cookie(response: Response, request: Request):
    settings = _cookie_settings(request)
    response.delete_cookie("axel_refresh", **settings)
    if settings["secure"] and settings["samesite"] == "none":
        response.raw_headers = [
            (key, value + b"; Partitioned" if key.lower() == b"set-cookie" and value.startswith(b"axel_refresh=") else value)
            for key, value in response.raw_headers
        ]


@router.post(
    "/signup",
    response_model=AuthResponse
)
async def signup(data: SignupRequest, request: Request, response: Response):

    _enforce_auth_rate_limit(request, str(data.email), "/auth/signup", 5, 60 * 60)

    try:
        result = await signup_user(data)
        await revoke_refresh_session(request.cookies.get("axel_refresh"))
        refresh_token = result.pop("_refresh_token")
        refresh_expires_at = result.pop("_refresh_expires_at")
        _set_refresh_cookie(response, request, refresh_token, refresh_expires_at)
        return result

    except HTTPException:
        raise

    except Exception as exc:
        logger.error("Signup failed | category=internal_error exception_type=%s", type(exc).__name__)

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create account. Please try again."
        )


@router.post(
    "/signin",
    response_model=AuthResponse
)
async def signin(data: SigninRequest, request: Request, response: Response):

    _enforce_auth_rate_limit(request, str(data.email), "/auth/signin", 10, 15 * 60)

    try:
        result = await signin_user(data)
        await revoke_refresh_session(request.cookies.get("axel_refresh"))
        refresh_token = result.pop("_refresh_token")
        refresh_expires_at = result.pop("_refresh_expires_at")
        _set_refresh_cookie(response, request, refresh_token, refresh_expires_at)
        return result

    except HTTPException:
        raise

    except Exception as exc:
        logger.error("Signin failed | category=internal_error exception_type=%s", type(exc).__name__)

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to sign in. Please try again."
        )


@router.post("/refresh")
async def refresh_session(request: Request, response: Response):
    _require_trusted_origin(request)
    refresh_token = request.cookies.get("axel_refresh")
    try:
        access_token, next_refresh_token, expires_at = await rotate_refresh_session(refresh_token or "")
    except HTTPException as error:
        if error.status_code == status.HTTP_401_UNAUTHORIZED:
            failed_response = JSONResponse(
                status_code=error.status_code,
                content={"detail": error.detail},
            )
            _delete_refresh_cookie(failed_response, request)
            return failed_response
        raise
    _set_refresh_cookie(response, request, next_refresh_token, expires_at)
    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/logout")
async def logout_session(request: Request, response: Response):
    _require_trusted_origin(request)
    await revoke_refresh_session(request.cookies.get("axel_refresh"))
    _delete_refresh_cookie(response, request)
    return {"success": True}
