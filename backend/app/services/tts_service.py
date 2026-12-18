from typing import List
from urllib.parse import quote
import httpx

SUPPORTED_TTS_LANGS = {"en", "te", "hi"}


def split_tts_chunks(text: str, max_len: int = 170) -> List[str]:
    """Split text into sentence/word-safe chunks under max_len for TTS audio fetch."""
    cleaned = " ".join(text.strip().split())
    if not cleaned:
        return []
    if len(cleaned) <= max_len:
        return [cleaned]

    chunks: List[str] = []
    current = ""
    for word in cleaned.split(" "):
        candidate = f"{current} {word}".strip() if current else word
        if len(candidate) <= max_len:
            current = candidate
        else:
            if current:
                chunks.append(current)
            current = word[:max_len]
    if current:
        chunks.append(current)
    return chunks


async def synthesize_tts_mp3(text: str, lang: str) -> bytes:
    """Fetch MP3 speech bytes for English, Telugu, or Hindi."""
    norm_lang = lang.strip().lower()
    if norm_lang not in SUPPORTED_TTS_LANGS:
        raise ValueError(f"Unsupported TTS language: {lang}")

    chunks = split_tts_chunks(text)
    if not chunks:
        raise ValueError("Empty text provided for TTS")

    audio_parts: List[bytes] = []
    async with httpx.AsyncClient(timeout=10.0) as client:
        for chunk in chunks:
            url = (
                "https://translate.googleapis.com/translate_tts"
                f"?ie=UTF-8&client=gtx&tl={norm_lang}&q={quote(chunk)}"
            )
            resp = await client.get(url, headers={"User-Agent": "Mozilla/5.0"})
            if resp.status_code != 200 or not resp.content:
                raise RuntimeError(f"Upstream TTS failed with HTTP {resp.status_code}")
            audio_parts.append(resp.content)

    return b"".join(audio_parts)
