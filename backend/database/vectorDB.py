import os
import uuid
import logging
import re

import chromadb
from dotenv import load_dotenv
from google import genai
from google.genai import types
from backend.core.provider_keys import create_gemini_client

logger = logging.getLogger(__name__)

EMBEDDING_MODEL = "gemini-embedding-001"
EMBEDDING_DIMENSION = 3072
COLLECTION_VERSION = "gemini_embedding_001_3072_v1"


class EmbeddingMigrationRequiredError(RuntimeError):
    pass


def versioned_collection_name(name: str) -> str:
    suffix = f"_{COLLECTION_VERSION}"
    return name if name.endswith(suffix) else f"{name}{suffix}"


def owner_session_filter(session_id: str, owner_id: str) -> dict:
    """Chroma filter that excludes legacy vectors without verified owner metadata."""
    if not session_id or not owner_id:
        raise ValueError("Both session and authenticated owner are required for vector access.")
    return {"$and": [{"session_id": session_id}, {"owner_id": owner_id}]}


# =========================================================
# ENVIRONMENT
# =========================================================

load_dotenv()


# =========================================================
# GEMINI CLIENT
# =========================================================

_gemini_client = None


def get_gemini_client():

    global _gemini_client


    if _gemini_client is None:

        api_key = os.getenv(
            "GEMINI_API_KEY"
        )


        if not api_key:

            raise RuntimeError(
                "GEMINI_API_KEY is not configured."
            )


        _gemini_client = genai.Client(
            api_key=api_key
        )


    return _gemini_client


# =========================================================
# CHROMA CLIENT
# =========================================================

def get_client():

    return chromadb.PersistentClient(
        path="./myDB"
    )


# =========================================================
# COLLECTION
# =========================================================

def get_collection(
    collection_name: str
):

    client = get_client()


    return client.get_or_create_collection(
        name=collection_name,
        embedding_function=None
    )


# =========================================================
# CREATE GEMINI EMBEDDINGS
# =========================================================

def create_embeddings(
    texts: list[str],
    task_type: str = "RETRIEVAL_DOCUMENT",
    api_key: str | None = None,
):

    if not texts:

        return []


    client = create_gemini_client(api_key) if api_key else get_gemini_client()


    print(
        f"[RAG] Creating embeddings for "
        f"{len(texts)} texts..."
    )


    try:
        response = client.models.embed_content(
            model=EMBEDDING_MODEL,
            contents=texts,
            config=types.EmbedContentConfig(
                task_type=task_type,
                output_dimensionality=EMBEDDING_DIMENSION,
            ),
        )
    finally:
        if api_key:
            client.close()


    embeddings = []


    for index, embedding in enumerate(response.embeddings):
        values = list(embedding.values or [])
        if len(values) != EMBEDDING_DIMENSION:
            raise ValueError(
                f"Embedding {index} has dimension {len(values)}; "
                f"expected {EMBEDDING_DIMENSION} from {EMBEDDING_MODEL}."
            )
        embeddings.append(values)

    if len(embeddings) != len(texts):
        raise ValueError(
            f"Embedding count mismatch: received {len(embeddings)} "
            f"for {len(texts)} text chunks."
        )


    return embeddings


# =========================================================
# CREATE VECTOR DATABASE
# =========================================================

def create_vector_db(
    chunks,
    model=None,
    collection_name: str = "default",
    session_id: str = "",
    owner_id: str = "",
    filename: str = "",
    file_type: str = "",
    gemini_api_key: str | None = None,
):

    if not chunks:

        print(
            "[RAG] No chunks to store."
        )

        return None

    if not session_id or not owner_id:
        raise ValueError("Both session and authenticated owner are required to index documents.")


    legacy_name = collection_name
    collection_name = versioned_collection_name(collection_name)
    client = get_client()
    existing = {getattr(item, "name", str(item)) for item in client.list_collections()}
    if legacy_name in existing and collection_name not in existing:
        logger.warning(
            "Embedding collection migration: preserving legacy collection '%s'; "
            "new vectors will use '%s'. Re-index legacy documents from source files.",
            legacy_name,
            collection_name,
        )
    collection = client.get_or_create_collection(
        name=collection_name,
        embedding_function=None,
        metadata={"embedding_model": EMBEDDING_MODEL, "embedding_dimension": EMBEDDING_DIMENSION},
    )


    print(
        f"[RAG] Storing "
        f"{len(chunks)} chunks..."
    )


    # =====================================================
    # CREATE EMBEDDINGS USING GEMINI
    # =====================================================

    embeddings = create_embeddings(
        chunks,
        api_key=gemini_api_key,
    )


    if not embeddings:

        raise RuntimeError(
            "Failed to create embeddings."
        )


    # =====================================================
    # UNIQUE DOCUMENT ID
    # =====================================================

    document_id = str(
        uuid.uuid4()
    )


    ids = []

    documents = []

    metadatas = []
    current_page = None
    current_slide = None
    current_sheet = None


    for i, chunk in enumerate(chunks):

        ids.append(
            f"{document_id}_{i}"
        )


        documents.append(
            chunk
        )


        metadata = {
            "document_id": document_id,
            "session_id": session_id,
            "owner_id": owner_id,
            "source": collection_name,
            "filename": filename or "",
            "file_type": file_type or "",
        }
        page = re.search(r"\[Page\s+(\d+)\]", chunk, re.IGNORECASE)
        slide = re.search(r"\[Slide\s+(\d+)\]", chunk, re.IGNORECASE)
        sheet = re.search(r"\[Sheet:\s*([^\]]+)\]", chunk, re.IGNORECASE)
        if page:
            current_page = int(page.group(1))
        if slide:
            current_slide = int(slide.group(1))
        if sheet:
            current_sheet = sheet.group(1).strip()
        if current_page is not None:
            metadata["page_number"] = current_page
        if current_slide is not None:
            metadata["slide_number"] = current_slide
        if current_sheet is not None:
            metadata["sheet_name"] = current_sheet
        metadatas.append(metadata)


    # =====================================================
    # ADD DOCUMENTS + EMBEDDINGS
    # =====================================================

    try:
        collection.add(
            ids=ids,
            documents=documents,
            embeddings=embeddings,
            metadatas=metadatas,
        )
    except Exception:
        # Remove this ingestion's IDs if Chroma partially accepted the batch.
        try:
            collection.delete(ids=ids)
        except Exception as error:
            logger.error("Failed to clean partially indexed document | exception_type=%s", type(error).__name__)
        raise


    print(
        "[RAG] Vector DB updated successfully ✅"
    )


    return {"collection_name": collection_name, "document_id": document_id}


def delete_indexed_document(collection_name: str, document_id: str, session_id: str, owner_id: str) -> bool:
    """Remove one failed upload's chunks; return whether this owner's session has indexed data."""
    if not session_id or not owner_id:
        return False
    collection = get_collection(collection_name)
    result = collection.get(
        where={"$and": owner_session_filter(session_id, owner_id)["$and"] + [{"document_id": document_id}]},
    )
    ids = result.get("ids", [])
    if ids:
        collection.delete(ids=ids)
    remaining = collection.get(where=owner_session_filter(session_id, owner_id), limit=1)
    return bool(remaining.get("ids"))


# =========================================================
# SEARCH ALL COLLECTIONS
# =========================================================

def search_all(
    query: str,
    model=None,
    collections: list = None,
    session_id: str = "",
    owner_id: str = "",
    n_results: int = 3,
    gemini_api_key: str | None = None,
):

    if not collections or not session_id or not owner_id:

        print(
            "[RAG] No collections loaded."
        )

        return ""


    logger.info("RAG search started | collection_count=%s", len(collections))


    # =====================================================
    # CREATE QUERY EMBEDDING
    # =====================================================

    query_embeddings = create_embeddings(
        [query],
        task_type="RETRIEVAL_QUERY",
        api_key=gemini_api_key,
    )


    if not query_embeddings:

        print(
            "[RAG] Failed to create query embedding."
        )

        return ""


    query_embedding = query_embeddings[0]


    all_context = []
    migration_required = False


    # =====================================================
    # SEARCH COLLECTIONS
    # =====================================================

    for requested_collection_name in collections:

        collection_name = versioned_collection_name(requested_collection_name)

        client = get_client()
        existing_names = {getattr(item, "name", str(item)) for item in client.list_collections()}
        if requested_collection_name in existing_names and collection_name not in existing_names:
            logger.warning(
                "Legacy collection '%s' is preserved but has no '%s' re-indexed collection; "
                "re-upload its source document to use the current embedding model.",
                requested_collection_name,
                collection_name,
            )
            migration_required = True
            continue

        try:

            collection = get_collection(
                collection_name
            )


            dimension = collection.metadata.get("embedding_dimension") if collection.metadata else None
            if dimension and dimension != EMBEDDING_DIMENSION:
                logger.warning(
                    "Skipping collection '%s': dimension %s does not match configured %s; re-index source document.",
                    collection_name, dimension, EMBEDDING_DIMENSION,
                )
                continue

            result = collection.query(

                query_embeddings=[
                    query_embedding
                ],

                where=owner_session_filter(session_id, owner_id),

                n_results=n_results

            )


            documents = result.get(
                "documents",
                []
            )


            if (

                documents

                and len(documents) > 0

                and documents[0]

            ):

                all_context.extend(
                    documents[0]
                )


        except Exception as e:
            logger.warning("RAG collection search failed | exception_type=%s", type(e).__name__)


    # =====================================================
    # REMOVE DUPLICATES
    # =====================================================

    unique_context = []

    seen = set()


    for text in all_context:

        if text not in seen:

            unique_context.append(
                text
            )


            seen.add(
                text
            )


    # =====================================================
    # NO CONTEXT
    # =====================================================

    if not unique_context:

        if migration_required:
            raise EmbeddingMigrationRequiredError(
                "This document was indexed with an older embedding version. Re-upload the source file to rebuild its index safely."
            )

        print(
            "[RAG] No relevant context found."
        )

        return ""


    # =====================================================
    # LIMIT CONTEXT SIZE
    # =====================================================

    final_context = "\n\n".join(
        unique_context
    )


    final_context = final_context[:12000]


    print(
        f"[RAG] Context found: "
        f"{len(unique_context)} chunks"
    )


    return final_context
