import os
from pypdf import PdfReader


def parse(file_path: str):

    if not os.path.exists(file_path):

        raise FileNotFoundError(
            f"PDF file not found: {file_path}"
        )


    try:

        reader = PdfReader(
            file_path
        )

    except Exception:

        raise RuntimeError(
            f"Unable to open PDF: {str(e)}"
        )


    text = []


    for index, page in enumerate(
        reader.pages
    ):

        try:

            page_text = page.extract_text()

            if page_text and page_text.strip():

                text.append(
                    page_text.strip()
                )

        except Exception:
            continue


    result = "\n".join(
        text
    ).strip()


    if not result:

        raise RuntimeError(
            "No extractable text found in PDF. "
            "The PDF may be scanned or image-based."
        )


    return result
