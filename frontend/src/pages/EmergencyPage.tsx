import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Maximize2,
  Minimize2,
  Phone,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  DEFAULT_EMERGENCY_PHRASES,
  EMERGENCY_CATEGORIES,
  EMERGENCY_HELPLINES,
  normalizeEmergencyCategory,
} from '../data/emergencyPhrases';
import { ISL_DICTIONARY } from '../data/islDictionary';
import type { EmergencyPhrase } from '../types/conversation';
import type { SignDictionaryEntry, SupportedLanguage } from '../types/sign';
import { useSettingsStore } from '../stores/useSettingsStore';
import { speechService } from '../services/speechService';
import { indexedDbService } from '../services/indexedDbService';
import { translateTextToIsl } from '../services/reverseTranslator';
import { SignDemonstrationPlayer } from '../components/sign/SignDemonstrationPlayer';
import { useT } from '../i18n/translations';

type CategoryFilter = 'all' | 'hospital' | 'police' | 'accident' | 'urgent';

const CATEGORY_BADGE_STYLES: Record<'hospital' | 'police' | 'accident' | 'urgent', string> = {
  hospital: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  police: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  accident: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  urgent: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

function resolveEmergencySigns(phrase: EmergencyPhrase): {
  signs: SignDictionaryEntry[];
  unsupportedTokens: string[];
} {
  const direct = ISL_DICTIONARY.find((entry) => entry.gloss === phrase.gloss);
  if (direct) {
    return { signs: [direct], unsupportedTokens: [] };
  }
  const translated = translateTextToIsl(phrase.text.en || phrase.gloss);
  if (translated.matchedSigns.length > 0) {
    return {
      signs: translated.matchedSigns,
      unsupportedTokens: translated.unsupportedTokens,
    };
  }
  const fallbackGloss =
    normalizeEmergencyCategory(phrase.category) === 'hospital'
      ? 'DOCTOR'
      : normalizeEmergencyCategory(phrase.category) === 'police'
        ? 'POLICE'
        : normalizeEmergencyCategory(phrase.category) === 'accident'
          ? 'ACCIDENT'
          : 'EMERGENCY';
  const fallback = ISL_DICTIONARY.find((entry) => entry.gloss === fallbackGloss);
  return {
    signs: fallback ? [fallback] : [],
    unsupportedTokens: translated.unsupportedTokens,
  };
}

export const EmergencyPage: React.FC = () => {
  const { speech, setLanguage } = useSettingsStore();
  const { t, lang } = useT();
  const [phrases, setPhrases] = useState<EmergencyPhrase[]>(DEFAULT_EMERGENCY_PHRASES);
  const [selected, setSelected] = useState<EmergencyPhrase>(DEFAULT_EMERGENCY_PHRASES[0]);
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [playAllSigns, setPlayAllSigns] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [customText, setCustomText] = useState('');
  const [customCategory, setCustomCategory] = useState<'hospital' | 'police' | 'accident' | 'urgent'>('urgent');
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  const selectedAvatarData = useMemo(() => resolveEmergencySigns(selected), [selected]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: phrases.length,
      hospital: 0,
      police: 0,
      accident: 0,
      urgent: 0,
    };
    for (const p of phrases) {
      counts[normalizeEmergencyCategory(p.category)] += 1;
    }
    return counts;
  }, [phrases]);

  const filteredPhrases = useMemo(() => {
    if (activeCategory === 'all') return phrases;
    return phrases.filter((p) => normalizeEmergencyCategory(p.category) === activeCategory);
  }, [phrases, activeCategory]);

  const allEmergencyAvatarSigns = useMemo(() => {
    const list: SignDictionaryEntry[] = [];
    const seen = new Set<string>();
    for (const phrase of filteredPhrases) {
      const { signs } = resolveEmergencySigns(phrase);
      for (const sign of signs) {
        if (!seen.has(sign.gloss)) {
          list.push(sign);
          seen.add(sign.gloss);
        }
      }
    }
    return list;
  }, [filteredPhrases]);

  useEffect(() => {
    indexedDbService.getCustomEmergencyPhrases().then((custom) => {
      if (custom.length > 0) {
        setPhrases([...DEFAULT_EMERGENCY_PHRASES, ...custom]);
      }
    });
  }, []);

  const speakPhrase = (phrase: EmergencyPhrase, speakLang: SupportedLanguage = speech.language) => {
    const text = phrase.text[speakLang] || phrase.text.en;
    const res = speechService.speak(text, speakLang, {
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
      emoji: '📌',
      category: customCategory,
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
  const activeCatMeta =
    EMERGENCY_CATEGORIES.find((c) => c.id === activeCategory) || EMERGENCY_CATEGORIES[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {/* Disclaimer + Quick Helpline Strip */}
      <div
        role="note"
        className="p-4 rounded-2xl border border-rose-500/40 bg-rose-950/30 space-y-3 text-xs text-rose-200"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <strong className="text-sm text-white block">
              {t.pages.emergencyTitle}
            </strong>
            {lang === 'en' ? (
              <>
                Quick-access phrases for hospitals, police stations, accidents, and urgent needs.
                It is <strong>not</strong> an emergency dispatch system (e.g., 112/911) or a
                replacement for professional medical interpretation.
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

        {/* Quick Dial Helplines (India) */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-rose-500/20">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-300 mr-1">
            Quick Dial:
          </span>
          {EMERGENCY_HELPLINES.map((line) => (
            <a
              key={line.number}
              href={`tel:${line.number}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-900/50 hover:bg-rose-700/70 border border-rose-500/40 text-[11px] font-bold text-white transition-colors"
              aria-label={`Call ${line.label[lang]} helpline ${line.number}`}
            >
              <Phone className="w-3 h-3 text-rose-300" />
              <span aria-hidden="true">{line.emoji}</span>
              <span>{line.label[lang]}</span>
              <span className="text-amber-300">{line.number}</span>
            </a>
          ))}
        </div>
      </div>

      {/* Main Split: Left (Selected Phrase + Emergency Phrases beside Avatar) | Right (3D Emergency Sign Avatar) */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Active Card + Category Tabs + Emergency Phrase Cards + Custom Input */}
        <div className="lg:col-span-6 space-y-4">
          {/* Active Phrase Display Card */}
          <div
            className={`rounded-3xl border-2 border-rose-500/60 bg-slate-950 p-5 space-y-4 ${
              isFullscreen ? 'fixed inset-0 z-50 rounded-none flex flex-col justify-center p-8' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(['en', 'te', 'hi'] as SupportedLanguage[]).map((buttonLang) => (
                  <button
                    key={buttonLang}
                    type="button"
                    onClick={() => {
                      setLanguage(buttonLang);
                      speakPhrase(selected, buttonLang);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                      speech.language === buttonLang
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {buttonLang === 'en' ? 'English' : buttonLang === 'te' ? 'తెలుగు' : 'हिन्दी'}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => speakPhrase(selected, 'te')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Speak తెలుగు</span>
                </button>
                <button
                  type="button"
                  onClick={() => speakPhrase(selected, speech.language)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Speak Aloud</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsFullscreen((v) => !v)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white"
                  aria-label={isFullscreen ? 'Exit fullscreen display' : 'Fullscreen display'}
                >
                  {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              {selected.emoji && (
                <span aria-hidden="true" className="text-4xl sm:text-5xl shrink-0 leading-none select-none">
                  {selected.emoji}
                </span>
              )}
              <div className="min-w-0">
                <span
                  className={`inline-block mb-1 px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider ${
                    CATEGORY_BADGE_STYLES[normalizeEmergencyCategory(selected.category)]
                  }`}
                >
                  {selected.gloss} • {normalizeEmergencyCategory(selected.category)}
                </span>
                <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
                  {displayText}
                </p>
              </div>
            </div>

            {speechNotice && (
              <div role="status" className="text-xs text-amber-300">
                {speechNotice}
              </div>
            )}

            <div className="pt-2 border-t border-rose-500/20 flex items-center gap-1.5 text-[11px] text-slate-300">
              <Sparkles className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>Tap any emergency card below to speak aloud and sign on the 3D avatar.</span>
            </div>
          </div>

          {/* Emergency Communication Mode: Category Tabs + All Phrase Cards (fills left space beside avatar) */}
          <section
            aria-label="Emergency Communication Mode Phrases"
            className="rounded-3xl border border-rose-500/30 bg-slate-950/75 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white">
                Emergency Phrases
                <span className="ml-2 text-xs font-semibold text-rose-300">
                  ({filteredPhrases.length})
                </span>
              </h2>
              {activeCatMeta.helpline && (
                <a
                  href={`tel:${activeCatMeta.helpline.number}`}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 hover:underline"
                >
                  <Phone className="w-3 h-3" />
                  <span>
                    {activeCatMeta.helpline.label[lang]}: {activeCatMeta.helpline.number}
                  </span>
                </a>
              )}
            </div>

            {/* Category Filter Tabs */}
            <div
              role="tablist"
              aria-label="Emergency situation categories"
              className="flex flex-wrap gap-1.5"
            >
              {EMERGENCY_CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setActiveCategory(cat.id);
                      setPlayAllSigns(false);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      isActive
                        ? 'bg-rose-600 border-rose-500 text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-rose-400/60 hover:text-white'
                    }`}
                  >
                    <span aria-hidden="true">{cat.emoji}</span>
                    <span>{cat.label[lang]}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                        isActive ? 'bg-rose-800/80 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {categoryCounts[cat.id]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Compact Two-Column Phrase Grid aligned beside the 3D Avatar */}
            <div className="grid sm:grid-cols-2 gap-2.5 max-h-[520px] overflow-y-auto pr-1">
              {filteredPhrases.map((phrase) => {
                const active = selected.id === phrase.id;
                const normCat = normalizeEmergencyCategory(phrase.category);
                return (
                  <div
                    key={phrase.id}
                    className={`relative rounded-2xl border p-3 transition-colors ${
                      active
                        ? 'border-rose-500 bg-rose-950/45 shadow-[0_0_16px_rgba(244,63,94,0.2)]'
                        : 'border-slate-800 bg-slate-900/80 hover:border-rose-400/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectPhrase(phrase)}
                      className="w-full text-left flex items-start gap-2.5 pr-4"
                    >
                      {phrase.emoji && (
                        <span
                          aria-hidden="true"
                          className="text-2xl leading-none shrink-0 mt-0.5 select-none"
                        >
                          {phrase.emoji}
                        </span>
                      )}
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
                            {phrase.gloss}
                          </span>
                          <span
                            className={`px-1.5 py-0.2 rounded border text-[9px] font-semibold uppercase ${CATEGORY_BADGE_STYLES[normCat]}`}
                          >
                            {normCat}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-white leading-snug">
                          {phrase.text[speech.language] || phrase.text.en}
                        </div>
                      </div>
                    </button>

                    {phrase.isCustom && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCustom(phrase.id)}
                        aria-label="Delete custom emergency phrase"
                        className="absolute top-2 right-2 p-1 rounded-lg text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Add Custom Emergency Phrase */}
            <form
              onSubmit={handleAddCustom}
              className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row gap-2"
            >
              <select
                value={customCategory}
                onChange={(e) =>
                  setCustomCategory(e.target.value as 'hospital' | 'police' | 'accident' | 'urgent')
                }
                aria-label="Custom phrase category"
                className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
              >
                <option value="urgent">Urgent</option>
                <option value="hospital">Hospital</option>
                <option value="police">Police</option>
                <option value="accident">Accident</option>
              </select>
              <input
                type="text"
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Add custom emergency phrase..."
                aria-label="Custom emergency phrase"
                className="flex-1 rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                disabled={!customText.trim()}
                className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Phrase</span>
              </button>
            </form>
          </section>
        </div>

        {/* RIGHT COLUMN: Sticky 3D Sign Avatar performing Emergency ISL Signs */}
        <section aria-label="Emergency 3D Sign Avatar" className="lg:col-span-6 lg:sticky lg:top-20 space-y-3">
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
    </div>
  );
};
