import type { SupportedLanguage } from '../types/sign';
import { getApiBaseUrl } from './apiConfig';

const LANG_LOCALE_MAP: Record<SupportedLanguage, string[]> = {
  en: ['en-IN', 'en-US', 'en-GB', 'en'],
  te: ['te-IN', 'te'],
  hi: ['hi-IN', 'hi'],
};

const LANG_NAME_HINTS: Record<SupportedLanguage, string[]> = {
  en: ['english'],
  te: ['telugu', 'తెలుగు'],
  hi: ['hindi', 'हिन्दी'],
};

export interface SpeechResult {
  ok: boolean;
  reason?: string;
  usedFallbackEnglish?: boolean;
  usedCloudAudio?: boolean;
}

let activeAudioEl: HTMLAudioElement | null = null;
let activePlaybackToken = 0;

function matchesLanguage(voice: SpeechSynthesisVoice, language: SupportedLanguage): boolean {
  const normLang = (voice.lang || '').replace(/_/g, '-').toLowerCase();
  const prefixes = LANG_LOCALE_MAP[language];
  if (prefixes.some((prefix) => normLang.startsWith(prefix.toLowerCase()))) {
    return true;
  }
  const name = (voice.name || '').toLowerCase();
  return LANG_NAME_HINTS[language].some((hint) => name.includes(hint));
}

function splitTtsChunks(text: string, maxLen = 170): string[] {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  if (!cleaned) return [];
  if (cleaned.length <= maxLen) return [cleaned];

  const chunks: string[] = [];
  let current = '';
  for (const word of cleaned.split(' ')) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxLen) {
      current = candidate;
    } else {
      if (current) chunks.push(current);
      current = word.slice(0, maxLen);
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function stopActiveAudio(): void {
  activePlaybackToken++;
  if (activeAudioEl) {
    try {
      activeAudioEl.onended = null;
      activeAudioEl.onerror = null;
      activeAudioEl.pause();
      activeAudioEl.src = '';
    } catch {
      // Ignore cleanup errors
    }
    activeAudioEl = null;
  }
}

function playCloudTtsChunks(
  text: string,
  language: SupportedLanguage,
  options: { rate: number; volume: number; fallbackEnglishText?: string }
): boolean {
  if (typeof Audio === 'undefined') return false;
  const chunks = splitTtsChunks(text);
  if (chunks.length === 0) return false;

  stopActiveAudio();
  const token = activePlaybackToken;
  const apiBase = getApiBaseUrl();
  let chunkIdx = 0;

  const playNextChunk = () => {
    if (token !== activePlaybackToken || chunkIdx >= chunks.length) {
      activeAudioEl = null;
      return;
    }
    const chunk = chunks[chunkIdx];
    const backendSrc = `${apiBase}/api/tts?lang=${encodeURIComponent(language)}&text=${encodeURIComponent(chunk)}`;
    const directSrc = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(language)}&q=${encodeURIComponent(chunk)}`;

    let triedDirect = false;
    const audio = new Audio();
    audio.volume = Math.max(0, Math.min(1, options.volume));
    audio.playbackRate = Math.max(0.5, Math.min(2, options.rate));
    audio.setAttribute('referrerpolicy', 'no-referrer');
    activeAudioEl = audio;

    audio.onended = () => {
      if (token !== activePlaybackToken) return;
      chunkIdx++;
      playNextChunk();
    };

    audio.onerror = () => {
      if (token !== activePlaybackToken) return;
      if (!triedDirect) {
        triedDirect = true;
        audio.setAttribute('referrerpolicy', 'no-referrer');
        audio.src = directSrc;
        void Promise.resolve(audio.play()).catch(() => {
          if (token === activePlaybackToken && options.fallbackEnglishText) {
            speechService.speak(options.fallbackEnglishText, 'en', {
              rate: options.rate,
              volume: options.volume,
            });
          }
        });
        return;
      }
      if (options.fallbackEnglishText) {
        speechService.speak(options.fallbackEnglishText, 'en', {
          rate: options.rate,
          volume: options.volume,
        });
      }
    };

    audio.src = backendSrc;
    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Fallback triggers via onerror if load fails; ignore autoplay rejection silently
        });
      }
    } catch {
      return;
    }
  };

  playNextChunk();
  return true;
}

export const speechService = {
  isTtsSupported(): boolean {
    return (
      (typeof window !== 'undefined' && 'speechSynthesis' in window) ||
      typeof Audio !== 'undefined'
    );
  },

  isSttSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
  },

  getVoicesForLanguage(language: SupportedLanguage): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    const voices = window.speechSynthesis.getVoices();
    return voices.filter((v) => matchesLanguage(v, language));
  },

  speak(
    text: string,
    language: SupportedLanguage,
    options?: {
      rate?: number;
      volume?: number;
      voiceURI?: string | null;
      fallbackEnglishText?: string;
    }
  ): SpeechResult {
    if (!text.trim()) {
      return { ok: false, reason: 'No text provided to speak.' };
    }

    const rate = options?.rate ?? 1;
    const volume = options?.volume ?? 1;
    const hasSpeechSynth =
      typeof window !== 'undefined' && 'speechSynthesis' in window;

    const synth = hasSpeechSynth ? window.speechSynthesis : null;
    const voices = synth ? synth.getVoices() : [];
    const matchingVoices = this.getVoicesForLanguage(language);

    let targetText = text;
    let targetLang = LANG_LOCALE_MAP[language][0];
    let chosenVoice: SpeechSynthesisVoice | undefined;

    if (options?.voiceURI) {
      const candidate = voices.find((v) => v.voiceURI === options.voiceURI);
      if (candidate && matchesLanguage(candidate, language)) {
        chosenVoice = candidate;
      }
    }

    if (!chosenVoice && matchingVoices.length > 0) {
      chosenVoice = matchingVoices[0];
    }

    // If native browser TTS has no Telugu/Hindi voice installed, use audio TTS playback
    // so Telugu/Hindi text is actually spoken in Telugu/Hindi instead of falling back to English.
    if (!chosenVoice && language !== 'en') {
      if (synth && (synth.speaking || synth.pending)) {
        synth.cancel();
      }
      const playedAudio = playCloudTtsChunks(text, language, {
        rate,
        volume,
        fallbackEnglishText: options?.fallbackEnglishText,
      });
      if (playedAudio) {
        return {
          ok: true,
          usedCloudAudio: true,
          reason: `Speaking ${language === 'te' ? 'Telugu' : 'Hindi'} audio ("${text}").`,
        };
      }

      if (!synth) {
        return {
          ok: false,
          reason: 'Audio playback is unavailable in this environment.',
        };
      }

      const enVoices = this.getVoicesForLanguage('en');
      if (options?.fallbackEnglishText && enVoices.length > 0) {
        targetText = options.fallbackEnglishText;
        targetLang = 'en-IN';
        chosenVoice = enVoices[0];
        if (synth.speaking || synth.pending) synth.cancel();
        if (synth.paused) synth.resume();
        const utterance = new SpeechSynthesisUtterance(targetText);
        utterance.lang = targetLang;
        utterance.rate = rate;
        utterance.volume = volume;
        utterance.voice = chosenVoice;
        setTimeout(() => {
          try {
            synth.speak(utterance);
          } catch {
            // Ignore autoplay errors
          }
        }, 30);
        return {
          ok: true,
          usedFallbackEnglish: true,
          reason: `No ${language === 'te' ? 'Telugu' : 'Hindi'} voice available; spoke English fallback "${targetText}".`,
        };
      }
    }

    if (!synth) {
      const playedAudio = playCloudTtsChunks(text, language, {
        rate,
        volume,
        fallbackEnglishText: options?.fallbackEnglishText,
      });
      if (playedAudio) {
        return { ok: true, usedCloudAudio: true };
      }
      return {
        ok: false,
        reason: 'Text-to-Speech is not supported in this browser. Text caption is displayed instead.',
      };
    }

    stopActiveAudio();

    if (synth.speaking || synth.pending) {
      synth.cancel();
    }
    if (synth.paused) {
      synth.resume();
    }

    const utterance = new SpeechSynthesisUtterance(targetText);
    utterance.lang = chosenVoice?.lang || targetLang;
    utterance.rate = rate;
    utterance.volume = volume;
    if (chosenVoice) {
      utterance.voice = chosenVoice;
    }

    setTimeout(() => {
      try {
        synth.speak(utterance);
      } catch {
        // Ignore browser autoplay block errors silently
      }
    }, 30);

    return { ok: true };
  },

  stopSpeaking(): void {
    stopActiveAudio();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  },
};
