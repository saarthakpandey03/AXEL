from datetime import datetime, timezone

from backend.database.mongo import sessions_collection


# =========================================================
# DATABASE
# =========================================================



# =========================================================
# SESSION KEY
# =========================================================

def get_session_key(session_id: str) -> str:
    return session_id


def _owned_query(session_id: str, user_id: str) -> dict | None:
    if not session_id or not user_id:
        return None
    return {"_id": session_id, "owner_id": str(user_id), "ownership_verified": True}


# =========================================================
# GET / CREATE SESSION
# =========================================================

async def get_session(
    session_id: str,
    user_id: str,
):

    query = _owned_query(session_id, user_id)
    if not query:
        return None

    session = await sessions_collection.find_one(query)

    return session


async def create_session(
    session_id: str,
    user_id: str,
):

    if not session_id:
        return None

    from backend.core.usage import ensure_session_owner
    await ensure_session_owner(session_id, user_id)
    return await get_session(session_id, user_id)


# =========================================================
# ACTIVE COLLECTION
# =========================================================

async def set_active_collection(
    session_id: str,
    collection: str,
    user_id: str,
):

    query = _owned_query(session_id, user_id)
    if not query:
        return

    await sessions_collection.update_one(
        query,
        {
            "$set": {
                "active_collection": collection
            }
        }
    )


async def get_active_collection(
    session_id: str,
    user_id: str,
):

    query = _owned_query(session_id, user_id)
    if not query:
        return None

    session = await sessions_collection.find_one(
        query,
        {
            "active_collection": 1
        }
    )

    if not session:
        return None

    return session.get(
        "active_collection"
    )


# =========================================================
# LOADED COLLECTIONS
# =========================================================

async def add_loaded_collection(
    session_id: str,
    collection: str,
    user_id: str,
):

    query = _owned_query(session_id, user_id)
    if not query or not collection:
        return

    from backend.database.vectorDB import versioned_collection_name
    collection = versioned_collection_name(collection)

    await sessions_collection.update_one(
        query,
        {
            "$addToSet": {
                "loaded_collections": collection
            }
        }
    )


async def remove_loaded_collection(session_id: str, collection: str, user_id: str):
    query = _owned_query(session_id, user_id)
    if not query or not collection:
        return
    from backend.database.vectorDB import versioned_collection_name
    await sessions_collection.update_one(
        query,
        {"$pull": {"loaded_collections": versioned_collection_name(collection)}},
    )


async def get_loaded_collections(
    session_id: str,
    user_id: str,
) -> list:

    query = _owned_query(session_id, user_id)
    if not query:
        return []

    session = await sessions_collection.find_one(
        query,
        {
            "loaded_collections": 1
        }
    )


    if not session:
        return []

    collections = session.get(
        "loaded_collections",
        []
    )

    return (
        collections
        if isinstance(collections, list)
        else []
    )


async def save_attachment_metadata(session_id: str, attachment: dict, user_id: str):
    query = _owned_query(session_id, user_id)
    if not query or not attachment.get("id"):
        return
    await sessions_collection.update_one(
        query,
        {"$set": {f"attachments.{attachment['id']}": attachment}},
    )


async def get_attachment_metadata(session_id: str, attachment_id: str, user_id: str):
    query = _owned_query(session_id, user_id)
    if not query or not attachment_id:
        return None
    session = await sessions_collection.find_one(
        query,
        {f"attachments.{attachment_id}": 1},
    )
    return (session or {}).get("attachments", {}).get(attachment_id)


async def delete_attachment_metadata(session_id: str, attachment_id: str, user_id: str):
    query = _owned_query(session_id, user_id)
    if not query or not attachment_id:
        return
    await sessions_collection.update_one(
        query,
        {"$unset": {f"attachments.{attachment_id}": ""}},
    )


# =========================================================
# CONVERSATION HISTORY
# =========================================================

async def set_history(
    session_id: str,
    history: list,
    user_id: str,
):

    query = _owned_query(session_id, user_id)
    if not query:
        return

    if not isinstance(history, list):
        history = []

    await sessions_collection.update_one(
        query,
        {
            "$set": {
                "history": history[-20:],
                "updated_at": datetime.now(timezone.utc),
            }
        }
    )


async def get_history(
    session_id: str,
    user_id: str,
) -> list:

    query = _owned_query(session_id, user_id)
    if not query:
        return []

    session = await sessions_collection.find_one(
        query,
        {
            "history": 1
        }
    )

    if not session:
        return []

    history = session.get(
        "history",
        []
    )

    return (
        history
        if isinstance(history, list)
        else []
    )


# =========================================================
# ADD MESSAGE
# =========================================================

async def add_message(
    session_id: str,
    role: str,
    content: str,
    user_id: str,
):

    query = _owned_query(session_id, user_id)
    if not query:
        return

    if not content:
        return

    message = {
        "role": role,
        "content": content
    }

    await sessions_collection.update_one(
        query,
        {
            "$push": {
                "history": {
                    "$each": [message],
                    "$slice": -20
                }
            }
        }
    )


# =========================================================
# CLEAR HISTORY
# =========================================================

async def clear_history(
    session_id: str,
    user_id: str,
):

    query = _owned_query(session_id, user_id)
    if not query:
        return

    await sessions_collection.update_one(
        query,
        {
            "$set": {
                "history": []
            }
        }
    )


# =========================================================
# BUILD CONTEXT
# =========================================================

async def build_context(
    session_id: str,
    user_id: str,
    limit: int | None = None
):

    if not session_id:
        return ""

    history = await get_history(session_id, user_id)

    if not isinstance(
        history,
        list
    ):
        return ""

    if limit is not None and limit > 0:
        history = history[-limit:]

    context_parts = []

    for message in history:

        if not isinstance(
            message,
            dict
        ):
            continue

        role = message.get(
            "role",
            "user"
        )

        content = message.get(
            "content",
            ""
        )

        if not content:
            continue

        context_parts.append(
            f"{role.capitalize()}: {content}"
        )

    return "\n".join(
        context_parts
    )


# =========================================================
# CLEAR SESSION
# =========================================================

async def clear_session(
    session_id: str,
    user_id: str,
):

    query = _owned_query(session_id, user_id)
    if not query:
        return

    await sessions_collection.delete_one(
        query
    )
