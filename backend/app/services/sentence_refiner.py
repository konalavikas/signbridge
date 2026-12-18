import os
from typing import List, Optional, Tuple
import httpx

GEMINI_MODELS = (
    "gemini-flash-latest",
    "gemini-3.1-flash-lite",
    "gemini-3-flash-preview",
    "gemini-2.5-flash",
)


def _get_gemini_api_key() -> str:
    raw = os.getenv("GEMINI_API_KEY", "").strip()
    if len(raw) >= 2 and raw[0] == raw[-1] and raw[0] in ('"', "'"):
        raw = raw[1:-1].strip()
    return raw


async def _generate_with_gemini(
    prompt: str, api_key: str
) -> Tuple[Optional[Tuple[str, str]], Optional[str]]:
    """Call Gemini generateContent across supported models; return ((text, model), error_note)."""
    last_error: Optional[str] = None
    async with httpx.AsyncClient(timeout=12.0) as client:
        for model in GEMINI_MODELS:
            url = (
                "https://generativelanguage.googleapis.com/v1beta/models/"
                f"{model}:generateContent?key={api_key}"
            )
            try:
                resp = await client.post(
                    url,
                    json={"contents": [{"parts": [{"text": prompt}]}]},
                )
                if resp.status_code != 200:
                    try:
                        err_msg = resp.json().get("error", {}).get("message", "")
                    except Exception:
                        err_msg = ""
                    short_msg = (err_msg or resp.reason_phrase or "Request failed")[:140]
                    last_error = f"HTTP {resp.status_code} ({model}): {short_msg}"
                    continue
                data = resp.json()
                text = (
                    data.get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [{}])[0]
                    .get("text", "")
                    .strip()
                )
                if text:
                    return (text, model), None
            except Exception as exc:
                last_error = f"Connection error ({model}): {type(exc).__name__}"
                continue
    return None, last_error


async def refine_sentence_constrained(
    tokens: List[str], draft_sentence: str
) -> Tuple[str, bool, str]:
    """
    Optionally refines grammar using Gemini API if GEMINI_API_KEY is configured server-side.
    Strictly constrained: never adds unsupported facts or alters intended meaning.
    """
    api_key = _get_gemini_api_key()
    if not api_key:
        return (
            draft_sentence,
            False,
            "GEMINI_API_KEY not configured on server; returned deterministic sentence.",
        )

    prompt = (
        "You are an Indian Sign Language (ISL) grammar assistant. "
        "Given the recognized ISL gloss tokens and a draft English sentence, "
        "return ONLY one natural, grammatically correct English sentence that preserves "
        "the exact meaning of the tokens without adding any new facts or assumptions.\n"
        f"Tokens: {', '.join(tokens)}\n"
        f"Draft: {draft_sentence}\n"
        "Refined sentence:"
    )

    result, error_note = await _generate_with_gemini(prompt, api_key)
    if result:
        text, model = result
        return text, True, f"Refined with constrained Gemini ({model}) grammar pass."

    return (
        draft_sentence,
        False,
        f"Gemini request failed ({error_note or 'unknown error'}); returned deterministic sentence.",
    )


async def translate_text_constrained(
    text: str, target_language: str
) -> Tuple[str, bool]:
    """Translate text into English, Telugu, or Hindi using Gemini when configured."""
    api_key = _get_gemini_api_key()
    if not api_key or target_language == "en":
        return text, False

    lang_name = "Telugu" if target_language == "te" else "Hindi"
    prompt = (
        f"Translate the following short communication sentence into natural, polite {lang_name}. "
        "Return ONLY the translated text with no quotes, transliteration, or explanation.\n"
        f"Sentence: {text}\n"
        f"{lang_name}:"
    )

    result, _ = await _generate_with_gemini(prompt, api_key)
    if result:
        out, _ = result
        return out, True

    return text, False
