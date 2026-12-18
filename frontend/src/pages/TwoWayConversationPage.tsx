import React, { useCallback, useEffect, useState } from 'react';
import {
  ExternalLink,
  FolderOpen,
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
import { translateTextToAsl } from '../services/reverseTranslator';
import { speechService } from '../services/speechService';
import { ASL_DICTIONARY } from '../data/aslDictionary';
import {
  extractDriveFolderId,
  getIslDriveFoldersForText,
  type IslDriveFolderEntry,
} from '../data/islDriveLibrary';
import type { FrameLandmarks, SignDictionaryEntry } from '../types/sign';
import { useT } from '../i18n/translations';

export const TwoWayConversationPage: React.FC = () => {
  const { t } = useT();
  const { recognition, setRecognition, addToken, clearSentence, sentenceResult } =
    useTranslatorStore();
  const { messages, addMessage, clearMessages } = useConversationStore();
  const {
    signLanguage,
    setSignLanguage,
    speech,
    recognition: recSettings,
    privacy,
    updatePrivacy,
  } = useSettingsStore();

  const [hearingInput, setHearingInput] = useState('');
  const [lastHearingReply, setLastHearingReply] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [activeReplaySigns, setActiveReplaySigns] = useState<SignDictionaryEntry[]>([]);
  const [activeUnsupported, setActiveUnsupported] = useState<string[]>([]);
  const [recognitionMode, setRecognitionMode] = useState<'words' | 'asl-alphabets' | 'asl-numbers'>('words');
  const [previewIslFolder, setPreviewIslFolder] = useState<IslDriveFolderEntry | null>(null);

  useEffect(() => {
    recognitionPipeline.init(signLanguage);
    indexedDbService
      .getAllCalibrationSamples()
      .then((samples) => recognitionPipeline.updateCalibratedSamples(samples))
      .catch(() => {});
  }, [signLanguage]);

  const handleFrameLandmarks = useCallback(
    async (frame: FrameLandmarks | null, fps: number) => {
      const result = await recognitionPipeline.processFrame(frame, fps, {
        confidenceThreshold: recSettings.confidenceThreshold,
        unknownThreshold: recSettings.unknownThreshold,
        duplicateCooldownMs: recSettings.duplicateCooldownMs,
        mode: recognitionMode,
        signLanguage,
      });
      setRecognition(result);
      if (result.acceptedGloss) {
        addToken(result.acceptedGloss);
        const entry = ASL_DICTIONARY.find((s) => s.gloss === result.acceptedGloss);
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
      signLanguage,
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

  const handleHearingSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = hearingInput.trim();
    if (!text) return;

    const reverse = translateTextToAsl(text);
    setLastHearingReply(text);
    setActiveReplaySigns(reverse.matchedSigns);
    setActiveUnsupported(reverse.unsupportedTokens);

    const translatedText = { en: text, te: text, hi: text };
    await addMessage({
      sender: 'hearing_speaker',
      originalText: text,
      translatedText,
      selectedLanguage: speech.language,
      matchedSignIds: reverse.matchedSigns.map((s) => s.id),
      unsupportedTokens: reverse.unsupportedTokens,
      confirmed: true,
    });
    setHearingInput('');
  };

  const toggleSpeechToText = () => {
    setMicError(null);
    if (!speechService.isSttSupported()) {
      setMicError('Speech-to-Text is not supported in this browser. Please type your reply below.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const SpeechRec =
        (window as unknown as Record<string, new () => {
          lang: string;
          interimResults: boolean;
          onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onerror: (ev: { error: string }) => void;
          onend: () => void;
          start: () => void;
        }>).SpeechRecognition ||
        (window as unknown as Record<string, new () => {
          lang: string;
          interimResults: boolean;
          onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
          onerror: (ev: { error: string }) => void;
          onend: () => void;
          start: () => void;
        }>).webkitSpeechRecognition;

      const rec = new SpeechRec();
      rec.lang = speech.language === 'te' ? 'te-IN' : speech.language === 'hi' ? 'hi-IN' : 'en-IN';
      rec.interimResults = false;
      updatePrivacy({ micConsentGranted: true });

      rec.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript || '';
        setHearingInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      };
      rec.onerror = (ev) => {
        setMicError(
          ev.error === 'not-allowed'
            ? 'Microphone permission denied. Please allow mic access or type your message.'
            : `Speech recognition error: ${ev.error}`
        );
        setIsListening(false);
      };
      rec.onend = () => setIsListening(false);

      setIsListening(true);
      rec.start();
    } catch {
      setMicError('Unable to start microphone recognition.');
      setIsListening(false);
    }
  };

  const activeIslFolders =
    signLanguage === 'isl' && lastHearingReply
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
            {signLanguage === 'isl'
              ? t.conversation.subtitleIsl
              : t.conversation.subtitleAsl}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Conversation sign language mode"
            className="inline-flex rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-0.5 text-xs font-semibold"
          >
            {(['isl', 'asl'] as const).map((langMode) => (
              <button
                key={langMode}
                type="button"
                onClick={() => setSignLanguage(langMode)}
                aria-pressed={signLanguage === langMode}
                className={`px-3 py-1.5 rounded-lg uppercase transition-all ${
                  signLanguage === langMode
                    ? 'btn-gold-primary'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {langMode}
              </button>
            ))}
          </div>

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
              {t.conversation.deafSide} ({signLanguage === 'isl' ? 'ISL / Sign → Speech' : 'ASL → Speech'})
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
                  setRecognitionMode('asl-alphabets');
                  recognitionPipeline.reset();
                }}
                className={`px-2.5 py-1 rounded-lg font-semibold ${
                  recognitionMode === 'asl-alphabets'
                    ? 'btn-gold-primary'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {signLanguage === 'isl' ? 'A–Z' : 'ASL A–Z'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecognitionMode('asl-numbers');
                  recognitionPipeline.reset();
                }}
                className={`px-2.5 py-1 rounded-lg font-semibold ${
                  recognitionMode === 'asl-numbers'
                    ? 'btn-gold-primary'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                1–10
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
            {t.conversation.hearingSide} ({signLanguage === 'isl' ? 'Speech / Text → ISL' : 'Speech / Text → ASL'})
          </div>

          <form
            onSubmit={handleHearingSend}
            className="glass-card rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h2 className="font-semibold text-base text-[var(--text-primary)]">{t.conversation.speakOrType}</h2>
                {isListening && <VoiceWaveform active label={t.conversation.listening} />}
              </div>
              <button
                type="button"
                onClick={toggleSpeechToText}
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

            {micError && (
              <div role="alert" className="text-xs px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-500">
                {micError}
              </div>
            )}

            <textarea
              rows={3}
              value={hearingInput}
              onChange={(e) => setHearingInput(e.target.value)}
              placeholder={
                signLanguage === 'isl'
                  ? "Type or dictate an ISL message (e.g., 'How are you doing?', 'Good morning, tea please')"
                  : "Type or dictate a message (e.g., 'How are you doing?', 'Hello, please wait, water is here')"
              }
              aria-label="Hearing person reply message"
              className="w-full rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70"
            />

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)] mr-1">
                {t.conversation.quickPhrases}
              </span>
              {[
                'How are you doing?',
                'I am fine, thank you',
                'Good morning, please come',
                'What are you doing?',
                'Tea or water please',
              ].map((phrase) => (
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

            <button
              type="submit"
              disabled={!hearingInput.trim()}
              className="btn-gold-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl disabled:opacity-40 text-xs font-semibold"
            >
              <Send className="w-4 h-4" />
              <span>
                {signLanguage === 'isl' ? t.conversation.sendBtnIsl : t.conversation.sendBtnAsl}
              </span>
            </button>
          </form>

          {signLanguage === 'isl' && activeIslFolders.length > 0 && (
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
                        const matched = ASL_DICTIONARY.filter((s) =>
                          msg.matchedSignIds?.includes(s.id)
                        );
                        setLastHearingReply(msg.originalText);
                        setActiveReplaySigns(matched);
                        setActiveUnsupported(msg.unsupportedTokens || []);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-xs text-[var(--text-primary)]"
                    >
                      <span>{signLanguage === 'isl' ? t.conversation.replaySignsIsl : t.conversation.replaySignsAsl}</span>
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
