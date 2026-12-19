import os
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import Response
from app.schemas.api import (
    FeedbackRequest,
    FeedbackResponse,
    HealthResponse,
    RefineSentenceRequest,
    RefineSentenceResponse,
    TranslateRequest,
    TranslateResponse,
)
from app.services.feedback_db import count_feedback, save_feedback
from app.services.rate_limiter import SlidingWindowRateLimiter
from app.services.sentence_refiner import (
    _get_gemini_api_key,
    refine_sentence_constrained,
    translate_text_constrained,
)
from app.services.tts_service import SUPPORTED_TTS_LANGS, synthesize_tts_mp3

router = APIRouter(prefix="/api", tags=["signbridge"])
rate_limiter = SlidingWindowRateLimiter(
    max_requests=int(os.getenv("RATE_LIMIT_PER_MINUTE", "60")),
    window_seconds=60,
)


def enforce_rate_limit(request: Request) -> None:
    rate_limiter.check(request)


@router.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        service="SignBridge AI Backend",
        gemini_configured=bool(_get_gemini_api_key()),
    )


@router.post(
    "/refine-sentence",
    response_model=RefineSentenceResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def refine_sentence(payload: RefineSentenceRequest) -> RefineSentenceResponse:
    refined, used_llm, note = await refine_sentence_constrained(
        payload.tokens, payload.draft_sentence
    )
    return RefineSentenceResponse(
        refined_sentence=refined,
        used_llm=used_llm,
        note=note,
    )


@router.post(
    "/translate",
    response_model=TranslateResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def translate_text(payload: TranslateRequest) -> TranslateResponse:
    translated, used_llm = await translate_text_constrained(
        payload.text, payload.target_language, payload.source_language
    )
    return TranslateResponse(
        translated_text=translated,
        target_language=payload.target_language,
        used_llm=used_llm,
    )


@router.post(
    "/feedback",
    response_model=FeedbackResponse,
    dependencies=[Depends(enforce_rate_limit)],
)
async def submit_feedback(payload: FeedbackRequest) -> FeedbackResponse:
    if not payload.consented:
        raise HTTPException(
            status_code=400,
            detail="Explicit user consent is required before storing feedback.",
        )
    row_id = save_feedback(
        tokens=payload.recognized_tokens,
        suggested_sentence=payload.suggested_sentence,
        corrected_sentence=payload.corrected_sentence,
        language=payload.language,
    )
    return FeedbackResponse(id=row_id, status="saved")


@router.get("/feedback/stats")
async def feedback_stats() -> dict:
    return {"consented_feedback_count": count_feedback()}


@router.get("/tts", dependencies=[Depends(enforce_rate_limit)])
async def text_to_speech(
    text: str = Query(..., min_length=1, max_length=600),
    lang: str = Query("te"),
) -> Response:
    norm_lang = lang.strip().lower()
    if norm_lang not in SUPPORTED_TTS_LANGS:
        raise HTTPException(status_code=400, detail="Unsupported language. Use en, te, or hi.")
    try:
        mp3_bytes = await synthesize_tts_mp3(text, norm_lang)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"TTS synthesis unavailable: {exc}") from exc

    return Response(
        content=mp3_bytes,
        media_type="audio/mpeg",
        headers={"Cache-Control": "public, max-age=3600"},
    )
