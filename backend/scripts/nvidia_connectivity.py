"""Safely diagnose NVIDIA FLUX.2 Klein connectivity and credentials.

DNS and TLS checks are read-only. ``--generate`` sends a small, real image
generation request to verify API authentication and model access; this may
consume NVIDIA quota. API keys and provider response bodies are never printed.
Run from the repository root with the backend virtualenv's Python.
"""

from __future__ import annotations

import argparse
import base64
import binascii
import json
import os
import socket
import ssl
import sys
from pathlib import Path

import httpx
from dotenv import load_dotenv


HOST = "ai.api.nvidia.com"
MODEL = "black-forest-labs/flux.2-klein-4b"
ENDPOINT = f"https://{HOST}/v1/genai/{MODEL}"
DEFAULT_PROMPT = "A simple studio still life of a red ceramic sphere on a neutral background."


def classify_status(status: int) -> str:
    return {
        200: "authenticated; model generated an image",
        401: "invalid API key",
        402: "billing or quota exhausted",
        403: "API key lacks permission for this endpoint/model",
        404: "model or endpoint unsupported/unavailable",
        429: "rate limit or quota reached",
    }.get(status, "provider error")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--generate",
        action="store_true",
        help="send a real 512x512 request to verify key/model access; consumes quota",
    )
    parser.add_argument("--prompt", default=DEFAULT_PROMPT, help="probe prompt (used only with --generate)")
    args = parser.parse_args()

    project_root = Path(__file__).resolve().parents[2]
    for env_file in (project_root / ".env", project_root / "backend" / ".env"):
        if env_file.is_file():
            load_dotenv(env_file, override=False)

    print(f"NVIDIA host: {HOST}")
    print(f"Generation endpoint: {ENDPOINT}")
    print(f"Model: {MODEL}")
    print("Authentication: Authorization: Bearer <configured key>")
    print("Configured key:", "yes" if (os.getenv("NVIDIA_API_KEY") or "").strip() else "no")

    try:
        socket.getaddrinfo(HOST, 443, type=socket.SOCK_STREAM)
        print("DNS: resolved")
    except OSError as error:
        print(f"DNS: failed ({type(error).__name__}, errno={error.errno})")
        return 2

    try:
        with socket.create_connection((HOST, 443), timeout=8) as connection:
            with ssl.create_default_context().wrap_socket(connection, server_hostname=HOST) as tls:
                print(f"HTTPS/TLS: connected ({tls.version()})")
    except (OSError, ssl.SSLError) as error:
        print(f"HTTPS/TLS: failed ({type(error).__name__})")
        return 3

    if not args.generate:
        print("API authentication: not checked; rerun with --generate to send a quota-consuming probe")
        return 0

    key = (os.getenv("NVIDIA_API_KEY") or "").strip()
    if not key:
        print("API authentication: not checked (NVIDIA_API_KEY is not configured)")
        return 4
    if not args.prompt.strip() or len(args.prompt) > 9500:
        print("Probe: invalid prompt length")
        return 5

    try:
        response = httpx.post(
            ENDPOINT,
            headers={"Authorization": f"Bearer {key}", "Accept": "application/json"},
            json={"prompt": args.prompt, "width": 512, "height": 512, "steps": 4},
            timeout=110,
        )
    except httpx.TimeoutException:
        print("API authentication/model check: timed out")
        return 6
    except httpx.RequestError as error:
        print(f"API authentication/model check: connection failed ({type(error).__name__})")
        return 7

    status = response.status_code
    print(f"Provider HTTP status: {status} ({classify_status(status)})")
    if status != 200:
        return 8

    try:
        artifact = response.json()["artifacts"][0]
        if artifact.get("finishReason") != "SUCCESS":
            print("Image response: provider did not return a successful artifact")
            return 9
        image_data = base64.b64decode(artifact["base64"], validate=True)
        if not image_data:
            raise ValueError("empty image")
    except (IndexError, KeyError, TypeError, ValueError, json.JSONDecodeError, binascii.Error):
        print("Image response: invalid or missing image artifact")
        return 10

    print(f"Image response: valid base64 artifact ({len(image_data)} bytes); not persisted by this diagnostic")
    return 0


if __name__ == "__main__":
    sys.exit(main())
