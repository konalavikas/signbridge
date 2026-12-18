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
