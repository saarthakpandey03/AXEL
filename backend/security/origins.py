TRUSTED_FRONTEND_ORIGINS = (
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://axel-henna.vercel.app",
)


def trusted_origin(origin: str | None) -> bool:
    return bool(origin and origin in TRUSTED_FRONTEND_ORIGINS)
