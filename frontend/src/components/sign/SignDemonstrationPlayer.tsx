import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  FolderOpen,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Video,
  Volume2,
} from 'lucide-react';
import type { SignDictionaryEntry, SupportedLanguage } from '../../types/sign';
import { Experimental3DAvatar } from '../avatar/Experimental3DAvatar';
import { speechService } from '../../services/speechService';
import { useSettingsStore } from '../../stores/useSettingsStore';
import {
  extractDriveFolderId,
  getIslDriveFoldersForText,
} from '../../data/islDriveLibrary';

interface SignDemonstrationPlayerProps {
  signs: SignDictionaryEntry[];
  unsupportedTokens?: string[];
  language?: SupportedLanguage;
  avatarVariant?: 'stylized' | 'mascot';
  modeLabel?: string;
}

export const SignDemonstrationPlayer: React.FC<SignDemonstrationPlayerProps> = ({
  signs,
  unsupportedTokens = [],
  language = 'en',
  avatarVariant = 'stylized',
  modeLabel = 'ISL Sign Sequence',
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [isPlaying, setIsPlaying] = useState(true);
  const [showExperimentalAvatar, setShowExperimentalAvatar] = useState(true);
  const [showYoutubeVideo, setShowYoutubeVideo] = useState(false);
  const [selectedDriveTokenIdx, setSelectedDriveTokenIdx] = useState(0);
  const [showInlineDrive, setShowInlineDrive] = useState(true);
  const { speech } = useSettingsStore();

  const driveMatchesForUnsupported = getIslDriveFoldersForText(unsupportedTokens);
  const activeDriveMatch =
    driveMatchesForUnsupported[selectedDriveTokenIdx] || driveMatchesForUnsupported[0];
  const activeDriveFolderId = activeDriveMatch
    ? extractDriveFolderId(activeDriveMatch.folder.link)
    : null;

  useEffect(() => {
    setActiveIndex(0);
    setShowYoutubeVideo(false);
    if (signs.length > 0) {
      setIsPlaying(true);
    }
  }, [signs]);

  useEffect(() => {
    setSelectedDriveTokenIdx(0);
  }, [unsupportedTokens]);

  useEffect(() => {
    if (!isPlaying || signs.length <= 1) return;
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % signs.length);
    }, Math.round(2400 / speed));
    return () => clearInterval(interval);
  }, [isPlaying, signs.length, speed]);

  const safeIndex = Math.min(activeIndex, Math.max(0, signs.length - 1));
  const current = signs[safeIndex];

  if (signs.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-4 text-xs text-[var(--text-secondary)] space-y-3">
        <p className="text-sm font-medium text-[var(--text-primary)]">
          {driveMatchesForUnsupported.length > 0
            ? 'Word not in 3D server dictionary — playing matching Google Drive sign folder inside website:'
            : 'No matching ISL signs found for the entered phrase yet.'}
        </p>
        {unsupportedTokens.length > 0 && driveMatchesForUnsupported.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {driveMatchesForUnsupported.map((item, idx) => (
                  <button
                    key={`${item.token}-${item.folder.srNo}`}
                    type="button"
                    onClick={() => {
                      setSelectedDriveTokenIdx(idx);
                      setShowInlineDrive(true);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      (driveMatchesForUnsupported[selectedDriveTokenIdx]?.token ?? driveMatchesForUnsupported[0]?.token) === item.token
                        ? 'btn-gold-primary'
                        : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
                    }`}
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Folder {item.folder.folderName} ({item.token})</span>
                  </button>
                ))}
              </div>
              {activeDriveMatch && (
                <a
                  href={activeDriveMatch.folder.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  <span>Open in Drive</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            {showInlineDrive && activeDriveFolderId && (
              <iframe
                title={`Google Drive Sign Videos for ${activeDriveMatch?.token || 'word'}`}
                src={`https://drive.google.com/embeddedfolderview?id=${activeDriveFolderId}#grid`}
                className="w-full h-[320px] rounded-xl border border-[var(--border-color)] bg-white"
              />
            )}
          </div>
        )}
        {unsupportedTokens.length > 0 && driveMatchesForUnsupported.length === 0 && (
          <p className="text-amber-300">
            Unsupported words (shown as caption instead): {unsupportedTokens.join(', ')}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="glass-card rounded-2xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Film className="w-4 h-4 text-[var(--accent-primary)]" />
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            {modeLabel} ({safeIndex + 1} / {signs.length})
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              speechService.speak(
                current.meanings[language] || current.meanings.en,
                language,
                {
                  rate: speech.speechRate,
                  volume: speech.volume,
                  voiceURI: speech.selectedVoiceURI,
                  fallbackEnglishText: `${current.meanings.en}. ${current.motionInstructions}`,
                }
              )
            }
            aria-label={`Speak ${current.gloss}`}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
          >
            <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>Speak</span>
          </button>
          <button
            type="button"
            onClick={() => setShowExperimentalAvatar((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
              showExperimentalAvatar
                ? 'bg-[var(--accent-primary)]/15 border-[var(--accent-primary)]/45 text-[var(--accent-primary)] font-semibold'
                : 'bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-secondary)]'
            }`}
          >
            {showExperimentalAvatar
              ? avatarVariant === 'mascot'
                ? 'Hide 360° Avatar'
                : 'Hide 3D Prototype'
              : avatarVariant === 'mascot'
                ? '360° SignBridge Avatar'
                : 'Experimental 3D Avatar'}
          </button>
        </div>
      </div>

      {/* Video or Animated 3D Sign Avatar + Motion Guide */}
      {current.videoUrl ? (
        <video
          src={current.videoUrl}
          controls
          autoPlay={isPlaying}
          loop
          className="w-full rounded-xl bg-black aspect-video"
        />
      ) : (
        <div className="space-y-3">
          {showExperimentalAvatar && (
            <Experimental3DAvatar
              poseKey={current.avatarPoseKey || 'idle'}
              playbackSpeed={speed}
              isPlaying={isPlaying}
              avatarVariant={avatarVariant}
            />
          )}
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xl font-bold text-[var(--accent-primary)]">{current.gloss}</span>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--accent-primary)]/15 border border-[var(--accent-primary)]/35 text-[var(--accent-primary)]">
                {current.reviewStatus} • {current.twoHanded ? 'Two-Handed' : 'One-Handed'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-primary)] leading-relaxed">{current.motionInstructions}</p>
            <div className="text-[11px] text-[var(--text-secondary)] flex flex-wrap gap-3">
              <span>
                Meaning ({language.toUpperCase()}):{' '}
                <strong className="text-[var(--text-primary)]">{current.meanings[language]}</strong>
              </span>
              <span>• Source: {current.demonstrationSource}</span>
              <span>• License: {current.license}</span>
            </div>
            {current.youtubeVideoId && (
              <div className="pt-2 border-t border-[var(--border-color)]/60 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowYoutubeVideo((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--accent-primary)]/15 border border-[var(--accent-primary)]/40 text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/25 transition-colors"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>
                      {showYoutubeVideo
                        ? 'Hide @ISLRTC Video'
                        : `Play @ISLRTC Video${current.youtubeTitle ? ` (${current.youtubeTitle})` : ''}`}
                    </span>
                  </button>
                  <a
                    href={`https://www.youtube.com/watch?v=${current.youtubeVideoId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                  >
                    <span>Watch on @ISLRTC</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                {showYoutubeVideo && (
                  <iframe
                    title={`ISLRTC YouTube video for ${current.gloss}`}
                    src={`https://www.youtube-nocookie.com/embed/${current.youtubeVideoId}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full aspect-video rounded-xl border border-[var(--border-color)] bg-black"
                  />
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Playback & Phrase Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
            disabled={safeIndex === 0}
            className="p-2 rounded-lg bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-color)] disabled:opacity-40 text-[var(--text-primary)]"
            aria-label="Previous sign"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="btn-gold-primary inline-flex items-center gap-1 px-3 py-2 rounded-lg font-semibold"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveIndex(0)}
            className="p-2 rounded-lg bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-color)] text-[var(--text-primary)]"
            aria-label="Replay sequence from start"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveIndex((i) => Math.min(signs.length - 1, i + 1))}
            disabled={safeIndex >= signs.length - 1}
            className="p-2 rounded-lg bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)] border border-[var(--border-color)] disabled:opacity-40 text-[var(--text-primary)]"
            aria-label="Next sign"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[var(--text-secondary)]">Speed:</span>
          {[0.5, 0.75, 1, 1.25].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpeed(s)}
              className={`px-2 py-1 rounded font-semibold ${
                speed === s
                  ? 'btn-gold-primary'
                  : 'bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)]'
              }`}
            >
              {s}x
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              const el = document.documentElement;
              if (!document.fullscreenElement) el.requestFullscreen?.();
              else document.exitFullscreen?.();
            }}
            className="p-1.5 rounded bg-[var(--bg-secondary)] border border-[var(--border-color)] text-[var(--text-secondary)] ml-1"
            aria-label="Toggle fullscreen"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Unsupported words: inline Drive player if available */}
      {unsupportedTokens.length > 0 && (
        <div className="rounded-xl bg-[var(--bg-secondary)] border border-[var(--accent-primary)]/35 p-3 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2 text-amber-300">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Words not in 3D server dictionary:</strong> {unsupportedTokens.join(', ')}.
                {driveMatchesForUnsupported.length > 0
                  ? ' Play matching Google Drive folders directly below:'
                  : ' Displayed as caption.'}
              </span>
            </div>
            {driveMatchesForUnsupported.length > 0 && (
              <button
                type="button"
                onClick={() => setShowInlineDrive((v) => !v)}
                className="px-2.5 py-1 rounded-lg btn-gold-primary text-[11px] font-semibold"
              >
                {showInlineDrive ? 'Hide Drive Player' : 'Play Drive Videos'}
              </button>
            )}
          </div>

          {driveMatchesForUnsupported.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {driveMatchesForUnsupported.map((item, idx) => (
                    <button
                      key={`${item.token}-${item.folder.srNo}`}
                      type="button"
                      onClick={() => {
                        setSelectedDriveTokenIdx(idx);
                        setShowInlineDrive(true);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                        (driveMatchesForUnsupported[selectedDriveTokenIdx]?.token ?? driveMatchesForUnsupported[0]?.token) === item.token
                          ? 'btn-gold-primary'
                          : 'bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
                      }`}
                    >
                      <FolderOpen className="w-3 h-3" />
                      <span>Folder {item.folder.folderName} ({item.token})</span>
                    </button>
                  ))}
                </div>
                {activeDriveMatch && (
                  <a
                    href={activeDriveMatch.folder.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    <span>Open in Drive</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              {showInlineDrive && activeDriveFolderId && (
                <iframe
                  title={`Google Drive Sign Videos for ${activeDriveMatch?.token || 'word'}`}
                  src={`https://drive.google.com/embeddedfolderview?id=${activeDriveFolderId}#grid`}
                  className="w-full h-[300px] rounded-xl border border-[var(--border-color)] bg-white"
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
