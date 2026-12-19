import sys
from pathlib import Path
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
from app.main import app  # noqa: E402

client = TestClient(app)


def test_health_endpoint():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"


def test_refine_sentence_fallback_without_api_key(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    resp = client.post(
        "/api/refine-sentence",
        json={"tokens": ["I", "WATER", "WANT"], "draft_sentence": "I want some water."},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["refined_sentence"] == "I want some water."
    assert data["used_llm"] is False


def test_feedback_requires_explicit_consent():
    resp = client.post(
        "/api/feedback",
        json={
            "consented": False,
            "recognized_tokens": ["I", "WATER", "WANT"],
            "suggested_sentence": "I want some water.",
            "corrected_sentence": "I want water.",
            "language": "en",
        },
    )
    assert resp.status_code == 400


def test_tts_rejects_unsupported_language():
    resp = client.get("/api/tts", params={"text": "hello", "lang": "fr"})
    assert resp.status_code == 400


def test_tts_streams_telugu_audio(monkeypatch):
    async def fake_synth(text: str, lang: str) -> bytes:
        assert lang == "te"
        assert "నమస్కారం" in text
        return b"ID3-fake-mp3"

    monkeypatch.setattr("app.routes.api.synthesize_tts_mp3", fake_synth)
    resp = client.get("/api/tts", params={"text": "నమస్కారం", "lang": "te"})
    assert resp.status_code == 200
    assert resp.headers["content-type"].startswith("audio/mpeg")
    assert resp.content == b"ID3-fake-mp3"


def test_translate_telugu_and_hindi_to_english_via_gemini(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")

    async def fake_generate(prompt: str, api_key: str):
        assert api_key == "test-key"
        if "Telugu" in prompt:
            return ("I need water.", "gemini-test"), None
        return ("How are you doing?", "gemini-test"), None

    monkeypatch.setattr("app.services.sentence_refiner._generate_with_gemini", fake_generate)

    resp_te = client.post(
        "/api/translate",
        json={"text": "నాకు నీళ్ళు కావాలి", "target_language": "en", "source_language": "te"},
    )
    assert resp_te.status_code == 200
    assert resp_te.json()["translated_text"] == "I need water."
    assert resp_te.json()["used_llm"] is True

    resp_hi = client.post(
        "/api/translate",
        json={"text": "आप कैसे हैं?", "target_language": "en"},
    )
    assert resp_hi.status_code == 200
    assert resp_hi.json()["translated_text"] == "How are you doing?"
    assert resp_hi.json()["used_llm"] is True


def test_translate_telugu_to_english_falls_back_to_gtx_without_gemini(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)

    async def fake_gtx(text: str, source_language: str, target_language: str):
        assert source_language == "te"
        assert target_language == "en"
        assert "సహాయం" in text
        return "Please help me."

    monkeypatch.setattr("app.services.sentence_refiner._translate_with_gtx", fake_gtx)

    resp = client.post(
        "/api/translate",
        json={"text": "దయచేసి సహాయం చేయండి", "target_language": "en", "source_language": "te"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["translated_text"] == "Please help me."
    assert data["used_llm"] is False


def test_translate_falls_back_to_mymemory_when_gtx_rate_limits(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)

    async def fake_gtx(text: str, source_language: str, target_language: str):
        return None

    async def fake_mymemory(text: str, source_language: str, target_language: str):
        assert source_language == "hi"
        assert target_language == "en"
        return "I am going home."

    monkeypatch.setattr("app.services.sentence_refiner._translate_with_gtx", fake_gtx)
    monkeypatch.setattr("app.services.sentence_refiner._translate_with_mymemory", fake_mymemory)

    resp = client.post(
        "/api/translate",
        json={"text": "मैं घर जा रहा हूँ", "target_language": "en", "source_language": "hi"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["translated_text"] == "I am going home."
    assert data["used_llm"] is False
