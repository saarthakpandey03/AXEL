"""Neural TTS synthesis using Microsoft Edge TTS with Indian male voices."""

import os
import re
import tempfile

import edge_tts

DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")

VOICE_CONFIG = {
    "en": {
        "voice": "en-IN-PrabhatNeural",
        "rate": "-4%",
        "pitch": "-3Hz",
    },
    "hi": {
        "voice": "hi-IN-MadhurNeural",
        "rate": "-3%",
        "pitch": "-3Hz",
    },
}


def select_voice_profile(text: str, language: str = "auto") -> dict[str, str]:
    """Select the Indian male voice profile for Hindi/Hinglish or English text.

    Any text containing Devanagari characters always uses the Hindi voice so
    mixed-language (Hinglish) sentences are spoken completely without skipping
    Hindi words.
    """
    if DEVANAGARI_RE.search(text) or language == "hi":
        return VOICE_CONFIG["hi"]
    return VOICE_CONFIG["en"]


async def synthesize_speech_bytes(text: str, language: str = "auto") -> tuple[bytes, str]:
    """Synthesize MP3 audio bytes using a temporary file that is always cleaned up."""
    profile = select_voice_profile(text, language)
    tmp_path: str | None = None

    try:
        with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tmp:
            tmp_path = tmp.name

        communicator = edge_tts.Communicate(
            text=text,
            voice=profile["voice"],
            rate=profile["rate"],
            pitch=profile["pitch"],
        )
        await communicator.save(tmp_path)

        with open(tmp_path, "rb") as audio_file:
            audio_bytes = audio_file.read()

        if not audio_bytes:
            raise RuntimeError("Empty audio output from TTS provider")

        return audio_bytes, profile["voice"]
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass
