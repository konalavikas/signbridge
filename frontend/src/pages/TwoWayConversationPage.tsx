import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  FolderOpen,
  Languages,
  Mic,
  MicOff,
  Send,
  Trash2,
  Volume2,
} from 'lucide-react';
import { VoiceWaveform } from '../components/common/VoiceWaveform';
import { WebcamSignCanvas } from '../components/camera/WebcamSignCanvas';
import { RecognitionStatusPanel } from '../components/translator/RecognitionStatusPanel';
import { SentenceBuilderPanel } from '../components/translator/SentenceBuilderPanel';
import { SignDemonstrationPlayer } from '../components/sign/SignDemonstrationPlayer';
import { useTranslatorStore } from '../stores/useTranslatorStore';
import { useConversationStore } from '../stores/useConversationStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { recognitionPipeline } from '../services/ai/signClassifier';
import { indexedDbService } from '../services/indexedDbService';
import {
  inferRomanizedLanguage,
  translateSpeechOrTextToIsl,
} from '../services/reverseTranslator';
import { detectScriptLanguage } from '../services/sentenceBuilder';
import { speechService } from '../services/speechService';
import { ISL_DICTIONARY } from '../data/islDictionary';
import {
  extractDriveFolderId,
  getIslDriveFoldersForText,
  type IslDriveFolderEntry,
} from '../data/islDriveLibrary';
import type { FrameLandmarks, SignDictionaryEntry, SupportedLanguage } from '../types/sign';
import { useT } from '../i18n/translations';

interface BrowserSpeechRecognitionResult extends ArrayLike<{ transcript: string }> {
  isFinal?: boolean;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous?: boolean;
  onresult: (ev: { results: ArrayLike<BrowserSpeechRecognitionResult> }) => void;
  onerror: (ev: { error: string }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

const SPEECH_LANG_OPTIONS: Array<{
  code: SupportedLanguage;
  label: string;
  locale: string;
}> = [
  { code: 'en', label: 'English', locale: 'en-IN' },
  { code: 'te', label: 'తెలుగు', locale: 'te-IN' },
  { code: 'hi', label: 'हिन्दी', locale: 'hi-IN' },
];

const QUICK_PHRASES_BY_LANG: Record<SupportedLanguage, string[]> = {
  en: [
    'How are you doing?',
    'I am fine, thank you',
    'Good morning, please come',
    'What are you doing?',
    'Tea or water please',
  ],
  te: [
    'మీరు ఎలా ఉన్నారు?',
    'నేను బాగున్నాను, ధన్యవాదాలు',
    'శుభోదయం, దయచేసి రండి',
    'నాకు నీళ్ళు కావాలి',
    'నాకు సహాయం కావాలి',
  ],
  hi: [
    'आप कैसे हैं?',
    'मैं ठीक हूँ, धन्यवाद',
    'सुप्रभात, कृपया आइए',
    'मुझे पानी चाहिए',
    'मुझे मदद चाहिए',
  ],
};

const PLACEHOLDER_BY_LANG: Record<SupportedLanguage, string> = {
  en: "Speak or type in English (e.g., 'How are you doing?', 'Good morning, tea please')",
  te: "Speak or type in Telugu — auto-translated to English & ISL signs (e.g., 'మీరు ఎలా ఉన్నారు?', 'నాకు నీళ్ళు కావాలి')",
  hi: "Speak or type in Hindi — auto-translated to English & ISL signs (e.g., 'आप कैसे हैं?', 'मुझे पानी चाहिए')",
};

export const TwoWayConversationPage: React.FC = () => {
  const { t } = useT();
  const { recognition, setRecognition, addToken, clearSentence, sentenceResult } =
    useTranslatorStore();
  const { messages, addMessage, clearMessages } = useConversationStore();
  const {
    speech,
    recognition: recSettings,
    privacy,
    isOnline,
    updatePrivacy,
  } = useSettingsStore();

  const [hearingInput, setHearingInput] = useState('');
  const [speechInputLang, setSpeechInputLang] = useState<SupportedLanguage>(speech.language);
  const [autoConvertVoice, setAutoConvertVoice] = useState(true);
  const [isTranslatingReply, setIsTranslatingReply] = useState(false);
  const [lastHearingOriginal, setLastHearingOriginal] = useState('');
  const [lastHearingSourceLang, setLastHearingSourceLang] = useState<SupportedLanguage>('en');
  const [lastHearingReply, setLastHearingReply] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [activeReplaySigns, setActiveReplaySigns] = useState<SignDictionaryEntry[]>([]);
  const [activeUnsupported, setActiveUnsupported] = useState<string[]>([]);
  const [recognitionMode, setRecognitionMode] = useState<'words' | 'isl-alphabets' | 'isl-numbers'>('words');
  const [previewIslFolder, setPreviewIslFolder] = useState<IslDriveFolderEntry | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const autoConvertVoiceRef = useRef(autoConvertVoice);
  const hearingInputRef = useRef(hearingInput);
  const interimTranscriptRef = useRef('');
  const speechLangRef = useRef<SupportedLanguage>(speechInputLang);
  autoConvertVoiceRef.current = autoConvertVoice;
  hearingInputRef.current = hearingInput;
  speechLangRef.current = speechInputLang;

  useEffect(() => {
    setSpeechInputLang(speech.language);
  }, [speech.language]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup stop errors
      }
    };
  }, []);

  useEffect(() => {
    recognitionPipeline.init('isl');
    indexedDbService
      .getAllCalibrationSamples()
      .then((samples) => recognitionPipeline.updateCalibratedSamples(samples))
      .catch(() => {});
  }, []);

  const handleFrameLandmarks = useCallback(
    async (frame: FrameLandmarks | null, fps: number) => {
      const result = await recognitionPipeline.processFrame(frame, fps, {
        confidenceThreshold: recSettings.confidenceThreshold,
        unknownThreshold: recSettings.unknownThreshold,
        duplicateCooldownMs: recSettings.duplicateCooldownMs,
        mode: recognitionMode,
        signLanguage: 'isl',
      });
      setRecognition(result);
      if (result.acceptedGloss) {
        addToken(result.acceptedGloss);
        const entry = ISL_DICTIONARY.find((s) => s.gloss === result.acceptedGloss);
        const englishFallback = entry
          ? entry.meanings.en
          : result.acceptedGloss.toLowerCase().replace(/_/g, ' ');
        const wordToSpeak = entry
          ? entry.meanings[speech.language] || englishFallback
          : englishFallback;
        speechService.speak(wordToSpeak, speech.language, {
          rate: speech.speechRate,
          volume: speech.volume,
          voiceURI: speech.selectedVoiceURI,
          fallbackEnglishText: englishFallback,
        });
      }
    },
    [
      addToken,
      recSettings.confidenceThreshold,
      recSettings.duplicateCooldownMs,
      recSettings.unknownThreshold,
      recognitionMode,
      setRecognition,
      speech.language,
      speech.selectedVoiceURI,
      speech.speechRate,
      speech.volume,
    ]
  );

  const handleDeafConfirmSend = async (confirmedText: string, tokens: string[]) => {
    const translatedText = {
      en: confirmedText,
      te: sentenceResult.translations.te || confirmedText,
      hi: sentenceResult.translations.hi || confirmedText,
    };
    await addMessage({
      sender: 'deaf_signer',
      rawSigns: tokens,
      originalText: confirmedText,
      translatedText,
      selectedLanguage: speech.language,
      confirmed: true,
    });
    clearSentence();
  };

  const processHearingReply = useCallback(
    async (rawText: string, preferredLang: SupportedLanguage) => {
      const text = rawText.trim();
      if (!text) return;

      // Clear buffer ref immediately so subsequent voice turns never concatenate stale text
      hearingInputRef.current = '';
      setHearingInput('');
      setMicError(null);
      setIsTranslatingReply(true);
      try {
        const result = await translateSpeechOrTextToIsl(text, preferredLang, {
          isOnline,
        });

        setLastHearingOriginal(result.originalText);
        setLastHearingSourceLang(result.sourceLanguage);
        setLastHearingReply(result.englishText);
        setActiveReplaySigns(result.reverse.matchedSigns);
        setActiveUnsupported(result.reverse.unsupportedTokens);

        const translatedText = {
          en: result.englishText,
          te: result.sourceLanguage === 'te' ? result.originalText : result.englishText,
          hi: result.sourceLanguage === 'hi' ? result.originalText : result.englishText,
        };

        await addMessage({
          sender: 'hearing_speaker',
          originalText: result.englishText,
          translatedText,
          selectedLanguage: result.sourceLanguage,
          matchedSignIds: result.reverse.matchedSigns.map((s) => s.id),
          unsupportedTokens: result.reverse.unsupportedTokens,
          confirmed: true,
        });
      } catch {
        setHearingInput(text);
        setMicError('Could not translate and convert that message to ISL signs. Please try again.');
      } finally {
        setIsTranslatingReply(false);
      }
    },
    [addMessage, isOnline]
  );

  const handleHearingSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    await processHearingReply(hearingInput, speechInputLang);
  };

  const stopActiveRecognition = () => {
    const activeRec = recognitionRef.current;
    recognitionRef.current = null;
    interimTranscriptRef.current = '';
    setInterimTranscript('');
    if (activeRec) {
      try {
        activeRec.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setIsListening(false);
  };

  const startSpeechRecognition = (targetLang: SupportedLanguage) => {
    setMicError(null);
    if (!speechService.isSttSupported()) {
      setMicError('Speech-to-Text is not supported in this browser. Please type your reply below.');
      return;
    }

    stopActiveRecognition();

    try {
      const win = window as unknown as Record<string, new () => BrowserSpeechRecognition>;
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

      const rec = new SpeechRec();
      rec.lang =
        SPEECH_LANG_OPTIONS.find((opt) => opt.code === targetLang)?.locale || 'en-IN';
      rec.interimResults = true;
      rec.continuous = false;
      updatePrivacy({ micConsentGranted: true });
      recognitionRef.current = rec;

      const submitRecognizedTranscript = (spoken: string) => {
        const effectiveLang =
          detectScriptLanguage(spoken) ?? inferRomanizedLanguage(spoken) ?? speechLangRef.current;
        if (autoConvertVoiceRef.current) {
          const existing = hearingInputRef.current.trim();
          const combined = existing ? `${existing} ${spoken}` : spoken;
          void processHearingReply(combined, effectiveLang);
        } else {
          setHearingInput((prev) => (prev ? `${prev} ${spoken}` : spoken));
        }
      };

      rec.onresult = (event) => {
        if (recognitionRef.current !== rec) return;
        const count = event.results.length;
        if (count === 0) return;

        let combinedTranscript = '';
        for (let i = 0; i < count; i++) {
          const seg = (event.results[i]?.[0]?.transcript || '').trim();
          if (seg) combinedTranscript = combinedTranscript ? `${combinedTranscript} ${seg}` : seg;
        }
        const transcript = combinedTranscript.trim();
        if (!transcript) return;

        const lastResult = event.results[count - 1];
        const isFinal = lastResult?.isFinal !== false;

        if (!isFinal) {
          interimTranscriptRef.current = transcript;
          setInterimTranscript(transcript);
          return;
        }

        interimTranscriptRef.current = '';
        setInterimTranscript('');
        submitRecognizedTranscript(transcript);
      };
      rec.onerror = (ev) => {
        if (recognitionRef.current !== rec) return;
        const errCode = ev.error;
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
          setMicError('Microphone permission denied. Please allow mic access or type your message.');
        } else if (errCode === 'no-speech') {
          setMicError('No speech heard. Click Use Microphone again and speak clearly near your mic.');
        } else if (errCode === 'audio-capture') {
          setMicError('No microphone device found. Connect a microphone or type below.');
        } else if (errCode === 'language-not-supported') {
          setMicError('Voice recognition for this language is unavailable in this browser. Type your message below or switch language.');
        } else if (errCode === 'network') {
          setMicError('Voice recognition needs internet access in this browser. You can still type or tap Quick Phrases below.');
        } else if (errCode !== 'aborted') {
          setMicError(`Speech recognition error: ${errCode}`);
        }
        interimTranscriptRef.current = '';
        setInterimTranscript('');
        recognitionRef.current = null;
        setIsListening(false);
      };
      rec.onend = () => {
        if (recognitionRef.current !== rec) return;
        const pendingInterim = interimTranscriptRef.current.trim();
        interimTranscriptRef.current = '';
        setInterimTranscript('');
        recognitionRef.current = null;
        setIsListening(false);
        if (pendingInterim) {
          submitRecognizedTranscript(pendingInterim);
        }
      };

      setIsListening(true);
      rec.start();
    } catch {
      recognitionRef.current = null;
      interimTranscriptRef.current = '';
      setInterimTranscript('');
      setMicError('Unable to start microphone recognition.');
      setIsListening(false);
    }
  };

  const handleSpeechLangChange = (nextLang: SupportedLanguage) => {
    setSpeechInputLang(nextLang);
    setMicError(null);
    if (isListening) {
      startSpeechRecognition(nextLang);
    }
  };

  const toggleSpeechToText = () => {
    if (isListening) {
      stopActiveRecognition();
      return;
    }
    startSpeechRecognition(speechInputLang);
  };

  const activeIslFolders = lastHearingReply
    ? getIslDriveFoldersForText(lastHearingReply)
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {t.conversation.title}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {t.conversation.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={privacy.saveHistoryLocally}
              onChange={(e) => updatePrivacy({ saveHistoryLocally: e.target.checked })}
            />
            <span>Opt-in: Save conversation locally</span>
          </label>
        </div>
      </div>

      {/* Split Screen */}
      <div className="grid lg:grid-cols-2 gap-6 items-start">
        {/* Deaf Signer's Side */}
        <section aria-label="Deaf Signer Workspace" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--accent-primary)]/40 text-[var(--accent-primary)] text-xs font-semibold inline-block">
              {t.conversation.deafSide} (ISL / Sign → Speech)
            </div>
            <div className="inline-flex rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setRecognitionMode('words');
                  recognitionPipeline.reset();
                }}
                className={`px-2.5 py-1 rounded-lg font-semibold ${
                  recognitionMode === 'words'
                    ? 'btn-gold-primary'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Words
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecognitionMode('isl-alphabets');
                  recognitionPipeline.reset();
                }}
                className={`px-2.5 py-1 rounded-lg font-semibold ${
                  recognitionMode === 'isl-alphabets'
                    ? 'btn-gold-primary'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                ISL A–Z
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecognitionMode('isl-numbers');
                  recognitionPipeline.reset();
                }}
                className={`px-2.5 py-1 rounded-lg font-semibold ${
                  recognitionMode === 'isl-numbers'
                    ? 'btn-gold-primary'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                0–10
              </button>
            </div>
          </div>
          <WebcamSignCanvas onFrameLandmarks={handleFrameLandmarks} compact />
          <RecognitionStatusPanel recognition={recognition} onAcceptToken={addToken} />
          <SentenceBuilderPanel onConfirmAndSend={handleDeafConfirmSend} />
        </section>

        {/* Hearing Person's Side */}
        <section aria-label="Hearing Person Workspace" className="space-y-4">
          <div className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-500 text-xs font-semibold inline-block">
            {t.conversation.hearingSide} (Speech / Text → ISL)
          </div>

          <form
            onSubmit={handleHearingSend}
            className="glass-card rounded-2xl p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <h2 className="font-semibold text-base text-[var(--text-primary)]">{t.conversation.speakOrType}</h2>
                {isListening && (
                  <VoiceWaveform
                    active
                    label={`${t.conversation.listening} (${speechInputLang.toUpperCase()})`}
                  />
                )}
              </div>
              <button
                type="button"
                onClick={toggleSpeechToText}
                aria-label={`Toggle Speech Mode (${speechInputLang.toUpperCase()})`}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                  isListening
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-primary)]'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[var(--accent-primary)]" />}
                <span>{isListening ? t.conversation.listening : t.conversation.useMic}</span>
              </button>
            </div>

            {/* Speech Mode Language Selector (EN / TE / HI -> English -> ISL) */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/70 px-3 py-2">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Speech input language">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-secondary)] mr-1">
                  <Languages className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>Speak in:</span>
                </span>
                {SPEECH_LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => handleSpeechLangChange(opt.code)}
                    aria-pressed={speechInputLang === opt.code}
                    aria-label={`Speak in ${opt.label}`}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      speechInputLang === opt.code
                        ? 'btn-gold-primary'
                        : 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoConvertVoice}
                  onChange={(e) => setAutoConvertVoice(e.target.checked)}
                />
                <span>Auto-translate &amp; sign voice</span>
              </label>
            </div>

            {interimTranscript && (
              <div
                role="status"
                className="text-xs px-3 py-2 rounded-lg bg-[var(--accent-primary)]/10 border border-[var(--accent-primary)]/35 text-[var(--text-primary)]"
              >
                <span className="font-semibold text-[var(--accent-primary)]">Hearing speech:</span>{' '}
                {interimTranscript}
              </div>
            )}

            {micError && (
              <div role="alert" className="text-xs px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-500">
                {micError}
              </div>
            )}

            <textarea
              rows={3}
              value={hearingInput || interimTranscript}
              onChange={(e) => setHearingInput(e.target.value)}
              placeholder={PLACEHOLDER_BY_LANG[speechInputLang]}
              aria-label="Hearing person reply message"
              className="w-full rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70"
            />

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)] mr-1">
                {t.conversation.quickPhrases}
              </span>
              {QUICK_PHRASES_BY_LANG[speechInputLang].map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => setHearingInput(phrase)}
                  className="px-2.5 py-1 rounded-lg text-[11px] bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  {phrase}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="submit"
                disabled={!hearingInput.trim() || isTranslatingReply}
                className="btn-gold-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl disabled:opacity-40 text-xs font-semibold"
              >
                <Send className="w-4 h-4" />
                <span>{isTranslatingReply ? 'Translating to English & ISL...' : t.conversation.sendBtn}</span>
              </button>
              {speechInputLang !== 'en' && (
                <span className="text-[11px] text-[var(--text-secondary)]">
                  {speechInputLang === 'te' ? 'తెలుగు' : 'हिन्दी'} → English → ISL Signs
                </span>
              )}
            </div>
          </form>

          {lastHearingReply && (
            <div
              role="status"
              className="glass-card rounded-2xl p-4 space-y-2 border border-emerald-500/35"
            >
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
                <span>
                  {lastHearingSourceLang !== 'en'
                    ? `Translated (${lastHearingSourceLang.toUpperCase()} → English → ISL)`
                    : 'English → ISL Sign Conversion'}
                </span>
              </div>
              {lastHearingSourceLang !== 'en' && lastHearingOriginal && (
                <p className="text-xs text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)]">
                    Spoken ({lastHearingSourceLang.toUpperCase()}):
                  </strong>{' '}
                  {lastHearingOriginal}
                </p>
              )}
              <p className="text-sm text-[var(--text-primary)] font-semibold flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-emerald-400">English:</span>
                <span>{lastHearingReply}</span>
                {activeReplaySigns.length > 0 && (
                  <>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--accent-primary)] inline" />
                    <span className="font-mono text-xs text-[var(--accent-primary)]">
                      {activeReplaySigns.map((s) => s.gloss).join(' + ')}
                    </span>
                  </>
                )}
              </p>
            </div>
          )}

          {activeIslFolders.length > 0 && (
            <div className="glass-card rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
                <FolderOpen className="w-4 h-4" />
                <span>ISL Drive Video References for &ldquo;{lastHearingReply}&rdquo;</span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Click any folder below to play its Google Drive sign videos directly inside the page (or open in Drive):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeIslFolders.map(({ token, folder }) => {
                  const isPreviewing = previewIslFolder?.srNo === folder.srNo;
                  return (
                    <div key={`${token}-${folder.srNo}`} className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setPreviewIslFolder((p) => (p?.srNo === folder.srNo ? null : folder))}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                          isPreviewing
                            ? 'btn-gold-primary'
                            : 'border border-[var(--accent-primary)]/40 bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-[var(--text-primary)]'
                        }`}
                      >
                        <FolderOpen className="w-3 h-3" />
                        <span>Folder {folder.folderName} ({token})</span>
                      </button>
                      <a
                        href={folder.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open Folder ${folder.folderName} in Google Drive`}
                        className="p-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)] text-[var(--accent-primary)]"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  );
                })}
              </div>
              {previewIslFolder && extractDriveFolderId(previewIslFolder.link) && (
                <iframe
                  title={`ISL Drive Folder ${previewIslFolder.folderName}`}
                  src={`https://drive.google.com/embeddedfolderview?id=${extractDriveFolderId(previewIslFolder.link)}#grid`}
                  className="w-full h-[280px] rounded-xl border border-[var(--border-color)] bg-white"
                />
              )}
            </div>
          )}

          <SignDemonstrationPlayer
            signs={activeReplaySigns}
            unsupportedTokens={activeUnsupported}
            language={speech.language}
          />
        </section>
      </div>

      {/* Unified Conversation Timeline */}
      <section className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-base text-[var(--text-primary)]">{t.conversation.timelineTitle}</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {privacy.saveHistoryLocally
                ? 'Saving locally to IndexedDB (opt-in enabled).'
                : 'Session-only mode (not saved after closing).'}
            </p>
          </div>
          <button
            type="button"
            onClick={clearMessages}
            disabled={messages.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-rose-500/40 text-xs text-[var(--text-primary)] disabled:opacity-40"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.conversation.clearConv}</span>
          </button>
        </div>

        {messages.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)] py-4 text-center">
            {t.conversation.noMessages}
          </p>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-4 rounded-xl border ${
                  msg.sender === 'deaf_signer'
                    ? 'bg-[var(--bg-secondary)] border-[var(--accent-primary)]/40'
                    : 'bg-emerald-500/10 border-emerald-500/35'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)] mb-1.5">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {msg.sender === 'deaf_signer' ? t.conversation.deafLabel : t.conversation.hearingLabel}
                  </span>
                  <span>{new Date(msg.timestamp).toLocaleTimeString()}</span>
                </div>

                {msg.rawSigns && msg.rawSigns.length > 0 && (
                  <div className="text-xs text-[var(--accent-primary)] mb-1 font-mono">
                    Signs: {msg.rawSigns.join(' + ')}
                  </div>
                )}

                <p className="text-sm text-[var(--text-primary)] font-medium">{msg.originalText}</p>

                {msg.selectedLanguage !== 'en' && (
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    {msg.selectedLanguage.toUpperCase()}: {msg.translatedText[msg.selectedLanguage]}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 mt-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      speechService.speak(
                        msg.translatedText[msg.selectedLanguage] || msg.originalText,
                        msg.selectedLanguage,
                        { rate: speech.speechRate, volume: speech.volume }
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-xs text-[var(--text-primary)]"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>{t.conversation.replayAudio}</span>
                  </button>
                  {((msg.matchedSignIds && msg.matchedSignIds.length > 0) ||
                    (msg.unsupportedTokens && msg.unsupportedTokens.length > 0)) && (
                    <button
                      type="button"
                      onClick={() => {
                        const matched = ISL_DICTIONARY.filter((s) =>
                          msg.matchedSignIds?.includes(s.id)
                        );
                        setLastHearingOriginal(
                          msg.translatedText[msg.selectedLanguage] || msg.originalText
                        );
                        setLastHearingSourceLang(msg.selectedLanguage);
                        setLastHearingReply(msg.originalText);
                        setActiveReplaySigns(matched);
                        setActiveUnsupported(msg.unsupportedTokens || []);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-xs text-[var(--text-primary)]"
                    >
                      <span>{t.conversation.replaySigns}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
