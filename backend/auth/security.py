from datetime import datetime, timedelta, timezone
from jose import jwt, JWTError
from jose.exceptions import ExpiredSignatureError
from passlib.context import CryptContext
import os
import logging
from fastapi import HTTPException, status
from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger(__name__)

SECRET_KEY = os.getenv("JWT_SECRET_KEY")
ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256").strip().upper()
JWT_ISSUER = os.getenv("JWT_ISSUER", "axel-api").strip()
JWT_AUDIENCE = os.getenv("JWT_AUDIENCE", "axel-client").strip()
_configured_access_minutes = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))

# AXEL currently issues HMAC JWTs. Do not let deployment configuration select
# an algorithm family that changes key interpretation or enables alg confusion.
if ALGORITHM != "HS256":
    raise RuntimeError("JWT_ALGORITHM must be HS256")
if not SECRET_KEY or len(SECRET_KEY.encode("utf-8")) < 32:
    raise RuntimeError("JWT_SECRET_KEY must contain at least 32 bytes")
if _configured_access_minutes < 1 or _configured_access_minutes > 1440:
    raise RuntimeError("ACCESS_TOKEN_EXPIRE_MINUTES must be between 1 and 1440")
ACCESS_TOKEN_EXPIRE_MINUTES = min(_configured_access_minutes, 30)

pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto"
)

def hash_password(password: str) -> str:

    return pwd_context.hash(password)

def verify_password(
    plain_password: str,
    hashed_password: str
    ) -> bool:

    return pwd_context.verify(
        plain_password,
        hashed_password
    )

def create_access_token(data: dict):
    to_encode = data.copy()
    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update(
        {
            "exp": expire,
            "iat": now,
            "iss": JWT_ISSUER,
            "aud": JWT_AUDIENCE,
        })

    encode_jwt = jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm = ALGORITHM
    )
    return encode_jwt

def verify_access_token(token: str):
    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=["HS256"],
            issuer=JWT_ISSUER,
            audience=JWT_AUDIENCE,
            options={"require_exp": True, "require_iat": True},
        )
        if not payload.get("iss") or not payload.get("aud"):
            raise JWTError("Required token claims are missing")
        user_id = payload.get("user_id")

        if user_id is None:
            raise JWTError

        return payload
    except ExpiredSignatureError:
        logger.warning("authentication rejected | category=expired_jwt")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your AXEL session has expired or is invalid. Please sign in again.",
        ) from None
    except JWTError:
        logger.warning("authentication rejected | category=invalid_jwt")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your AXEL session has expired or is invalid. Please sign in again."
        )
