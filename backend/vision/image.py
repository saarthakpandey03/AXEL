from backend.vision.pipeline import process_image


async def load(
    image_path: str,
    provider: str = "gemini",
    model: str | None = None,
    instruction: str = "Describe this image.",
    provider_keys: dict | None = None,
):
    """
    Load an image and return text
    extracted by Vision Pipeline.
    """

    return await process_image(
        image_path=image_path,
        provider=provider,
        model=model,
        instruction=instruction,
        provider_keys=provider_keys,
    )
