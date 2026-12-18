import React, { useEffect, useState } from 'react';
import { Accessibility, Cpu, Server, Shield, Sparkles, Trash2, Volume2 } from 'lucide-react';
import { useSettingsStore } from '../stores/useSettingsStore';
import { indexedDbService } from '../services/indexedDbService';
import { speechService } from '../services/speechService';
import { getApiBaseUrl, setApiBaseUrl } from '../services/apiConfig';
import { refineSentenceWithBackend } from '../services/sentenceBuilder';
import type { FontSizeScale, ThemeMode } from '../types/settings';
import type { SupportedLanguage } from '../types/sign';
import { useT } from '../i18n/translations';

export const SettingsPage: React.FC = () => {
  const { t } = useT();
  const {
    accessibility,
    speech,
    recognition,
    privacy,
    updateAccessibility,
    updateSpeech,
    updateRecognition,
    updatePrivacy,
    resetDefaults,
  } = useSettingsStore();

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [clearedMsg, setClearedMsg] = useState<string | null>(null);
  const [apiUrlInput, setApiUrlInput] = useState<string>(() => getApiBaseUrl());
  const [backendStatus, setBackendStatus] = useState<string | null>(null);
  const [teluguTestMsg, setTeluguTestMsg] = useState<string | null>(null);
  const [geminiTestMsg, setGeminiTestMsg] = useState<string | null>(null);

  useEffect(() => {
    const load = () => {
      setVoices(speechService.getVoicesForLanguage(speech.language));
    };
    load();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = load;
    }
  }, [speech.language]);

  const handleDeleteAllData = async () => {
    await indexedDbService.clearAllData();
    resetDefaults();
    setClearedMsg('All local calibration samples, history, custom phrases, and preferences deleted.');
  };

  const handleCheckBackend = async () => {
    setApiBaseUrl(apiUrlInput);
    const base = getApiBaseUrl();
    setBackendStatus('Checking backend health...');
    try {
      const resp = await fetch(`${base}/api/health`);
      if (!resp.ok) {
        setBackendStatus(`Backend returned HTTP ${resp.status}.`);
        return;
      }
      const data = (await resp.json()) as { status?: string; gemini_configured?: boolean };
      setBackendStatus(
        data.gemini_configured
          ? `Connected to ${base} — Gemini API key configured.`
          : `Connected to ${base}, but GEMINI_API_KEY is NOT set on backend.`
      );
    } catch {
      setBackendStatus(`Cannot reach ${base}. Make sure FastAPI is running or enter your Render URL.`);
    }
  };

  const handleTestGemini = async () => {
    setApiBaseUrl(apiUrlInput);
    const base = getApiBaseUrl();
    setGeminiTestMsg('Testing Gemini grammar refinement...');
    const res = await refineSentenceWithBackend(['I', 'WATER', 'WANT'], 'I want water', base);
    setGeminiTestMsg(
      res.usedLlm
        ? `Working! "${res.refinedSentence}" (${res.note || 'Gemini OK'})`
        : res.note || 'Gemini unavailable on backend.'
    );
  };

  const handleTestTeluguVoice = () => {
    const res = speechService.speak('నమస్కారం, నాకు నీళ్ళు కావాలి.', 'te', {
      rate: speech.speechRate,
      volume: speech.volume,
      voiceURI: speech.selectedVoiceURI,
      fallbackEnglishText: 'Hello, I want water.',
    });
    setTeluguTestMsg(res.reason || 'Speaking Telugu audio...');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">{t.pages.settingsTitle}</h1>
        <p className="text-sm text-slate-400 mt-1">
          {t.pages.settingsSubtitle}
        </p>
      </div>

      {/* Accessibility */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-white">
          <Accessibility className="w-5 h-5 text-indigo-400" />
          <h2>Visual &amp; Accessibility (WCAG 2.2 AA)</h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div className="space-y-1.5">
            <label htmlFor="theme-select" className="text-xs text-slate-400">
              Color Theme
            </label>
            <select
              id="theme-select"
              value={accessibility.theme}
              onChange={(e) => updateAccessibility({ theme: e.target.value as ThemeMode })}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
            >
              <option value="dark">Dark Mode</option>
              <option value="light">Light Mode</option>
              <option value="high-contrast">High Contrast Mode</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="font-select" className="text-xs text-slate-400">
              Font Size Scale
            </label>
            <select
              id="font-select"
              value={accessibility.fontSize}
              onChange={(e) => updateAccessibility({ fontSize: e.target.value as FontSizeScale })}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
            >
              <option value="normal">Normal (16px)</option>
              <option value="large">Large (18px)</option>
              <option value="xlarge">Extra Large (20px)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-xs pt-1">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={accessibility.reducedMotion}
              onChange={(e) => updateAccessibility({ reducedMotion: e.target.checked })}
            />
            <span>Reduced motion</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={accessibility.visualNotifications}
              onChange={(e) => updateAccessibility({ visualNotifications: e.target.checked })}
            />
            <span>Visual notifications (no audio-only alerts)</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={accessibility.audioCaptions}
              onChange={(e) => updateAccessibility({ audioCaptions: e.target.checked })}
            />
            <span>Always show audio captions</span>
          </label>
        </div>
      </section>

      {/* Speech & Language */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-white">
          <Volume2 className="w-5 h-5 text-indigo-400" />
          <h2>Multilingual Speech Output</h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div className="space-y-1.5">
            <label htmlFor="speech-lang" className="text-xs text-slate-400">
              Primary Output Language
            </label>
            <select
              id="speech-lang"
              value={speech.language}
              onChange={(e) => updateSpeech({ language: e.target.value as SupportedLanguage })}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
            >
              <option value="en">English</option>
              <option value="te">Telugu (తెలుగు)</option>
              <option value="hi">Hindi (हिन्दी)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="speech-voice" className="text-xs text-slate-400">
              Browser Voice ({voices.length} available)
            </label>
            <select
              id="speech-voice"
              value={speech.selectedVoiceURI || ''}
              onChange={(e) => updateSpeech({ selectedVoiceURI: e.target.value || null })}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-white"
            >
              <option value="">System Default</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="speech-rate" className="text-xs text-slate-400">
              Speech Rate: {speech.speechRate.toFixed(1)}x
            </label>
            <input
              id="speech-rate"
              type="range"
              min="0.5"
              max="1.5"
              step="0.1"
              value={speech.speechRate}
              onChange={(e) => updateSpeech({ speechRate: Number(e.target.value) })}
              className="w-full"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="speech-vol" className="text-xs text-slate-400">
              Volume: {Math.round(speech.volume * 100)}%
            </label>
            <input
              id="speech-vol"
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={speech.volume}
              onChange={(e) => updateSpeech({ volume: Number(e.target.value) })}
              className="w-full"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleTestTeluguVoice}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
          >
            <Volume2 className="w-4 h-4" />
            <span>Test Telugu Voice (తెలుగు)</span>
          </button>
          {teluguTestMsg && <span className="text-xs text-indigo-300">{teluguTestMsg}</span>}
        </div>
      </section>

      {/* Backend API & Gemini Diagnostics */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-white">
          <Server className="w-5 h-5 text-emerald-400" />
          <h2>Backend Server &amp; Gemini API Connection</h2>
        </div>
        <p className="text-xs text-slate-400">
          Set your local FastAPI URL (default <code>http://localhost:8000</code>) or Render backend URL for Gemini grammar refinement and `/api/tts` Telugu audio.
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            type="url"
            value={apiUrlInput}
            onChange={(e) => setApiUrlInput(e.target.value)}
            placeholder="http://localhost:8000"
            aria-label="Backend API Base URL"
            className="flex-1 min-w-[240px] rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
          />
          <button
            type="button"
            onClick={() => void handleCheckBackend()}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-xs font-semibold"
          >
            Check Health
          </button>
          <button
            type="button"
            onClick={() => void handleTestGemini()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Test Gemini Key</span>
          </button>
        </div>
        {backendStatus && <p className="text-xs text-slate-200">{backendStatus}</p>}
        {geminiTestMsg && <p className="text-xs text-emerald-300">{geminiTestMsg}</p>}
      </section>

      {/* AI Recognition Thresholds */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-white">
          <Cpu className="w-5 h-5 text-indigo-400" />
          <h2>AI Confidence &amp; Recognition Engine</h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <label htmlFor="conf-thresh" className="text-slate-400">
              Acceptance Confidence Threshold: {Math.round(recognition.confidenceThreshold * 100)}%
            </label>
            <input
              id="conf-thresh"
              type="range"
              min="0.5"
              max="0.95"
              step="0.02"
              value={recognition.confidenceThreshold}
              onChange={(e) => updateRecognition({ confidenceThreshold: Number(e.target.value) })}
              className="w-full"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="unk-thresh" className="text-slate-400">
              Unknown Sign Rejection Threshold: {Math.round(recognition.unknownThreshold * 100)}%
            </label>
            <input
              id="unk-thresh"
              type="range"
              min="0.2"
              max="0.65"
              step="0.05"
              value={recognition.unknownThreshold}
              onChange={(e) => updateRecognition({ unknownThreshold: Number(e.target.value) })}
              className="w-full"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={recognition.enablePoseTracking}
              onChange={(e) => updateRecognition({ enablePoseTracking: e.target.checked })}
            />
            <span>Enable upper-body pose tracking</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={recognition.useLlmRefinement}
              onChange={(e) => updateRecognition({ useLlmRefinement: e.target.checked })}
            />
            <span>Enable optional backend grammar refinement (when online)</span>
          </label>
        </div>
      </section>

      {/* Privacy & Data Management */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-white">
          <Shield className="w-5 h-5 text-emerald-400" />
          <h2>Privacy &amp; Consent Management</h2>
        </div>

        <div className="flex flex-wrap gap-4 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={privacy.saveHistoryLocally}
              onChange={(e) => updatePrivacy({ saveHistoryLocally: e.target.checked })}
            />
            <span>Save conversation history locally (opt-in)</span>
          </label>
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDeleteAllData}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete All Local Data &amp; Reset</span>
          </button>
          {clearedMsg && <span className="text-xs text-emerald-300">{clearedMsg}</span>}
        </div>
      </section>
    </div>
  );
};
