"""Small, targeted product-help context for questions about AXEL itself."""

from pathlib import Path
from functools import lru_cache

_KNOWLEDGE_PATH = Path(__file__).with_name("axel_product_knowledge.md")
_KEYWORDS = {
    "Identity": ("axel", "who are you", "what are you", "what can you do", "tum kya", "creator"),
    "Workspace and navigation": ("sidebar", "history", "new chat", "profile", "settings", "navigation"),
    "Chat, models, and free messages": ("model", "flash", "free message", "free limit", "free usage"),
    "AI Providers": ("api key", "provider", "gemini key", "groq key"),
    "Sources and document chat": ("pdf", "document", "upload", "youtube", "website", "github", "rag"),
    "Voice": ("voice", "microphone", "speech", "transcrib", "tts"),
    "Privacy and limitations": ("privacy", "what can you access", "what can you not", "cannot", "limitations"),
}


@lru_cache(maxsize=1)
def _sections() -> dict[str, str]:
    chunks = _KNOWLEDGE_PATH.read_text(encoding="utf-8").split("\n## ")[1:]
    return {chunk.partition("\n")[0]: chunk for chunk in chunks}


def product_context_for(question: str) -> str:
    normalized = question.lower()
    matches = [heading for heading, terms in _KEYWORDS.items() if any(term in normalized for term in terms)]
    return "\n\n".join("## " + _sections()[heading] for heading in matches[:3] if heading in _sections())
