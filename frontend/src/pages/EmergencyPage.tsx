import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Maximize2,
  Minimize2,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { DEFAULT_EMERGENCY_PHRASES } from '../data/emergencyPhrases';
import { ISL_DICTIONARY } from '../data/islDictionary';
import type { EmergencyPhrase } from '../types/conversation';
import type { SignDictionaryEntry, SupportedLanguage } from '../types/sign';
import { useSettingsStore } from '../stores/useSettingsStore';
import { speechService } from '../services/speechService';
import { indexedDbService } from '../services/indexedDbService';
import { translateTextToIsl } from '../services/reverseTranslator';
import { SignDemonstrationPlayer } from '../components/sign/SignDemonstrationPlayer';
import { useT } from '../i18n/translations';

function resolveEmergencySigns(phrase: EmergencyPhrase): {
  signs: SignDictionaryEntry[];
  unsupportedTokens: string[];
} {
  const direct = ISL_DICTIONARY.find((entry) => entry.gloss === phrase.gloss);
  if (direct) {
    return { signs: [direct], unsupportedTokens: [] };
  }
  const translated = translateTextToIsl(phrase.text.en || phrase.gloss);
  return {
    signs: translated.matchedSigns,
    unsupportedTokens: translated.unsupportedTokens,
  };
}

export const EmergencyPage: React.FC = () => {
  const { speech, setLanguage } = useSettingsStore();
  const { t, lang } = useT();
  const [phrases, setPhrases] = useState<EmergencyPhrase[]>(DEFAULT_EMERGENCY_PHRASES);
  const [selected, setSelected] = useState<EmergencyPhrase>(DEFAULT_EMERGENCY_PHRASES[0]);
  const [playAllSigns, setPlayAllSigns] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [customText, setCustomText] = useState('');
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  const selectedAvatarData = useMemo(() => resolveEmergencySigns(selected), [selected]);

  const allEmergencyAvatarSigns = useMemo(() => {
    const list: SignDictionaryEntry[] = [];
    const seen = new Set<string>();
    for (const phrase of phrases) {
      const { signs } = resolveEmergencySigns(phrase);
      for (const sign of signs) {
        if (!seen.has(sign.gloss)) {
          list.push(sign);
          seen.add(sign.gloss);
        }
      }
    }
    return list;
  }, [phrases]);

  useEffect(() => {
    indexedDbService.getCustomEmergencyPhrases().then((custom) => {
      if (custom.length > 0) {
        setPhrases([...DEFAULT_EMERGENCY_PHRASES, ...custom]);
      }
    });
  }, []);

  const speakPhrase = (phrase: EmergencyPhrase, lang: SupportedLanguage = speech.language) => {
    const text = phrase.text[lang] || phrase.text.en;
    const res = speechService.speak(text, lang, {
      rate: speech.speechRate,
      volume: speech.volume,
      voiceURI: speech.selectedVoiceURI,
      fallbackEnglishText: phrase.text.en,
    });
    setSpeechNotice(res.reason || null);
  };

  const handleSelectPhrase = (phrase: EmergencyPhrase) => {
    setSelected(phrase);
    setPlayAllSigns(false);
    speakPhrase(phrase, speech.language);
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customText.trim();
    if (!trimmed) return;
    const newPhrase: EmergencyPhrase = {
      id: `custom-${Date.now()}`,
      gloss: trimmed.toUpperCase().slice(0, 16),
      emoji: '🚨',
      category: 'communication',
      text: { en: trimmed, te: trimmed, hi: trimmed },
      isCustom: true,
    };
    await indexedDbService.saveCustomEmergencyPhrase(newPhrase);
    setPhrases((prev) => [...prev, newPhrase]);
    setSelected(newPhrase);
    setPlayAllSigns(false);
    setCustomText('');
  };

  const handleDeleteCustom = async (id: string) => {
    await indexedDbService.deleteCustomEmergencyPhrase(id);
    setPhrases((prev) => prev.filter((p) => p.id !== id));
  };

  const displayText = selected.text[speech.language] || selected.text.en;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Disclaimer */}
      <div
        role="note"
        className="p-4 rounded-2xl border border-rose-500/40 bg-rose-950/30 flex items-start gap-3 text-xs text-rose-200"
      >
        <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
        <div className="flex-1">
          <strong className="text-sm text-white block">
            {t.pages.emergencyTitle}
          </strong>
          {lang === 'en' ? (
            <>
              This board helps you communicate urgent needs quickly in person. It is{' '}
              <strong>not</strong> an emergency dispatch system (e.g., 112/911) or a replacement for
              professional medical interpretation.
            </>
          ) : (
            t.pages.emergencyDesc
          )}
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-900/50 hover:bg-rose-800/60 border border-rose-500/40 text-xs font-semibold text-white shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.nav.home}</span>
        </Link>
      </div>

      {/* Active Display Card + 3D Emergency Sign Avatar */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div
          className={`lg:col-span-6 rounded-3xl border-2 border-rose-500/60 bg-slate-950 p-6 sm:p-8 space-y-5 ${
            isFullscreen ? 'fixed inset-0 z-50 rounded-none flex flex-col justify-center' : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {(['en', 'te', 'hi'] as SupportedLanguage[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    setLanguage(lang);
                    speakPhrase(selected, lang);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                    speech.language === lang
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {lang === 'en' ? 'English' : lang === 'te' ? 'తెలుగు' : 'हिन्दी'}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => speakPhrase(selected, 'te')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-bold"
              >
                <Volume2 className="w-4 h-4" />
                <span>Speak తెలుగు</span>
              </button>
              <button
                type="button"
                onClick={() => speakPhrase(selected, speech.language)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold"
              >
                <Volume2 className="w-4 h-4" />
                <span>Speak Aloud</span>
              </button>
              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white"
                aria-label={isFullscreen ? 'Exit fullscreen display' : 'Fullscreen display'}
              >
                {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {selected.emoji && (
              <span aria-hidden="true" className="text-4xl sm:text-6xl shrink-0 leading-none select-none">
                {selected.emoji}
              </span>
            )}
            <p className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
              {displayText}
            </p>
          </div>

          {speechNotice && (
            <div role="status" className="text-xs text-amber-300">
              {speechNotice}
            </div>
          )}

          <div className="pt-2 border-t border-rose-500/20 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-rose-400" />
              <span>Tap any emergency card to speak aloud and sign on the 3D avatar.</span>
            </span>
          </div>
        </div>

        {/* 3D Sign Avatar performing Emergency ISL Signs */}
        <section aria-label="Emergency 3D Sign Avatar" className="lg:col-span-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-500/40 bg-slate-900/75 px-4 py-3">
            <div>
              <h2 className="text-sm font-bold text-white">3D Emergency Sign Avatar</h2>
              <p className="text-[11px] text-slate-300">
                {playAllSigns
                  ? `Performing all ${allEmergencyAvatarSigns.length} emergency ISL signs in sequence`
                  : `Performing ${selected.gloss} sign — switch mode to tour all ${allEmergencyAvatarSigns.length} signs`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPlayAllSigns(false)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  !playAllSigns
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                Selected Sign
              </button>
              <button
                type="button"
                onClick={() => setPlayAllSigns(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  playAllSigns
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:text-white border border-rose-500/40'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                <span>Perform All ({allEmergencyAvatarSigns.length})</span>
              </button>
            </div>
          </div>

          <SignDemonstrationPlayer
            signs={playAllSigns ? allEmergencyAvatarSigns : selectedAvatarData.signs}
            unsupportedTokens={playAllSigns ? [] : selectedAvatarData.unsupportedTokens}
            language={speech.language}
            avatarVariant="mascot"
            modeLabel={playAllSigns ? 'All Emergency Signs' : `Emergency Sign: ${selected.gloss}`}
          />
        </section>
      </div>

      {/* Large Accessible Buttons Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {phrases.map((phrase) => {
          const active = selected.id === phrase.id;
          return (
            <div
              key={phrase.id}
              className={`relative rounded-2xl border-2 p-5 transition-colors ${
                active
                  ? 'border-rose-500 bg-rose-950/35'
                  : 'border-slate-700 bg-slate-900/70 hover:border-rose-400/60'
              }`}
            >
              <button
                type="button"
                onClick={() => handleSelectPhrase(phrase)}
                className="w-full text-left flex items-start gap-3.5"
              >
                {phrase.emoji && (
                  <span
                    aria-hidden="true"
                    className="text-3xl leading-none shrink-0 mt-0.5 select-none"
                  >
                    {phrase.emoji}
                  </span>
                )}
                <div className="space-y-1.5 min-w-0">
                  <div className="text-xs font-bold uppercase tracking-wider text-rose-400">
                    {phrase.gloss}
                  </div>
                  <div className="text-lg font-bold text-white">
                    {phrase.text[speech.language] || phrase.text.en}
                  </div>
                </div>
              </button>

              {phrase.isCustom && (
                <button
                  type="button"
                  onClick={() => handleDeleteCustom(phrase.id)}
                  aria-label="Delete custom emergency phrase"
                  className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Custom Emergency Phrase */}
      <form
        onSubmit={handleAddCustom}
        className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          value={customText}
          onChange={(e) => setCustomText(e.target.value)}
          placeholder="Add a custom emergency phrase (saved locally on this device)..."
          aria-label="Custom emergency phrase"
          className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-4 py-2.5 text-sm text-white"
        />
        <button
          type="submit"
          disabled={!customText.trim()}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>Add Phrase</span>
        </button>
      </form>
    </div>
  );
};
