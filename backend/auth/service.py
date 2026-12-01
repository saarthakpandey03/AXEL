from datetime import datetime, timezone

from fastapi import HTTPException, status

from backend.schemas.auth import SignupRequest, SigninRequest
from backend.database.mongo import users_collection
from backend.auth.security import (
    hash_password,
    verify_password,
)
from backend.auth.sessions import issue_auth_tokens


async def signup_user(data: SignupRequest):

    # Check if email already exists
    existing_user = await users_collection.find_one(
        {
            "email": data.email
        }
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unable to create account with those details."
        )

    # Hash password
    hashed_password = hash_password(
        data.password
    )

    # Create user document
    user = {
        "name": data.name,
        "email": data.email,
        "password": hashed_password,
        "provider": "local",
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
    }

    # Insert user into MongoDB
    result = await users_collection.insert_one(
        user
    )

    user["_id"] = result.inserted_id
    tokens = await issue_auth_tokens(user)

    return {
        "success": True,
        "access_token": tokens["access_token"],
        "_refresh_token": tokens["refresh_token"],
        "_refresh_expires_at": tokens["refresh_expires_at"],
        "token_type": "bearer",
        "user": {
            "id": str(result.inserted_id),
            "name": data.name,
            "email": data.email,
        },
    }


async def signin_user(data: SigninRequest):

    user = await users_collection.find_one(
        {
            "email": data.email
        }
    )

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    if not verify_password(
        data.password,
        user["password"]
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    tokens = await issue_auth_tokens(user)

    return {
        "success": True,
        "access_token": tokens["access_token"],
        "_refresh_token": tokens["refresh_token"],
        "_refresh_expires_at": tokens["refresh_expires_at"],
        "token_type": "bearer",
        "user": {
            "id": str(user["_id"]),
            "name": user["name"],
            "email": user["email"],
        },
    }
