import requests
from bs4 import BeautifulSoup
from backend.security.url_validation import UnsafeRemoteURL, validate_public_http_url

MAX_WEBSITE_BYTES = 5 * 1024 * 1024


def load(url: str) -> str:

    try:

        safe_url = validate_public_http_url(url)
        with requests.Session() as session:
            session.trust_env = False
            with session.get(
                safe_url,
                headers={"User-Agent": "AXEL/1.0 (public website text extraction)"},
                timeout=(5, 15),
                allow_redirects=False,
                stream=True,
            ) as response:
                if 300 <= response.status_code < 400:
                    raise ValueError("Website redirects are not followed for security reasons.")
                response.raise_for_status()
                declared_size = response.headers.get("Content-Length")
                if declared_size and int(declared_size) > MAX_WEBSITE_BYTES:
                    raise ValueError("Website content exceeds the 5 MB extraction limit.")
                body = bytearray()
                for chunk in response.iter_content(64 * 1024):
                    body.extend(chunk)
                    if len(body) > MAX_WEBSITE_BYTES:
                        raise ValueError("Website content exceeds the 5 MB extraction limit.")
                response_text = bytes(body).decode(response.encoding or "utf-8", errors="replace")


        soup = BeautifulSoup(
            response_text,
            "html.parser"
        )


        for tag in soup([
            "script",
            "style",
            "noscript",
            "header",
            "footer",
            "nav",
            "aside",
            "form",
        ]):
            tag.decompose()


        text = soup.get_text(
            separator=" ",
            strip=True
        )

        text = " ".join(text.split())


        if not text.strip():
            raise ValueError(
                "No readable text found on website."
            )


        return text


    except UnsafeRemoteURL as e:
        raise ValueError(str(e)) from None

    except requests.exceptions.Timeout:

        raise Exception(
            "Website Loading Error: Request timed out."
        )


    except requests.exceptions.RequestException:

        raise Exception(
            "Website Loading Error: The public website could not be fetched."
        ) from None


    except Exception as e:

        raise Exception(
            f"Website Loading Error: {str(e) if isinstance(e, ValueError) else 'The public website could not be processed.'}"
        ) from None
