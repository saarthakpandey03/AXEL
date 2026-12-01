"""Validation helpers for URLs fetched on behalf of authenticated users."""

import ipaddress
import socket
from urllib.parse import urlsplit


class UnsafeRemoteURL(ValueError):
    pass


def validate_public_http_url(url: str) -> str:
    """Allow public HTTP(S) URLs only. Fetchers must refuse redirects."""
    if not isinstance(url, str) or len(url) > 2048:
        raise UnsafeRemoteURL("The website URL is invalid or too long.")
    try:
        parsed = urlsplit(url.strip())
        port = parsed.port
    except ValueError as exc:
        raise UnsafeRemoteURL("The website URL is invalid.") from exc
    scheme = parsed.scheme.lower()
    if scheme not in {"http", "https"}:
        raise UnsafeRemoteURL("Only public HTTP and HTTPS websites can be loaded.")
    if not parsed.hostname or parsed.username or parsed.password:
        raise UnsafeRemoteURL("The website URL is invalid.")
    if port not in {None, 80, 443}:
        raise UnsafeRemoteURL("The website URL uses an unsupported port.")

    host = parsed.hostname.rstrip(".").lower()
    if host in {"localhost", "localhost.localdomain"} or host.endswith((".localhost", ".local", ".internal", ".test")):
        raise UnsafeRemoteURL("Local and private network addresses cannot be loaded.")
    try:
        addresses = [ipaddress.ip_address(host)]
    except ValueError:
        try:
            records = socket.getaddrinfo(host, port or (443 if scheme == "https" else 80), type=socket.SOCK_STREAM)
        except OSError as exc:
            raise UnsafeRemoteURL("The website host could not be resolved.") from exc
        addresses = []
        for record in records:
            try:
                addresses.append(ipaddress.ip_address(record[4][0].split("%", 1)[0]))
            except ValueError as exc:
                raise UnsafeRemoteURL("The website host resolved to an invalid address.") from exc
    if not addresses or any(not address.is_global for address in addresses):
        raise UnsafeRemoteURL("Local and private network addresses cannot be loaded.")
    return url.strip()
