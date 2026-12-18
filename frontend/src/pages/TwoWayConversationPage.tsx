import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Check,
  Copy,
  ExternalLink,
  FolderOpen,
  LogOut,
  Mic,
  MicOff,
  PlusCircle,
  Radio,
  Send,
  Smartphone,
  Trash2,
  UserPlus,
  Users,
  Volume2,
  WifiOff,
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
import { getIslDriveFoldersForText } from '../data/islDriveLibrary';
import type { FrameLandmarks, SignDictionaryEntry } from '../types/sign';

interface RoomMember {
  name: string;
  role: string;
}

const ROOM_CODE_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function generateLocalRoomCode(): string {
  let code = 'SB-';
  for (let i = 0; i < 6; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

function normalizeRoomCodeInput(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'SIGNBRIDGE-ROOM-1';
}

function normalizeServerUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

function isLocalHostOrigin(): boolean {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.startsWith('192.168.') ||
    host.startsWith('10.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  );
}

const SYNC_URL_STORAGE_KEY = 'signbridge_sync_server_url';

export const TwoWayConversationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialRoomParam = searchParams.get('room');
  const initialRoleParam = searchParams.get('role');
  const initialApiParam = searchParams.get('api');
  const resolvedInitialRole: 'both' | 'deaf' | 'hearing' =
    initialRoleParam === 'deaf' || initialRoleParam === 'hearing' ? initialRoleParam : 'both';
  const storedSyncUrl =
    typeof window !== 'undefined' ? window.localStorage.getItem(SYNC_URL_STORAGE_KEY) || '' : '';
  const defaultSyncUrl = normalizeServerUrl(
    initialApiParam || storedSyncUrl || import.meta.env.VITE_API_BASE_URL || ''
  );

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
  const [roomId, setRoomId] = useState(
    initialRoomParam ? normalizeRoomCodeInput(initialRoomParam) : 'SB-ROOM1'
  );
  const [syncServerUrl, setSyncServerUrl] = useState(defaultSyncUrl);
  const [displayName, setDisplayName] = useState('');
  const [deviceRole, setDeviceRole] = useState<'both' | 'deaf' | 'hearing'>(resolvedInitialRole);
  const [wsConnected, setWsConnected] = useState(false);
  const [syncMode, setSyncMode] = useState<'none' | 'cloud' | 'local-tabs'>('none');
  const [wsParticipants, setWsParticipants] = useState<number>(0);
  const [wsMembers, setWsMembers] = useState<RoomMember[]>([]);
  const [wsStatusNote, setWsStatusNote] = useState<string | null>(null);
  const [wsError, setWsError] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  const autoJoinedRef = useRef(false);
  const clientIdRef = useRef(`client-${Math.random().toString(36).slice(2, 10)}`);

  useEffect(() => {
    recognitionPipeline.init(signLanguage);
    indexedDbService
      .getAllCalibrationSamples()
      .then((samples) => recognitionPipeline.updateCalibratedSamples(samples))
      .catch(() => {});
  }, [signLanguage]);

  useEffect(() => {
    if (initialApiParam && typeof window !== 'undefined') {
      window.localStorage.setItem(SYNC_URL_STORAGE_KEY, normalizeServerUrl(initialApiParam));
    }
  }, [initialApiParam]);

  useEffect(() => {
    return () => {
      wsRef.current?.close();
      broadcastRef.current?.close();
    };
  }, []);

  const handleIncomingSyncPayload = useCallback(
    async (data: Record<string, unknown>) => {
      if (data.type === 'room_status' && typeof data.participants === 'number') {
        setWsParticipants(data.participants);
        if (Array.isArray(data.members)) {
          setWsMembers(data.members as RoomMember[]);
        }
        return;
      }
      if (data.clientId === clientIdRef.current) return;

      if (data.type === 'tab_hello') {
        setWsParticipants((p) => Math.max(2, p));
        return;
      }

      if (data.sender === 'deaf_signer' && typeof data.originalText === 'string') {
        const translated = (data.translatedText as Record<'en' | 'te' | 'hi', string>) || {
          en: data.originalText,
          te: data.originalText,
          hi: data.originalText,
        };
        const spokenText = translated[speech.language] || data.originalText;
        speechService.speak(spokenText, speech.language, {
          rate: speech.speechRate,
          volume: speech.volume,
          voiceURI: speech.selectedVoiceURI,
          fallbackEnglishText: data.originalText,
        });
        await addMessage({
          sender: 'deaf_signer',
          senderName: typeof data.senderName === 'string' ? data.senderName : undefined,
          rawSigns: Array.isArray(data.rawSigns) ? (data.rawSigns as string[]) : [],
          originalText: data.originalText,
          translatedText: translated,
          selectedLanguage: (data.selectedLanguage as 'en' | 'te' | 'hi') || speech.language,
          confirmed: true,
        });
      } else if (data.sender === 'hearing_speaker' && typeof data.originalText === 'string') {
        const reverse = translateTextToAsl(data.originalText);
        setLastHearingReply(data.originalText);
        setActiveReplaySigns(reverse.matchedSigns);
        setActiveUnsupported(reverse.unsupportedTokens);
        const translated = (data.translatedText as Record<'en' | 'te' | 'hi', string>) || {
          en: data.originalText,
          te: data.originalText,
          hi: data.originalText,
        };
        await addMessage({
          sender: 'hearing_speaker',
          senderName: typeof data.senderName === 'string' ? data.senderName : undefined,
          originalText: data.originalText,
          translatedText: translated,
          selectedLanguage: (data.selectedLanguage as 'en' | 'te' | 'hi') || speech.language,
          matchedSignIds: reverse.matchedSigns.map((s) => s.id),
          unsupportedTokens: reverse.unsupportedTokens,
          confirmed: true,
        });
      }
    },
    [addMessage, speech.language, speech.selectedVoiceURI, speech.speechRate, speech.volume]
  );

  const activateLocalTabFallback = useCallback(
    (cleanRoom: string, reason?: string) => {
      if (broadcastRef.current) {
        broadcastRef.current.close();
        broadcastRef.current = null;
      }
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel(`signbridge-room-${cleanRoom}`);
        bc.onmessage = (ev) => {
          if (ev.data && typeof ev.data === 'object') {
            void handleIncomingSyncPayload(ev.data as Record<string, unknown>);
          }
        };
        bc.postMessage({ type: 'tab_hello', clientId: clientIdRef.current });
        broadcastRef.current = bc;
        setSyncMode('local-tabs');
        setWsConnected(true);
        setWsParticipants((p) => Math.max(1, p));
        setWsError(null);
        setWsStatusNote(
          reason ||
            'Same-browser multi-tab sync active. For two separate devices over the internet, paste your Render backend URL below (or set VITE_API_BASE_URL in Vercel).'
        );
      } else {
        setWsConnected(false);
        setSyncMode('none');
        setWsError(
          reason ||
            'No WebSocket backend URL configured. Deploy the FastAPI backend (e.g. Render) and enter its URL below.'
        );
      }
    },
    [handleIncomingSyncPayload]
  );

  const connectToRoom = useCallback(
    async (targetRoom: string, explicitName?: string, explicitRole?: 'both' | 'deaf' | 'hearing') => {
      const cleanRoom = normalizeRoomCodeInput(targetRoom);
      setRoomId(cleanRoom);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (broadcastRef.current) {
        broadcastRef.current.close();
        broadcastRef.current = null;
      }
      setWsError(null);
      setWsStatusNote(null);

      const effectiveApi = normalizeServerUrl(syncServerUrl);
      if (typeof window !== 'undefined' && effectiveApi) {
        window.localStorage.setItem(SYNC_URL_STORAGE_KEY, effectiveApi);
      }

      if (!effectiveApi && !isLocalHostOrigin()) {
        activateLocalTabFallback(
          cleanRoom,
          'Deployed static site has no backend URL set yet — same-browser multi-tab sync is active. Enter your Render backend URL below (or configure VITE_API_BASE_URL in Vercel) for cross-device chat.'
        );
        return;
      }

      const activeName = (explicitName ?? displayName).trim() || 'Guest';
      const activeRole = explicitRole ?? deviceRole;
      const query = `?name=${encodeURIComponent(activeName)}&role=${encodeURIComponent(activeRole)}`;

      if (effectiveApi && effectiveApi.startsWith('http')) {
        setWsStatusNote('Connecting to backend sync server (waking Render if idle)...');
        try {
          await fetch(`${effectiveApi}/api/health`);
        } catch {
          // Proceed to WebSocket attempt or fallback cleanly on socket error
        }
      }

      const wsUrl = effectiveApi
        ? `${effectiveApi.replace(/^http/, 'ws')}/ws/conversation/${cleanRoom}${query}`
        : `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws/conversation/${cleanRoom}${query}`;

      const socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        setWsConnected(true);
        setSyncMode('cloud');
        setWsStatusNote(null);
        setWsError(null);
      };
      socket.onclose = (ev) => {
        wsRef.current = null;
        if (!ev.wasClean && !effectiveApi && !isLocalHostOrigin()) {
          return;
        }
        setWsConnected(false);
        setSyncMode('none');
        setWsParticipants(0);
        setWsMembers([]);
      };
      socket.onerror = () => {
        if (!effectiveApi) {
          activateLocalTabFallback(
            cleanRoom,
            'Backend sync server offline locally — switched to same-browser tab sync. Start FastAPI (`uvicorn app.main:app --port 8000`) or enter your Render URL for cross-device sync.'
          );
        } else {
          setWsConnected(false);
          setSyncMode('none');
          setWsError(
            `Could not reach sync server at ${effectiveApi}. Check that your Render backend is awake and supports WebSockets.`
          );
        }
      };
      socket.onmessage = async (event) => {
        try {
          const data = JSON.parse(event.data) as Record<string, unknown>;
          await handleIncomingSyncPayload(data);
        } catch {
          // Ignore malformed non-JSON frames
        }
      };

      wsRef.current = socket;
    },
    [activateLocalTabFallback, deviceRole, displayName, handleIncomingSyncPayload, syncServerUrl]
  );

  useEffect(() => {
    if (initialRoomParam && !autoJoinedRef.current) {
      autoJoinedRef.current = true;
      void connectToRoom(initialRoomParam);
    }
  }, [connectToRoom, initialRoomParam]);

  useEffect(() => {
    if (wsConnected && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'update_profile',
          name: displayName.trim() || 'Guest',
          role: deviceRole,
        })
      );
    }
  }, [deviceRole, displayName, wsConnected]);

  const handleCreateRoom = async () => {
    setIsCreatingRoom(true);
    let generated = '';
    const effectiveApi = normalizeServerUrl(syncServerUrl);
    if (effectiveApi || isLocalHostOrigin()) {
      try {
        const res = await fetch(`${effectiveApi}/api/rooms`, { method: 'POST' });
        if (res.ok) {
          const json = (await res.json()) as { room_code?: string };
          if (json.room_code) generated = json.room_code;
        }
      } catch {
        // Fallback cleanly to local generated code
      }
    }
    const finalCode = normalizeRoomCodeInput(generated || generateLocalRoomCode());
    setIsCreatingRoom(false);
    await connectToRoom(finalCode);
  };

  const toggleWebSocketRoom = useCallback(() => {
    if (wsConnected) {
      wsRef.current?.close();
      wsRef.current = null;
      broadcastRef.current?.close();
      broadcastRef.current = null;
      setWsConnected(false);
      setSyncMode('none');
      setWsParticipants(0);
      setWsMembers([]);
      setWsStatusNote(null);
      return;
    }
    void connectToRoom(roomId);
  }, [connectToRoom, roomId, wsConnected]);

  const handleCopyRoomCode = async () => {
    const cleanRoom = normalizeRoomCodeInput(roomId);
    try {
      await navigator.clipboard?.writeText(cleanRoom);
      setCodeCopied(true);
      window.setTimeout(() => setCodeCopied(false), 2000);
    } catch {
      setWsError(`Share this room code: ${cleanRoom}`);
    }
  };

  const handleCopyInviteLink = async () => {
    const cleanRoom = normalizeRoomCodeInput(roomId);
    const effectiveApi = normalizeServerUrl(syncServerUrl);
    const apiQuery = effectiveApi ? `&api=${encodeURIComponent(effectiveApi)}` : '';
    const inviteUrl = `${window.location.origin}/conversation?room=${encodeURIComponent(cleanRoom)}${apiQuery}`;
    try {
      await navigator.clipboard?.writeText(inviteUrl);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      setWsError(`Share this link to join room ${cleanRoom}: ${inviteUrl}`);
    }
  };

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
    const senderName = displayName.trim() || undefined;
    const translatedText = {
      en: confirmedText,
      te: sentenceResult.translations.te || confirmedText,
      hi: sentenceResult.translations.hi || confirmedText,
    };
    await addMessage({
      sender: 'deaf_signer',
      senderName,
      rawSigns: tokens,
      originalText: confirmedText,
      translatedText,
      selectedLanguage: speech.language,
      confirmed: true,
    });
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          clientId: clientIdRef.current,
          sender: 'deaf_signer',
          senderName: senderName || 'Deaf Signer',
          rawSigns: tokens,
          originalText: confirmedText,
          translatedText,
          selectedLanguage: speech.language,
        })
      );
    }
    broadcastRef.current?.postMessage({
      clientId: clientIdRef.current,
      sender: 'deaf_signer',
      senderName: senderName || 'Deaf Signer',
      rawSigns: tokens,
      originalText: confirmedText,
      translatedText,
      selectedLanguage: speech.language,
    });
    clearSentence();
  };

  const handleHearingSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = hearingInput.trim();
    if (!text) return;

    const senderName = displayName.trim() || undefined;
    const reverse = translateTextToAsl(text);
    setLastHearingReply(text);
    setActiveReplaySigns(reverse.matchedSigns);
    setActiveUnsupported(reverse.unsupportedTokens);

    const translatedText = { en: text, te: text, hi: text };
    await addMessage({
      sender: 'hearing_speaker',
      senderName,
      originalText: text,
      translatedText,
      selectedLanguage: speech.language,
      matchedSignIds: reverse.matchedSigns.map((s) => s.id),
      unsupportedTokens: reverse.unsupportedTokens,
      confirmed: true,
    });
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          clientId: clientIdRef.current,
          sender: 'hearing_speaker',
          senderName: senderName || 'Hearing Speaker',
          originalText: text,
          translatedText,
          selectedLanguage: speech.language,
        })
      );
    }
    broadcastRef.current?.postMessage({
      clientId: clientIdRef.current,
      sender: 'hearing_speaker',
      senderName: senderName || 'Hearing Speaker',
      originalText: text,
      translatedText,
      selectedLanguage: speech.language,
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
            Real-Time Two-Way Conversation
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {signLanguage === 'isl'
              ? 'Indian Sign Language (ISL) — Calibrated gestures & Sign-to-Speech on the left; Speech/Text-to-ISL Drive videos & visual gloss replay on the right.'
              : 'American Sign Language (ASL) — Split-screen communication: ASL-to-Speech on the left, Speech/Text-to-ASL on the right.'}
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

          <div
            role="group"
            aria-label="Device role view"
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-0.5 text-xs"
          >
            <Smartphone className="w-3.5 h-3.5 text-[var(--accent-primary)] ml-2 mr-0.5" />
            {(
              [
                ['both', 'Split View'],
                ['deaf', 'Deaf Device'],
                ['hearing', 'Hearing Device'],
              ] as const
            ).map(([roleKey, label]) => (
              <button
                key={roleKey}
                type="button"
                onClick={() => setDeviceRole(roleKey)}
                aria-pressed={deviceRole === roleKey}
                className={`px-2.5 py-1.5 rounded-lg font-medium transition-all ${
                  deviceRole === roleKey
                    ? 'btn-gold-primary'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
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

      {/* Multi-User Live Room Lobby: Create Room Code or Join Existing Code */}
      <section aria-label="Live Conversation Room Lobby" className="glass-card rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCreateRoom}
              disabled={isCreatingRoom}
              className="btn-gold-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold disabled:opacity-50"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{isCreatingRoom ? 'Creating...' : 'Create Room & Generate Code'}</span>
            </button>

            <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2.5 py-1.5 text-xs">
              <UserPlus className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
              <input
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !wsConnected) {
                    e.preventDefault();
                    connectToRoom(roomId);
                  }
                }}
                disabled={wsConnected}
                placeholder="Enter code (e.g. SB-7K4M92)"
                aria-label="Live WebSocket room ID"
                className="w-40 sm:w-44 bg-transparent font-mono uppercase text-[var(--text-primary)] placeholder:normal-case placeholder:font-sans placeholder:text-[var(--text-secondary)]/60 outline-none disabled:opacity-60"
              />
              <button
                type="button"
                onClick={toggleWebSocketRoom}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 font-semibold transition-all ${
                  wsConnected
                    ? 'bg-rose-500/15 text-rose-400 border border-rose-500/35 hover:bg-rose-500/25'
                    : 'bg-[var(--accent-primary)]/20 text-[var(--accent-primary)] border border-[var(--accent-primary)]/45 hover:bg-[var(--accent-primary)]/30'
                }`}
              >
                {wsConnected ? <LogOut className="w-3.5 h-3.5" /> : <Radio className="w-3.5 h-3.5" />}
                <span>{wsConnected ? 'Leave Room' : 'Join Room'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name (optional)"
              aria-label="Your participant name"
              className="w-36 sm:w-40 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 outline-none focus:border-[var(--accent-primary)]"
            />
            <input
              type="url"
              value={syncServerUrl}
              onChange={(e) => {
                const v = e.target.value;
                setSyncServerUrl(v);
                if (typeof window !== 'undefined') {
                  window.localStorage.setItem(SYNC_URL_STORAGE_KEY, normalizeServerUrl(v));
                }
              }}
              disabled={wsConnected}
              placeholder="Backend URL (e.g. https://...onrender.com)"
              aria-label="Sync server backend URL"
              className="w-56 sm:w-64 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 outline-none focus:border-[var(--accent-primary)] disabled:opacity-60"
            />
            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
              {wsConnected ? (
                <>
                  <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                  <strong className="text-emerald-500">
                    {syncMode === 'local-tabs' ? 'Tab Sync On' : `${wsParticipants || 1} online`}
                  </strong>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5" />
                  <span>Offline / Single-Device</span>
                </>
              )}
            </span>
          </div>
        </div>

        {(wsConnected || wsError || wsStatusNote) && (
          <div
            role="status"
            className={`rounded-xl border px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
              wsError
                ? 'bg-rose-500/10 border-rose-500/35 text-rose-400'
                : syncMode === 'local-tabs'
                  ? 'bg-amber-500/10 border-amber-500/35 text-amber-300'
                  : 'bg-emerald-500/10 border-emerald-500/35 text-emerald-500'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <Users className="w-4 h-4 shrink-0" />
              {wsError ? (
                <span>{wsError}</span>
              ) : (
                <>
                  <span>
                    Room Code: <strong className="font-mono tracking-wider text-sm">{normalizeRoomCodeInput(roomId)}</strong>
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    •{' '}
                    {wsStatusNote ||
                      (wsParticipants >= 2
                        ? `${wsParticipants} users connected in live chat`
                        : 'Share this code or link so 2+ users can join')}
                  </span>
                </>
              )}
            </div>

            {wsConnected && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyRoomCode}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] font-semibold"
                >
                  {codeCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-[var(--accent-primary)]" />}
                  <span>{codeCopied ? 'Code Copied!' : 'Copy Code'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyInviteLink}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] font-semibold"
                >
                  {linkCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <ExternalLink className="w-3.5 h-3.5 text-[var(--accent-primary)]" />}
                  <span>{linkCopied ? 'Link Copied!' : 'Copy Join Link'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {wsConnected && wsMembers.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
            <span className="font-semibold">Joined Participants:</span>
            {wsMembers.map((member, idx) => (
              <span
                key={`${member.name}-${idx}`}
                className="px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)]"
              >
                {member.name} ({member.role === 'deaf' ? 'Deaf' : member.role === 'hearing' ? 'Hearing' : 'Split'})
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Split Screen / Single-Device Role Focus */}
      <div className={`grid gap-6 items-start ${deviceRole === 'both' ? 'lg:grid-cols-2' : 'lg:grid-cols-1'}`}>
        {/* Deaf Signer's Side */}
        {deviceRole !== 'hearing' && (
          <section aria-label="Deaf Signer Workspace" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="px-3 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--accent-primary)]/40 text-[var(--accent-primary)] text-xs font-semibold inline-block">
              Deaf Signer&apos;s Side ({signLanguage === 'isl' ? 'ISL / Sign → Speech' : 'ASL → Speech'})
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
        )}

        {/* Hearing Person's Side / Incoming Sign Reply */}
        <section aria-label="Hearing Person Workspace" className="space-y-4">
          {deviceRole !== 'deaf' && (
            <>
              <div className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-500 text-xs font-semibold inline-block">
                Hearing Person&apos;s Side ({signLanguage === 'isl' ? 'Speech / Text → ISL' : 'Speech / Text → ASL'})
              </div>

              <form
                onSubmit={handleHearingSend}
                className="glass-card rounded-2xl p-5 space-y-4"
              >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h2 className="font-semibold text-base text-[var(--text-primary)]">Speak or Type Reply</h2>
                {isListening && <VoiceWaveform active label="Listening" />}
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
                <span>{isListening ? 'Listening...' : 'Use Microphone'}</span>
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
                Quick phrases:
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
                {signLanguage === 'isl' ? 'Send & Show ISL References' : 'Send & Show ASL Signs'}
              </span>
            </button>
          </form>
            </>
          )}

          {deviceRole === 'deaf' && (
            <div className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-500 text-xs font-semibold inline-block">
              Incoming Hearing Replies (Live Sign Replay)
            </div>
          )}

          {signLanguage === 'isl' && activeIslFolders.length > 0 && (
            <div className="glass-card rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
                <FolderOpen className="w-4 h-4" />
                <span>ISL Drive Video References for &ldquo;{lastHearingReply}&rdquo;</span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Open verified regional Indian Sign Language video folders for each keyword below (visual 3D gloss sequence follows below):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeIslFolders.map(({ token, folder }) => (
                  <a
                    key={`${token}-${folder.srNo}`}
                    href={folder.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)]"
                  >
                    <span>Folder {folder.folderName} ({token})</span>
                    <ExternalLink className="w-3 h-3 text-[var(--accent-primary)]" />
                  </a>
                ))}
              </div>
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
            <h2 className="font-semibold text-base text-[var(--text-primary)]">Conversation Timeline</h2>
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
            <span>Clear Conversation</span>
          </button>
        </div>

        {messages.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)] py-4 text-center">
            No messages yet. Confirm a signed sentence or send a spoken/typed reply to start.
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
                    {msg.senderName ? `${msg.senderName} • ` : ''}
                    {msg.sender === 'deaf_signer' ? 'Deaf Signer' : 'Hearing Speaker'}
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
                    <span>Replay Audio</span>
                  </button>
                  {msg.matchedSignIds && msg.matchedSignIds.length > 0 && (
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
                      <span>{signLanguage === 'isl' ? 'Replay Signs & ISL Folders' : 'Replay ASL Signs'}</span>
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
