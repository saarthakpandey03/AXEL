import requests
from urllib.parse import urlsplit


def load(repo_url: str) -> str:
    """
    Extract useful information from a GitHub repository.

    Returns:
        Repository description
        README
        Folder structure
    """

    try:

        # Example:
        # https://github.com/langchain-ai/langchain

        parsed = urlsplit(repo_url)
        if parsed.scheme != "https" or parsed.hostname != "github.com" or parsed.username or parsed.password:
            raise ValueError("Only public GitHub repository URLs are supported.")
        parts = [part for part in parsed.path.rstrip("/").split("/") if part]
        if len(parts) != 2 or any(part in {".", ".."} for part in parts):
            raise ValueError("Provide a GitHub URL in the form https://github.com/owner/repository.")

        owner = parts[-2]
        repo = parts[-1]

        headers = {
            "Accept": "application/vnd.github+json",
            "User-Agent": "AXEL"
        }

        # ---------------- Repo Info ---------------- #

        repo_api = f"https://api.github.com/repos/{owner}/{repo}"

        repo_data = requests.get(
            repo_api,
            headers=headers,
            timeout=(5, 15),
        )
        repo_data.raise_for_status()
        repo_data = repo_data.json()

        description = repo_data.get("description", "")

        # ---------------- README ---------------- #

        readme_api = f"https://raw.githubusercontent.com/{owner}/{repo}/main/README.md"

        readme = requests.get(readme_api, timeout=(5, 15), allow_redirects=False)

        readme_text = ""

        if readme.status_code == 200:
            readme_text = readme.text

        # ---------------- Folder Structure ---------------- #

        contents_api = f"https://api.github.com/repos/{owner}/{repo}/contents"

        contents = requests.get(
            contents_api,
            headers=headers,
            timeout=(5, 15),
        )
        contents.raise_for_status()
        contents = contents.json()

        structure = []

        for item in contents:

            structure.append(
                f"{item['type']} : {item['name']}"
            )

        return f"""
Repository:
{owner}/{repo}

Description:
{description}

Folder Structure:
{chr(10).join(structure)}

README:
{readme_text}
"""

    except Exception as e:

        raise Exception(
            f"GitHub Loader Error: {str(e) if isinstance(e, ValueError) else type(e).__name__}"
        ) from None
