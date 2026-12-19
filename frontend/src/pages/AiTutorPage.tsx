import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Award,
  BookOpen,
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
import { CATEGORY_LABELS, ISL_DICTIONARY } from '../data/islDictionary';
import {
  extractDriveFolderId,
  getIslDriveFolderForLetter,
  getIslDriveFoldersForText,
  ISL_CURRICULUM_TOPICS,
  ISL_QUIZ_QUESTIONS,
  ISL_SENTENCE_MODULES,
} from '../data/islDriveLibrary';
import { WebcamSignCanvas } from '../components/camera/WebcamSignCanvas';
import { SignDemonstrationPlayer } from '../components/sign/SignDemonstrationPlayer';
import { VoiceWaveform } from '../components/common/VoiceWaveform';
import { computeDtwDistance, extractFrameFeatureVector } from '../services/ai/landmarkProcessor';
import { indexedDbService } from '../services/indexedDbService';
import { speechService } from '../services/speechService';
import type { FrameLandmarks, SignCategory, SignDictionaryEntry } from '../types/sign';
import { useSettingsStore } from '../stores/useSettingsStore';
import { useT } from '../i18n/translations';

interface AcademyLessonItem {
  id: string;
  gloss: string;
  displayGloss: string;
  title: string;
  category: SignCategory;
  meanings: { en: string; te: string; hi: string };
  driveLetter: string;
  guidance: string;
  regionalNote: string;
  dictionaryEntry: SignDictionaryEntry;
}

const NUMBER_DRIVE_LETTERS: Record<string, string> = {
  '0': 'Z',
  '1': 'O',
  '2': 'T',
  '3': 'T',
  '4': 'F',
  '5': 'F',
  '6': 'S',
  '7': 'S',
  '8': 'E',
  '9': 'N',
  '10': 'T',
};

const CURRICULUM_BY_GLOSS = new Map(
  ISL_CURRICULUM_TOPICS.map((topic) => [topic.gloss, topic])
);

function buildAllAcademyLessons(): AcademyLessonItem[] {
  return ISL_DICTIONARY.map((entry) => {
    if (entry.category === 'alphabets') {
      const letter = entry.gloss === 'LETTER_I' ? 'I' : entry.gloss;
      return {
        id: entry.id,
        gloss: entry.gloss,
        displayGloss: `LETTER ${letter}`,
        title: `ISL Letter ${letter} (ISLRTC Manual / Video Folder)`,
        category: 'alphabets',
        meanings: {
          en: `Letter ${letter} video folder`,
          te: `అక్షరం ${letter} వీడియోలు`,
          hi: `अक्षर ${letter} वीडियो`,
        },
        driveLetter: letter,
        guidance: entry.motionInstructions,
        regionalNote:
          'Inspect Delhi/Mumbai/Bengaluru reference demonstrations inside the Drive folder.',
        dictionaryEntry: {
          ...entry,
          gloss: `LETTER ${letter}`,
          demonstrationSource: `Indian Sign Language (ISL) Drive Library — Folder ${letter}`,
        },
      };
    }

    const enrichment = CURRICULUM_BY_GLOSS.get(entry.gloss);
    const fallbackLetter =
      entry.category === 'numbers'
        ? NUMBER_DRIVE_LETTERS[entry.gloss] || 'N'
        : /^[A-Z]/.test(entry.gloss)
          ? entry.gloss.charAt(0)
          : 'H';
    const driveLetter = enrichment?.driveLetter || fallbackLetter;
    const readableGloss = entry.gloss.replace(/_/g, ' ');
    const title =
      enrichment?.title ||
      (entry.meanings.en.toLowerCase() === readableGloss.toLowerCase()
        ? entry.meanings.en
        : `${readableGloss} — ${entry.meanings.en}`);

    return {
      id: entry.id,
      gloss: entry.gloss,
      displayGloss: entry.gloss,
      title,
      category: entry.category,
      meanings: entry.meanings,
      driveLetter,
      guidance: entry.motionInstructions || enrichment?.guidance || '',
      regionalNote:
        enrichment?.regionalNote ||
        entry.grammarNote ||
        `${entry.regionalVariations?.join(' • ') || 'Standard ISL'} (Folder ${driveLetter} Drive reference)`,
      dictionaryEntry: entry,
    };
  });
}

export const AiTutorPage: React.FC = () => {
  const { speech } = useSettingsStore();
  const { t, lang } = useT();
  const [searchParams] = useSearchParams();
  const requestedSign = searchParams.get('sign');

  const [academyTab, setAcademyTab] = useState<'lessons' | 'sentences' | 'quiz'>('lessons');
  const [selectedSentenceIdx, setSelectedSentenceIdx] = useState(0);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [practiceScore, setPracticeScore] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string>('Start camera to practice ISL hand positioning.');

  // ISL track state
  const [islCategory, setIslCategory] = useState<'all' | SignCategory>('all');
  const [islQuery, setIslQuery] = useState('');
  const [selectedIslId, setSelectedIslId] = useState<string>(() => {
    if (requestedSign) {
      const match = ISL_DICTIONARY.find(
        (s) => s.id === requestedSign || s.gloss.toLowerCase() === requestedSign.toLowerCase()
      );
      if (match) return match.id;
    }
    return 'isl-namaste';
  });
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

  const allIslLessons = useMemo(() => buildAllAcademyLessons(), []);

  useEffect(() => {
    if (!requestedSign) return;
    const match = allIslLessons.find(
      (item) =>
        item.id === requestedSign ||
        item.gloss.toLowerCase() === requestedSign.toLowerCase()
    );
    if (match) {
      setAcademyTab('lessons');
      setIslCategory('all');
      setIslQuery('');
      setSelectedIslId(match.id);
    }
  }, [allIslLessons, requestedSign]);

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

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: allIslLessons.length };
    for (const item of allIslLessons) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [allIslLessons]);

  const filteredIslLessons = useMemo(() => {
    const q = islQuery.trim().toLowerCase();
    return allIslLessons.filter((item) => {
      const matchesCat = islCategory === 'all' || item.category === islCategory;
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
  }, [allIslLessons, islCategory, islQuery]);

  const currentIslLesson =
    filteredIslLessons.find((item) => item.id === selectedIslId) ||
    filteredIslLessons[0] ||
    allIslLessons[0];
  const currentIslDriveFolder = getIslDriveFolderForLetter(currentIslLesson.driveLetter);
  const currentIslAvatarSign = currentIslLesson.dictionaryEntry;

  const activePracticeGloss = currentIslLesson.gloss;
  const activePracticeId = currentIslLesson.id;

  const handlePracticeFrame = useCallback(
    async (frame: FrameLandmarks | null) => {
      if (!frame || frame.handedness.length === 0) {
        setFeedback('Position your hand(s) clearly in frame to begin.');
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
              ? `Motion similarity: ${sim}% (compared against your calibrated ISL reference).`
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
    [activePracticeGloss, activePracticeId, completedIds]
  );

  const activeIslSentence =
    ISL_SENTENCE_MODULES[selectedSentenceIdx % ISL_SENTENCE_MODULES.length];
  const activeSentenceSigns = activeIslSentence.tokens
    .map((g) => ISL_DICTIONARY.find((s) => s.gloss === g))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  const quizList = ISL_QUIZ_QUESTIONS;
  const currentQuestion = quizList[quizIndex % quizList.length];
  const quizIslFolder = currentQuestion.driveLetter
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {t.pages.tutorTitle}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {lang === 'en'
              ? 'Indian Sign Language (ISL) — Study authentic ISL greetings, SOV/WH-final grammar, regional A–Z Google Drive reference videos, 360° 3D visual posture, and DTW camera practice.'
              : t.pages.tutorSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
              {completedIds.length} / {allIslLessons.length} practiced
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

      {academyTab === 'lessons' && (
        <>
          <div className="flex flex-wrap gap-2">
            {[
              { key: 'all', label: `All ISL Signs (${categoryCounts.all})` },
              { key: 'greetings', label: `${CATEGORY_LABELS.greetings} (${categoryCounts.greetings || 0})` },
              { key: 'everyday', label: `Everyday Signs (${categoryCounts.everyday || 0})` },
              { key: 'food_water', label: `${CATEGORY_LABELS.food_water} (${categoryCounts.food_water || 0})` },
              { key: 'education', label: `${CATEGORY_LABELS.education} (${categoryCounts.education || 0})` },
              { key: 'transportation', label: `${CATEGORY_LABELS.transportation} (${categoryCounts.transportation || 0})` },
              { key: 'emergency', label: `Emergency Care (${categoryCounts.emergency || 0})` },
              { key: 'objects', label: `${CATEGORY_LABELS.objects} (${categoryCounts.objects || 0})` },
              { key: 'numbers', label: `Numbers 0–10 (${categoryCounts.numbers || 0})` },
              { key: 'alphabets', label: `ISL A–Z Video Folders (${categoryCounts.alphabets || 0})` },
            ].map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setIslCategory(cat.key as 'all' | SignCategory)}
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
                    <Link
                      to={`/dictionary?sign=${encodeURIComponent(currentIslLesson.id)}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-primary)] text-xs font-semibold hover:border-[var(--accent-primary)]"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      <span>View in Dictionary</span>
                    </Link>
                    {currentIslAvatarSign.youtubeVideoId && (
                      <a
                        href={`https://www.youtube.com/watch?v=${currentIslAvatarSign.youtubeVideoId}`}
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

      {academyTab === 'sentences' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 glass-card rounded-2xl p-4 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)] px-1">
              ISL Sentence Modules
            </h2>
            {ISL_SENTENCE_MODULES.map((mod, idx) => (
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
                <span>{activeIslSentence.grammarRule}</span>
              </div>
              <div className="font-mono text-sm text-[var(--text-primary)]">
                ISL Gloss Sequence: {activeIslSentence.tokens.join(' → ')}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-[var(--text-secondary)]">
                  Meaning ({speech.language.toUpperCase()}):{' '}
                  <strong className="text-[var(--text-primary)]">
                    {activeIslSentence.translations[speech.language]}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const text = activeIslSentence.translations[speech.language];
                    const enFallback = activeIslSentence.translations.en;
                    speakAccessible(text, enFallback);
                  }}
                  aria-label="Speak example sentence"
                  className="btn-gold-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Speak Sentence</span>
                </button>
              </div>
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
                <strong className="text-[var(--text-primary)]">{quizList.length}</strong> on Indian Sign Language (ISL) vocabulary &amp; grammar.
              </p>
              <button
                type="button"
                onClick={handleRestartQuiz}
                className="btn-gold-primary px-5 py-2.5 rounded-xl text-sm font-semibold"
              >
                Retake ISL Quiz
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-primary)]">
                  <HelpCircle className="w-4 h-4" />
                  <span>
                    ISL Question {quizIndex + 1} of {quizList.length}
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
