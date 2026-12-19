import os
from typing import List, Optional, Tuple
from urllib.parse import quote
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


def detect_script_language(text: str) -> Optional[str]:
    """Detect Telugu or Hindi (Devanagari) script if present in text."""
    for ch in text:
        if "\u0c00" <= ch <= "\u0c7f":
            return "te"
        if "\u0900" <= ch <= "\u097f":
            return "hi"
    return None


async def _translate_with_gtx(
    text: str, source_language: str, target_language: str
) -> Optional[str]:
    """Lightweight online fallback translation via Google Translate GTX endpoint."""
    sl = source_language if source_language in ("en", "te", "hi") else "auto"
    url = (
        "https://translate.googleapis.com/translate_a/single"
        f"?client=gtx&sl={sl}&tl={target_language}&dt=t&q={quote(text)}"
    )
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(url, headers={"User-Agent": "Mozilla/5.0"})
            if resp.status_code != 200:
                return None
            data = resp.json()
            if not isinstance(data, list) or not data or not isinstance(data[0], list):
                return None
            parts = [str(seg[0]) for seg in data[0] if isinstance(seg, list) and seg and seg[0]]
            joined = "".join(parts).strip()
            return joined or None
    except Exception:
        return None


async def _translate_with_mymemory(
    text: str, source_language: str, target_language: str
) -> Optional[str]:
    """CORS-friendly online translation fallback via MyMemory API (prefers neural MT match)."""
    sl = source_language if source_language in ("en", "te", "hi") else None
    if not sl or sl == target_language:
        return None
    url = (
        "https://api.mymemory.translated.net/get"
        f"?q={quote(text)}&langpair={sl}%7C{target_language}"
    )
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(url, headers={"User-Agent": "SignBridgeAI/1.0"})
            if resp.status_code != 200:
                return None
            data = resp.json()
            matches = data.get("matches") or []
            for match in matches:
                if not isinstance(match, dict):
                    continue
                if match.get("created-by") == "MT!" or match.get("model") == "neural":
                    mt = str(match.get("translation") or "").strip()
                    if mt and not mt.upper().startswith("MYMEMORY WARNING"):
                        return mt
            primary = str((data.get("responseData") or {}).get("translatedText") or "").strip()
            if (
                primary
                and not primary.upper().startswith("MYMEMORY WARNING")
                and not primary.upper().startswith("PLEASE SELECT")
            ):
                return primary
            return None
    except Exception:
        return None


async def translate_text_constrained(
    text: str, target_language: str, source_language: Optional[str] = None
) -> Tuple[str, bool]:
    """Translate text between English, Telugu, and Hindi using Gemini with GTX/MyMemory fallbacks."""
    cleaned = text.strip()
    if not cleaned:
        return text, False

    detected = detect_script_language(cleaned)
    effective_source = source_language or detected

    if target_language == "en":
        if effective_source in (None, "en") and detected is None:
            return text, False
        src_lang = effective_source if effective_source in ("te", "hi") else "auto"
        src_label = "Telugu" if src_lang == "te" else ("Hindi" if src_lang == "hi" else "Telugu/Hindi")
        api_key = _get_gemini_api_key()
        if api_key:
            prompt = (
                f"Translate the following {src_label} spoken/written sentence into natural, simple, clear English "
                "suitable for Indian Sign Language conversion. "
                "Return ONLY the English translation with no quotes, transliteration, or explanation.\n"
                f"Sentence: {cleaned}\n"
                "English:"
            )
            result, _ = await _generate_with_gemini(prompt, api_key)
            if result:
                out, _ = result
                return out, True

        gtx_out = await _translate_with_gtx(cleaned, src_lang, "en")
        if gtx_out:
            return gtx_out, False
        if src_lang in ("te", "hi"):
            mm_out = await _translate_with_mymemory(cleaned, src_lang, "en")
            if mm_out:
                return mm_out, False
        return text, False

    if effective_source == target_language:
        return text, False

    api_key = _get_gemini_api_key()
    lang_name = "Telugu" if target_language == "te" else "Hindi"
    if api_key:
        prompt = (
            f"Translate the following short communication sentence into natural, polite {lang_name}. "
            "Return ONLY the translated text with no quotes, transliteration, or explanation.\n"
            f"Sentence: {cleaned}\n"
            f"{lang_name}:"
        )

        result, _ = await _generate_with_gemini(prompt, api_key)
        if result:
            out, _ = result
            return out, True

    src_for_online = effective_source or "en"
    gtx_out = await _translate_with_gtx(cleaned, src_for_online, target_language)
    if gtx_out:
        return gtx_out, False

    if src_for_online in ("en", "te", "hi"):
        mm_out = await _translate_with_mymemory(cleaned, src_for_online, target_language)
        if mm_out:
            return mm_out, False

    return text, False
