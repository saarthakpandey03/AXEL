import logging
import os

from backend.vision.caption import generate_caption

logger = logging.getLogger(__name__)


async def process_image(
    image_path: str,
    provider: str = "gemini",
    model: str | None = None,
    instruction: str = "Describe this image.",
    provider_keys: dict | None = None,
):

    print("\n========== IMAGE PIPELINE ==========")

    print(
        "Image path:",
        image_path
    )

    print(
        "Provider:",
        provider
    )

    print(
        "Model:",
        model
    )

    print(
        "====================================\n"
    )


    # =====================================================
    # CHECK FILE
    # =====================================================

    if not os.path.exists(
        image_path
    ):

        raise FileNotFoundError(

            f"Image file not found: "
            f"{image_path}"

        )


    print(
        "[IMAGE] File found successfully"
    )


    # =====================================================
    # VISION ANALYSIS
    # =====================================================

    print(
        "[VISION] Starting image analysis..."
    )


    try:
        caption = await generate_caption(
            image_path=image_path,
            provider=provider,
            model=model,
            instruction=instruction,
            provider_keys=provider_keys,
        )
        print(f"[VISION] Analysis completed | response_characters={len(caption or '')}")
    except Exception:
        logger.exception("Image understanding failed")
        raise


    # =====================================================
    # PROCESS RESPONSE
    # =====================================================

    print(
        "[IMAGE] Processing vision response..."
    )


    final_text = (

        caption or ""

    ).strip()


    # =====================================================
    # VALIDATE RESPONSE
    # =====================================================

    if not final_text:

        raise RuntimeError(

            "Image processing returned "
            "no description."

        )


    # =====================================================
    # FINAL RESULT
    # =====================================================

    print(

        f"[IMAGE] Final text length: "
        f"{len(final_text)}"

    )


    print(
        "[IMAGE] Processing completed successfully ✅"
    )


    return final_text
