import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ExternalLink,
  FolderOpen,
  HelpCircle,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Video,
  Volume2,
} from 'lucide-react';
import { CATEGORY_LABELS, ASL_DICTIONARY } from '../data/aslDictionary';
import {
  extractDriveFolderId,
  getIslDriveFolderForLetter,
  getIslDriveFoldersForText,
  ISL_CURRICULUM_TOPICS,
  ISL_DRIVE_FOLDERS,
  ISL_QUIZ_QUESTIONS,
  ISL_SENTENCE_MODULES,
} from '../data/islDriveLibrary';
import { WebcamSignCanvas } from '../components/camera/WebcamSignCanvas';
import { SignDemonstrationPlayer } from '../components/sign/SignDemonstrationPlayer';
import { VoiceWaveform } from '../components/common/VoiceWaveform';
import { computeDtwDistance, extractFrameFeatureVector } from '../services/ai/landmarkProcessor';
import { buildSentenceFromTokens } from '../services/sentenceBuilder';
import { indexedDbService } from '../services/indexedDbService';
import { speechService } from '../services/speechService';
import type { FrameLandmarks, SignCategory, SignDictionaryEntry } from '../types/sign';
import { useSettingsStore } from '../stores/useSettingsStore';
import { useT } from '../i18n/translations';

interface QuizQuestion {
  id: string;
  prompt: string;
  signId?: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

const ASL_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    prompt: 'How are letters A–Z fingerspelled in official American Sign Language (ASL)?',
    options: [
      'One-handed manual alphabet for all 26 letters (with dynamic J & Z motion)',
      'Two-handed fingerspelling for all 26 letters',
      'Mouth shapes only without hands',
    ],
    answerIndex: 0,
    explanation: 'Official ASL uses a one-handed manual alphabet for all 26 letters A–Z, with motion for J and Z.',
  },
  {
    id: 'q2',
    prompt: 'Which ASL token order correctly asks "Where is the bathroom?" with furrowed brows?',
    options: ['WHERE + IS + BATHROOM', 'BATHROOM + WHERE', 'IS + BATHROOM + WHERE'],
    answerIndex: 1,
    explanation: 'In ASL WH-question grammar, WH-signs (WHAT, WHERE) typically appear at the end of the sentence with lowered/furrowed eyebrows.',
  },
  {
    id: 'q3',
    prompt: 'Watch the 3D sign avatar and identify this ASL sign:',
    signId: 'asl-water',
    options: ['WATER', 'SORRY', 'HELLO'],
    answerIndex: 0,
    explanation: 'WATER in ASL taps an ASL "W" handshape (index, middle, ring fingers up) gently against the chin.',
  },
  {
    id: 'q4',
    prompt: 'Which ASL token sequence demonstrates Topic-Comment order for "I want some water"?',
    options: ['WANT + I + WATER', 'WATER + I + WANT (or I + WATER + WANT)', 'IS + WATER + WANT'],
    answerIndex: 1,
    explanation: 'ASL frequently uses Topic-Comment grammar (WATER, I WANT) or subject-object-verb/SVO without English filler words like "is" or "some".',
  },
  {
    id: 'q5',
    prompt: 'Watch the 3D sign avatar and identify this ASL sign:',
    signId: 'asl-thank-you',
    options: ['PAIN', 'THANK_YOU', 'BUS'],
    answerIndex: 1,
    explanation: 'THANK_YOU starts with flat fingertips touching the chin and moving forward and slightly down.',
  },
];

const SENTENCE_MODULES = [
  { id: 'sent-water', title: 'Requesting Water (Topic-Comment)', tokens: ['WATER', 'I', 'WANT'] },
  { id: 'sent-bathroom', title: 'Asking Location (WH-Final)', tokens: ['BATHROOM', 'WHERE'] },
  { id: 'sent-know', title: 'Confirming Knowledge', tokens: ['I', 'KNOW'] },
  { id: 'sent-help', title: 'Emergency Assistance', tokens: ['I', 'HELP', 'NEED'] },
];

export const AiTutorPage: React.FC = () => {
  const { signLanguage, setSignLanguage, speech } = useSettingsStore();
  const { t, lang } = useT();

  const [academyTab, setAcademyTab] = useState<'lessons' | 'sentences' | 'quiz'>('lessons');
  const [category, setCategory] = useState<'all' | SignCategory>('alphabets');
  const [selectedId, setSelectedId] = useState<string>('asl-a');
  const [selectedSentenceIdx, setSelectedSentenceIdx] = useState(0);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [practiceScore, setPracticeScore] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string>('Start camera to practice hand positioning.');

  // ISL track state
  const [islCategory, setIslCategory] = useState<'all' | 'alphabets' | 'greetings' | 'daily' | 'emergency'>('all');
  const [islQuery, setIslQuery] = useState('');
  const [selectedIslId, setSelectedIslId] = useState<string>('isl-namaste');
  const [showDrivePreview, setShowDrivePreview] = useState(false);

  // Speaking accessibility state
  const [autoSpeakLessons, setAutoSpeakLessons] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const bufferRef = useRef<number[][]>([]);

  const speakAccessible = useCallback(
    (text: string, fallbackEnglish?: string) => {
      const res = speechService.speak(text, speech.language, {
        rate: speech.speechRate,
        volume: speech.volume,
        voiceURI: speech.selectedVoiceURI,
        fallbackEnglishText: fallbackEnglish || text,
      });
      setSpeechNotice(res.reason || `Speaking: "${text}"`);
    },
    [speech.language, speech.selectedVoiceURI, speech.speechRate, speech.volume]
  );

  const stopSpeaking = useCallback(() => {
    speechService.stopSpeaking();
    setSpeechNotice(null);
  }, []);

  useEffect(() => {
    return () => {
      speechService.stopSpeaking();
    };
  }, []);

  useEffect(() => {
    indexedDbService
      .getPreference<string[]>('tutor_completed', [])
      .then(setCompletedIds)
      .catch(() => {});
  }, []);

  const filtered = ASL_DICTIONARY.filter(
    (s) => category === 'all' || s.category === category
  );
  const currentSign = ASL_DICTIONARY.find((s) => s.id === selectedId) || filtered[0] || ASL_DICTIONARY[0];

  const islAlphabetItems = ISL_DRIVE_FOLDERS.filter((f) => !f.isMaster).map((folder) => ({
    id: `isl-letter-${folder.folderName.toLowerCase()}`,
    gloss: `ISL_${folder.folderName}`,
    title: `ISL Letter ${folder.folderName} (Two-Handed / Video Folder)`,
    category: 'alphabets' as const,
    meanings: {
      en: `Letter ${folder.folderName} video folder`,
      te: `అక్షరం ${folder.folderName} వీడియోలు`,
      hi: `अक्षर ${folder.folderName} वीडियो`,
    },
    driveLetter: folder.folderName,
    guidance: `Authentic ISL alphabet ${folder.folderName}: two-handed manual sign conventions differ from one-handed ASL. Watch verified ISL videos in Folder ${folder.folderName}.`,
    regionalNote: 'Inspect Delhi/Mumbai/Bengaluru reference demonstrations inside the Drive folder.',
  }));

  const allIslLessons = [...ISL_CURRICULUM_TOPICS, ...islAlphabetItems];
  const filteredIslLessons = allIslLessons.filter((item) => {
    const matchesCat = islCategory === 'all' || item.category === islCategory;
    const q = islQuery.trim().toLowerCase();
    if (!q) return matchesCat;
    return (
      matchesCat &&
      (item.title.toLowerCase().includes(q) ||
        item.gloss.toLowerCase().includes(q) ||
        item.driveLetter.toLowerCase() === q ||
        item.meanings.en.toLowerCase().includes(q) ||
        item.meanings.te.toLowerCase().includes(q) ||
        item.meanings.hi.toLowerCase().includes(q))
    );
  });
  const currentIslLesson =
    filteredIslLessons.find((item) => item.id === selectedIslId) ||
    filteredIslLessons[0] ||
    ISL_CURRICULUM_TOPICS[0];
  const currentIslDriveFolder = getIslDriveFolderForLetter(currentIslLesson.driveLetter);
  const matchingAslPoseRef =
    currentIslLesson.category === 'alphabets'
      ? ASL_DICTIONARY.find((s) => s.gloss === currentIslLesson.driveLetter)
      : ASL_DICTIONARY.find((s) => s.gloss === currentIslLesson.gloss);
  const currentIslAvatarSign: SignDictionaryEntry = {
    id: currentIslLesson.id,
    gloss:
      currentIslLesson.category === 'alphabets'
        ? `LETTER ${currentIslLesson.driveLetter}`
        : currentIslLesson.gloss,
    meanings: currentIslLesson.meanings,
    category:
      currentIslLesson.category === 'grammar' || currentIslLesson.category === 'daily'
        ? 'everyday'
        : currentIslLesson.category,
    twoHanded: currentIslLesson.category === 'alphabets' || Boolean(matchingAslPoseRef?.twoHanded),
    isDynamic: Boolean(matchingAslPoseRef?.isDynamic),
    motionInstructions: currentIslLesson.guidance,
    demonstrationSource: `Indian Sign Language (ISL) Drive Library — Folder ${currentIslLesson.driveLetter}`,
    license: 'ISL Educational Reference',
    reviewStatus: 'community-draft',
    modelCompatibility: 'calibrated-only',
    regionalVariations: ['Indian Sign Language (Regional Variations Apply)'],
    avatarPoseKey:
      currentIslLesson.category === 'alphabets'
        ? `alpha_${currentIslLesson.driveLetter.toLowerCase()}`
        : matchingAslPoseRef?.avatarPoseKey || 'idle',
    youtubeVideoId: 'youtubeVideoId' in currentIslLesson ? currentIslLesson.youtubeVideoId : undefined,
    youtubeTitle: 'youtubeTitle' in currentIslLesson ? currentIslLesson.youtubeTitle : undefined,
  };

  const activePracticeGloss =
    signLanguage === 'isl' ? currentIslLesson.gloss : currentSign.gloss;
  const activePracticeId = signLanguage === 'isl' ? currentIslLesson.id : currentSign.id;

  const handlePracticeFrame = useCallback(
    async (frame: FrameLandmarks | null) => {
      if (!frame || frame.handedness.length === 0) {
        setFeedback('Position your hand(s) clearly in frame to begin.');
        return;
      }

      if (signLanguage === 'asl' && currentSign.twoHanded && frame.handedness.length < 2) {
        setFeedback(`This is a two-handed ASL sign (${currentSign.gloss}). Show both hands.`);
        return;
      }

      const vec = extractFrameFeatureVector(frame);
      bufferRef.current.push(vec);
      if (bufferRef.current.length > 20) bufferRef.current.shift();

      if (bufferRef.current.length >= 10) {
        const samples = await indexedDbService.getAllCalibrationSamples();
        const matching = samples.filter((s) => s.gloss === activePracticeGloss);

        if (matching.length > 0) {
          const dist = computeDtwDistance(bufferRef.current, matching[0].sequenceFrames);
          const sim = Math.max(0, Math.min(100, Math.round(Math.exp(-dist * 2.2) * 100)));
          setPracticeScore(sim);
          setFeedback(
            sim >= 70
              ? `Motion similarity: ${sim}% (compared against your calibrated ${signLanguage.toUpperCase()} reference).`
              : `Motion similarity: ${sim}%. Adjust timing and hand shape, then retry.`
          );
          if (sim >= 70 && !completedIds.includes(activePracticeId)) {
            const next = [...completedIds, activePracticeId];
            setCompletedIds(next);
            await indexedDbService.setPreference('tutor_completed', next);
          }
        } else {
          setFeedback(
            `Hand tracking active (${frame.handedness.join(' + ')}). Calibrate "${activePracticeGloss}" in Calibration to enable DTW motion comparison.`
          );
        }
      }
    },
    [activePracticeGloss, activePracticeId, completedIds, currentSign.gloss, currentSign.twoHanded, signLanguage]
  );

  const activeIslSentence =
    ISL_SENTENCE_MODULES[selectedSentenceIdx % ISL_SENTENCE_MODULES.length];
  const activeSentenceModule =
    SENTENCE_MODULES[selectedSentenceIdx % SENTENCE_MODULES.length];
  const activeSentenceSigns = (
    signLanguage === 'isl' ? activeIslSentence.tokens : activeSentenceModule.tokens
  )
    .map((g) => ASL_DICTIONARY.find((s) => s.gloss === g))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const constructedExample = buildSentenceFromTokens(activeSentenceModule.tokens);

  const quizList = signLanguage === 'isl' ? ISL_QUIZ_QUESTIONS : ASL_QUIZ_QUESTIONS;
  const currentQuestion = quizList[quizIndex % quizList.length];
  const aslQuestion = signLanguage === 'asl' ? (currentQuestion as QuizQuestion) : undefined;
  const quizSign = aslQuestion?.signId
    ? ASL_DICTIONARY.find((s) => s.id === aslQuestion.signId)
    : undefined;
  const quizIslFolder =
    signLanguage === 'isl' && 'driveLetter' in currentQuestion && currentQuestion.driveLetter
      ? getIslDriveFolderForLetter(currentQuestion.driveLetter)
      : undefined;

  const handleAnswerQuiz = (idx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    if (idx === currentQuestion.answerIndex) {
      setQuizCorrectCount((c) => c + 1);
    }
  };

  const handleNextQuiz = () => {
    if (quizIndex + 1 >= quizList.length) {
      setQuizFinished(true);
    } else {
      setQuizIndex((i) => i + 1);
      setSelectedOption(null);
    }
  };

  const handleRestartQuiz = () => {
    setQuizIndex(0);
    setSelectedOption(null);
    setQuizCorrectCount(0);
    setQuizFinished(false);
  };

  const handleSwitchAcademyLanguage = (nextLang: 'isl' | 'asl') => {
    setSignLanguage(nextLang);
    setPracticeScore(null);
    bufferRef.current = [];
    handleRestartQuiz();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {signLanguage === 'isl' ? t.pages.tutorIslTitle : t.pages.tutorAslTitle}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {lang === 'en'
              ? signLanguage === 'isl'
                ? 'Indian Sign Language (ISL) — Study authentic ISL greetings, SOV/WH-final grammar, regional A–Z Google Drive reference videos, 360° 3D visual posture, and DTW camera practice.'
                : 'American Sign Language (ASL) — Learn one-handed ASL alphabets (A–Z), ASL numbers (0–9), everyday phrases, sentence grammar, and interactive quizzes.'
              : t.pages.tutorSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Academy sign language track"
            className="inline-flex rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-0.5 text-xs font-semibold"
          >
            <button
              type="button"
              onClick={() => handleSwitchAcademyLanguage('isl')}
              aria-pressed={signLanguage === 'isl'}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                signLanguage === 'isl'
                  ? 'btn-gold-primary'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {lang === 'en' ? 'ISL Learning Academy' : t.pages.tutorIslTitle}
            </button>
            <button
              type="button"
              onClick={() => handleSwitchAcademyLanguage('asl')}
              aria-pressed={signLanguage === 'asl'}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                signLanguage === 'asl'
                  ? 'btn-gold-primary'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {lang === 'en' ? 'ASL Learning Academy' : t.pages.tutorAslTitle}
            </button>
          </div>

          <div className="inline-flex rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setAcademyTab('lessons')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                academyTab === 'lessons'
                  ? 'btn-gold-primary'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Sign Lessons
            </button>
            <button
              type="button"
              onClick={() => setAcademyTab('sentences')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                academyTab === 'sentences'
                  ? 'btn-gold-primary'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Sentence Construction
            </button>
            <button
              type="button"
              onClick={() => setAcademyTab('quiz')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                academyTab === 'quiz'
                  ? 'btn-gold-primary'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Interactive Quiz
            </button>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent-primary)] text-xs font-semibold">
            <Award className="w-4 h-4" />
            <span>
              {completedIds.length} /{' '}
              {signLanguage === 'isl' ? allIslLessons.length : ASL_DICTIONARY.length} practiced
            </span>
          </div>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] text-xs font-medium text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={autoSpeakLessons}
              onChange={(e) => setAutoSpeakLessons(e.target.checked)}
            />
            <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>Auto-Speak</span>
          </label>
        </div>
      </div>

      {speechNotice && (
        <div
          role="status"
          aria-live="polite"
          className="glass-card px-4 py-2.5 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-primary)]"
        >
          <div className="flex items-center gap-2.5">
            <VoiceWaveform active label="Audio Guide" />
            <span>{speechNotice}</span>
          </div>
          <button
            type="button"
            onClick={stopSpeaking}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-xs font-semibold"
          >
            <Square className="w-3 h-3 text-[var(--accent-primary)]" />
            <span>Stop Audio</span>
          </button>
        </div>
      )}

      {academyTab === 'lessons' && signLanguage === 'isl' && (
        <>
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'all', label: `All ISL Modules (${allIslLessons.length})` },
              { key: 'greetings', label: 'Greetings & Politeness' },
              { key: 'daily', label: 'Everyday Signs' },
              { key: 'emergency', label: 'Emergency Care' },
              { key: 'alphabets', label: 'ISL A–Z Video Folders (26)' },
            ].map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() =>
                  setIslCategory(
                    cat.key as 'all' | 'alphabets' | 'greetings' | 'daily' | 'emergency'
                  )
                }
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  islCategory === cat.key
                    ? 'btn-gold-primary'
                    : 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 glass-card rounded-2xl p-4 space-y-3 max-h-[580px] overflow-y-auto">
              <div className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)] px-1">
                  ISL Lessons &amp; Video Folders ({filteredIslLessons.length})
                </h2>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={islQuery}
                    onChange={(e) => setIslQuery(e.target.value)}
                    placeholder="Search ISL signs or letters (A–Z)..."
                    aria-label="Search ISL lessons and video folders"
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 outline-none"
                  />
                </div>
              </div>
              {filteredIslLessons.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)] px-1 py-4 text-center">
                  No ISL lessons or video folders match &ldquo;{islQuery}&rdquo;.
                </p>
              ) : (
                filteredIslLessons.map((item) => {
                  const done = completedIds.includes(item.id);
                  const selected = currentIslLesson.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedIslId(item.id);
                        setPracticeScore(null);
                        bufferRef.current = [];
                        if (autoSpeakLessons) {
                          speakAccessible(
                            item.meanings[speech.language],
                            `${item.title}. ${item.meanings.en}`
                          );
                        }
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs transition-all ${
                        selected
                          ? 'btn-gold-primary'
                          : 'bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]'
                      }`}
                    >
                      <div>
                        <div className="font-semibold">{item.title}</div>
                        <div className="opacity-80">{item.meanings[speech.language]}</div>
                      </div>
                      {done && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>

            <div className="lg:col-span-8 space-y-6">
              <div className="glass-card rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                      <Video className="w-3.5 h-3.5" />
                      <span>Indian Sign Language • Authentic Reference</span>
                    </div>
                    <h2 className="text-xl font-bold text-[var(--text-primary)]">
                      {currentIslLesson.title}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Meaning ({speech.language.toUpperCase()}):{' '}
                      <strong className="text-[var(--text-primary)]">
                        {currentIslLesson.meanings[speech.language]}
                      </strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        speakAccessible(
                          `${currentIslLesson.meanings[speech.language]}. ${currentIslLesson.guidance}`,
                          `${currentIslLesson.title}. ${currentIslLesson.meanings.en}. ${currentIslLesson.guidance}`
                        )
                      }
                      aria-label={`Read aloud ISL lesson ${currentIslLesson.title}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--accent-primary)]/45 bg-[var(--bg-secondary)] text-[var(--text-primary)] text-xs font-semibold hover:border-[var(--accent-primary)]"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      <span>Read Lesson Aloud</span>
                    </button>
                    {'youtubeVideoId' in currentIslLesson && currentIslLesson.youtubeVideoId && (
                      <a
                        href={`https://www.youtube.com/watch?v=${currentIslLesson.youtubeVideoId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--accent-primary)]/45 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] text-xs font-semibold hover:bg-[var(--accent-primary)]/25"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>@ISLRTC YouTube</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {currentIslDriveFolder && (
                      <>
                        <a
                          href={currentIslDriveFolder.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-gold-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          Open ISL Folder {currentIslDriveFolder.folderName}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => setShowDrivePreview((v) => !v)}
                          className="px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-primary)] text-xs font-semibold hover:border-[var(--accent-primary)]"
                        >
                          {showDrivePreview ? 'Hide Video Preview' : 'Preview Drive Videos'}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                  {currentIslLesson.guidance}
                </p>
                <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl p-3">
                  <strong className="text-[var(--accent-primary)]">ISL Regional Variation Note:</strong>{' '}
                  {currentIslLesson.regionalNote}
                </p>

                {showDrivePreview && currentIslDriveFolder && extractDriveFolderId(currentIslDriveFolder.link) && (
                  <iframe
                    title={`ISL Drive Folder ${currentIslDriveFolder.folderName}`}
                    src={`https://drive.google.com/embeddedfolderview?id=${extractDriveFolderId(currentIslDriveFolder.link)}#grid`}
                    className="w-full h-[340px] rounded-xl border border-[var(--border-color)] bg-white"
                  />
                )}
              </div>

              <SignDemonstrationPlayer
                signs={[currentIslAvatarSign]}
                language={speech.language}
                avatarVariant="mascot"
                modeLabel={
                  currentIslLesson.category === 'alphabets'
                    ? `ISL Folder ${currentIslLesson.driveLetter} • 3D Letter Posture`
                    : 'ISL 3D Sign Posture Reference'
                }
              />

              <div className="glass-card rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-base text-[var(--text-primary)]">
                    Live ISL Practice Camera (DTW Calibration Match)
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      bufferRef.current = [];
                      setPracticeScore(null);
                      setFeedback('Buffer cleared. Perform the ISL sign again.');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-xs text-[var(--text-primary)]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Retry</span>
                  </button>
                </div>

                <WebcamSignCanvas onFrameLandmarks={handlePracticeFrame} compact />

                <div className="p-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-secondary)]">Practice Feedback</span>
                    <div className="flex items-center gap-2">
                      {practiceScore !== null && (
                        <span className="font-semibold text-[var(--accent-primary)]">
                          DTW Similarity: {practiceScore}%
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => speakAccessible(feedback)}
                        aria-label="Speak practice feedback"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)] text-[11px] font-medium text-[var(--text-primary)]"
                      >
                        <Volume2 className="w-3 h-3 text-[var(--accent-primary)]" />
                        <span>Speak Feedback</span>
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-[var(--text-primary)]">{feedback}</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Record your regional ISL gesture under Calibration ({activePracticeGloss}) for personalized DTW similarity scoring.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {academyTab === 'lessons' && signLanguage === 'asl' && (
        <>
          <div className="flex flex-wrap gap-2">
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(key as 'all' | SignCategory)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  category === key
                    ? 'btn-gold-primary'
                    : 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 glass-card rounded-2xl p-4 space-y-2 max-h-[540px] overflow-y-auto">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)] px-1">
                ASL Lessons ({filtered.length})
              </h2>
              {filtered.map((item) => {
                const done = completedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id);
                      setPracticeScore(null);
                      bufferRef.current = [];
                      if (autoSpeakLessons) {
                        speakAccessible(
                          item.meanings[speech.language],
                          `${item.gloss}. ${item.meanings.en}`
                        );
                      }
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs transition-all ${
                      currentSign.id === item.id
                        ? 'btn-gold-primary'
                        : 'bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]'
                    }`}
                  >
                    <div>
                      <div className="font-semibold">{item.gloss}</div>
                      <div className="opacity-75">{item.meanings[speech.language]}</div>
                    </div>
                    {done && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 space-y-6">
              <SignDemonstrationPlayer
                signs={[currentSign]}
                language={speech.language}
                avatarVariant="mascot"
              />

              <div className="glass-card rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-base text-[var(--text-primary)]">
                    Live ASL Practice Camera
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      bufferRef.current = [];
                      setPracticeScore(null);
                      setFeedback('Buffer cleared. Perform the sign again.');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-xs text-[var(--text-primary)]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Retry</span>
                  </button>
                </div>

                <WebcamSignCanvas onFrameLandmarks={handlePracticeFrame} compact />

                <div className="p-3.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-secondary)]">Practice Feedback</span>
                    <div className="flex items-center gap-2">
                      {practiceScore !== null && (
                        <span className="font-semibold text-[var(--accent-primary)]">
                          DTW Similarity: {practiceScore}%
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => speakAccessible(feedback)}
                        aria-label="Speak practice feedback"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)] text-[11px] font-medium text-[var(--text-primary)]"
                      >
                        <Volume2 className="w-3 h-3 text-[var(--accent-primary)]" />
                        <span>Speak Feedback</span>
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-[var(--text-primary)]">{feedback}</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Note: Motion similarity compares against your calibrated ASL samples using hand landmarks.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {academyTab === 'sentences' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 glass-card rounded-2xl p-4 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)] px-1">
              {signLanguage === 'isl' ? 'ISL Sentence Modules' : 'ASL Sentence Modules'}
            </h2>
            {(signLanguage === 'isl' ? ISL_SENTENCE_MODULES : SENTENCE_MODULES).map((mod, idx) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => setSelectedSentenceIdx(idx)}
                className={`w-full text-left px-3 py-3 rounded-xl text-xs space-y-1 transition-all ${
                  selectedSentenceIdx === idx
                    ? 'btn-gold-primary'
                    : 'bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]'
                }`}
              >
                <div className="font-semibold">{mod.title}</div>
                <div className="font-mono opacity-80">{mod.tokens.join(' + ')}</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-primary)]">
                <Sparkles className="w-4 h-4" />
                <span>
                  {signLanguage === 'isl'
                    ? activeIslSentence.grammarRule
                    : constructedExample.ruleApplied}
                </span>
              </div>
              <div className="font-mono text-sm text-[var(--text-primary)]">
                {signLanguage === 'isl' ? 'ISL Gloss Sequence' : 'ASL Gloss Sequence'}:{' '}
                {(signLanguage === 'isl' ? activeIslSentence.tokens : activeSentenceModule.tokens).join(' → ')}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-[var(--text-secondary)]">
                  Meaning ({speech.language.toUpperCase()}):{' '}
                  <strong className="text-[var(--text-primary)]">
                    {signLanguage === 'isl'
                      ? activeIslSentence.translations[speech.language]
                      : constructedExample.translations[speech.language]}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const text =
                      signLanguage === 'isl'
                        ? activeIslSentence.translations[speech.language]
                        : constructedExample.translations[speech.language];
                    const enFallback =
                      signLanguage === 'isl'
                        ? activeIslSentence.translations.en
                        : constructedExample.translations.en;
                    speakAccessible(text, enFallback);
                  }}
                  aria-label="Speak example sentence"
                  className="btn-gold-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Speak Sentence</span>
                </button>
              </div>
              {signLanguage === 'isl' && (
                <div className="pt-1 space-y-2">
                  <p className="text-xs text-[var(--text-secondary)]">{activeIslSentence.regionalNote}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {getIslDriveFoldersForText(activeIslSentence.tokens).map(({ token, folder }) => (
                      <a
                        key={`${token}-${folder.srNo}`}
                        href={folder.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--bg-secondary)] text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                      >
                        <span>ISL Video Folder {folder.folderName} ({token})</span>
                        <ExternalLink className="w-3 h-3 text-[var(--accent-primary)]" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <SignDemonstrationPlayer
              signs={activeSentenceSigns}
              language={speech.language}
              avatarVariant="mascot"
            />
          </div>
        </div>
      )}

      {academyTab === 'quiz' && (
        <div className="max-w-3xl mx-auto glass-card rounded-2xl p-6 space-y-5">
          {quizFinished ? (
            <div className="text-center space-y-4 py-6">
              <Award className="w-12 h-12 text-[var(--accent-primary)] mx-auto" />
              <h2 className="text-2xl font-bold text-[var(--text-primary)]">Quiz Complete!</h2>
              <p className="text-sm text-[var(--text-secondary)]">
                You scored <strong className="text-[var(--text-primary)]">{quizCorrectCount}</strong> out of{' '}
                <strong className="text-[var(--text-primary)]">{quizList.length}</strong> on{' '}
                {signLanguage === 'isl' ? 'Indian Sign Language (ISL)' : 'American Sign Language (ASL)'} vocabulary &amp; grammar.
              </p>
              <button
                type="button"
                onClick={handleRestartQuiz}
                className="btn-gold-primary px-5 py-2.5 rounded-xl text-sm font-semibold"
              >
                Retake {signLanguage.toUpperCase()} Quiz
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-primary)]">
                  <HelpCircle className="w-4 h-4" />
                  <span>
                    {signLanguage.toUpperCase()} Question {quizIndex + 1} of {quizList.length}
                  </span>
                </span>
                <span>Score: {quizCorrectCount}</span>
              </div>

              <div className="flex flex-wrap items-start justify-between gap-3">
                <h2 className="text-lg font-bold text-[var(--text-primary)]">{currentQuestion.prompt}</h2>
                <button
                  type="button"
                  onClick={() =>
                    speakAccessible(
                      `${currentQuestion.prompt}. Options: ${currentQuestion.options.join('. ')}`,
                      `${currentQuestion.prompt}. Options: ${currentQuestion.options.join('. ')}`
                    )
                  }
                  aria-label="Read quiz question aloud"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] shrink-0"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>Read Question</span>
                </button>
              </div>

              {quizSign && (
                <SignDemonstrationPlayer
                  signs={[quizSign]}
                  language={speech.language}
                  avatarVariant="mascot"
                />
              )}

              <div className="space-y-2.5">
                {currentQuestion.options.map((opt, idx) => {
                  const isChosen = selectedOption === idx;
                  const isCorrect = idx === currentQuestion.answerIndex;
                  let cls =
                    'border-[var(--border-color)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)] text-[var(--text-primary)]';
                  if (selectedOption !== null) {
                    if (isCorrect) cls = 'border-emerald-500 bg-emerald-500/15 text-emerald-500 font-semibold';
                    else if (isChosen) cls = 'border-rose-500 bg-rose-500/15 text-rose-500';
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleAnswerQuiz(idx)}
                      disabled={selectedOption !== null}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] space-y-3">
                  <p className="text-xs text-[var(--text-secondary)]">{currentQuestion.explanation}</p>
                  {quizIslFolder && (
                    <a
                      href={quizIslFolder.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      Verify in ISL Drive Folder {quizIslFolder.folderName}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => speakAccessible(currentQuestion.explanation)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)]"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      <span>Read Explanation</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleNextQuiz}
                      className="btn-gold-primary px-4 py-2 rounded-xl text-xs font-semibold"
                    >
                      {quizIndex + 1 >= quizList.length ? 'See Results' : 'Next Question'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
