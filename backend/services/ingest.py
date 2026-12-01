import asyncio

from backend.core.rag import index_document
from backend.core.session import add_loaded_collection


class FileExtractionError(ValueError):
    """An uploaded file could not be parsed as readable content."""


async def ingest_youtube(session_id: str, owner_id: str, url: str, gemini_api_key: str | None = None):

    from backend.loaders.youtube import load as load_yt

    text = await asyncio.to_thread(load_yt, url)

    if not text.strip():
        return {
            "status": "error",
            "message": "No content found in YouTube video."
        }

    index_result = await asyncio.to_thread(
        index_document,
        text=text,
        collection_name="youtube_data",
        session_id=session_id,
        owner_id=owner_id,
        gemini_api_key=gemini_api_key,
    )

    await add_loaded_collection(
        session_id,
        index_result["collection_name"],
        owner_id,
    )

    return {
        "status": "success",
        "source": "youtube",
        "message": "YouTube indexed successfully."
    }


async def ingest_website(session_id: str, owner_id: str, url: str, gemini_api_key: str | None = None):

    from backend.loaders.website import load as load_website

    text = await asyncio.to_thread(load_website, url)

    if not text.strip():
        return {
            "status": "error",
            "message": "No content found on website."
        }

    index_result = await asyncio.to_thread(
        index_document,
        text=text,
        collection_name="website_data",
        session_id=session_id,
        owner_id=owner_id,
        gemini_api_key=gemini_api_key,
    )

    await add_loaded_collection(
        session_id,
        index_result["collection_name"],
        owner_id,
    )

    return {
        "status": "success",
        "source": "website",
        "message": "Website indexed successfully."
    }


async def ingest_document(
    session_id: str,
    owner_id: str,
    file_path: str,
    filename: str | None = None,
    gemini_api_key: str | None = None,
):

    from backend.loaders.document import load as load_document

    try:
        text = await asyncio.to_thread(load_document, file_path)
    except Exception as error:
        raise FileExtractionError(str(error)) from error

    if not text.strip():
        raise FileExtractionError("Document is empty.")

    index_result = await asyncio.to_thread(
        index_document,
        text=text,
        collection_name="document_data",
        session_id=session_id,
        owner_id=owner_id,
        filename=filename or file_path.rsplit("/", 1)[-1],
        file_type=file_path.rsplit(".", 1)[-1].lower(),
        gemini_api_key=gemini_api_key,
    )

    try:
        await add_loaded_collection(session_id, index_result["collection_name"], owner_id)
    except Exception:
        from backend.database.vectorDB import delete_indexed_document
        from backend.core.session import remove_loaded_collection
        await asyncio.to_thread(
            delete_indexed_document,
            index_result["collection_name"],
            index_result["document_id"],
            session_id,
            owner_id,
        )
        await remove_loaded_collection(session_id, index_result["collection_name"], owner_id)
        raise

    return {
        "status": "success",
        "source": "document",
        "message": "Document indexed successfully.",
        "index": index_result,
    }


async def ingest_github(session_id: str, owner_id: str, url: str, gemini_api_key: str | None = None):

    from backend.loaders.github import load as load_github

    text = await asyncio.to_thread(load_github, url)

    if not text.strip():
        return {
            "status": "error",
            "message": "No code found in repository."
        }

    index_result = await asyncio.to_thread(
        index_document,
        text=text,
        collection_name="github_data",
        session_id=session_id,
        owner_id=owner_id,
        gemini_api_key=gemini_api_key,
    )

    await add_loaded_collection(
        session_id,
        index_result["collection_name"],
        owner_id,
    )

    return {
        "status": "success",
        "source": "github",
        "message": "GitHub repository indexed successfully."
    }


async def ingest_folder(session_id: str, owner_id: str, folder_path: str, gemini_api_key: str | None = None):

    from backend.loaders.folder import load as load_folder

    text = await asyncio.to_thread(load_folder, folder_path)

    if not text.strip():
        return {
            "status": "error",
            "message": "Folder contains no readable files."
        }

    index_result = await asyncio.to_thread(
        index_document,
        text=text,
        collection_name="folder_data",
        session_id=session_id,
        owner_id=owner_id,
        gemini_api_key=gemini_api_key,
    )

    await add_loaded_collection(
        session_id,
        index_result["collection_name"],
        owner_id,
    )

    return {
        "status": "success",
        "source": "folder",
        "message": "Folder indexed successfully."
    }


async def ingest_image(
    session_id: str,
    owner_id: str,
    image_path: str,
    provider: str = "gemini",
    model: str | None = None,
    instruction: str = "Describe this image.",
    filename: str | None = None,
    provider_keys: dict | None = None,
):

    from backend.vision.image import load as load_image

    text = await load_image(
        image_path,
        provider=provider,
        model=model,
        instruction=instruction,
        provider_keys=provider_keys,
    )

    if not text.strip():
        raise RuntimeError("Unable to understand image.")

    index_result = await asyncio.to_thread(
        index_document,
        text=text,
        collection_name="image_data",
        session_id=session_id,
        owner_id=owner_id,
        filename=filename or image_path.rsplit("/", 1)[-1],
        file_type=image_path.rsplit(".", 1)[-1].lower(),
        gemini_api_key=((provider_keys or {}).get("gemini") or {}).get("api_key"),
    )

    try:
        await add_loaded_collection(session_id, index_result["collection_name"], owner_id)
    except Exception:
        from backend.database.vectorDB import delete_indexed_document
        from backend.core.session import remove_loaded_collection
        await asyncio.to_thread(
            delete_indexed_document,
            index_result["collection_name"],
            index_result["document_id"],
            session_id,
            owner_id,
        )
        await remove_loaded_collection(session_id, index_result["collection_name"], owner_id)
        raise

    return {
        "status": "success",
        "source": "image",
        "message": "Image indexed successfully.",
        "index": index_result,
    }
