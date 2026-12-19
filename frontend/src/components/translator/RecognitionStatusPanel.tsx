import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Cpu, HelpCircle, Plus, RotateCcw } from 'lucide-react';
import type { RecognitionResult, RecognitionStatus } from '../../types/sign';
import { ISL_DICTIONARY } from '../../data/islDictionary';
import { getApiBaseUrl } from '../../services/apiConfig';
import { AiVisionGraphic } from '../common/AiVisionGraphic';
import { useT } from '../../i18n/translations';

interface RecognitionStatusPanelProps {
  recognition: RecognitionResult;
  onAcceptToken: (gloss: string) => void;
  onRepeatRequested?: () => void;
}

const STATUS_META: Record<
  RecognitionStatus,
  { label: string; badgeClass: string }
> = {
  idle: { label: 'Idle', badgeClass: 'bg-slate-700/60 text-slate-300' },
  waiting_for_hands: { label: 'Waiting for hands', badgeClass: 'bg-slate-700/60 text-slate-200' },
  detecting: { label: 'Detecting', badgeClass: 'bg-sky-500/20 text-sky-300 border border-sky-500/30' },
  processing: { label: 'Processing', badgeClass: 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' },
  recognized: { label: 'Recognized', badgeClass: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' },
  low_confidence: { label: 'Low confidence', badgeClass: 'bg-amber-500/20 text-amber-300 border border-amber-500/30' },
  unknown_sign: { label: 'Unknown sign', badgeClass: 'bg-rose-500/20 text-rose-300 border border-rose-500/30' },
  repeat_required: { label: 'Repeat required', badgeClass: 'bg-amber-500/20 text-amber-300 border border-amber-500/30' },
  camera_error: { label: 'Camera error', badgeClass: 'bg-rose-500/20 text-rose-300 border border-rose-500/30' },
};

export const RecognitionStatusPanel: React.FC<RecognitionStatusPanelProps> = ({
  recognition,
  onAcceptToken,
  onRepeatRequested,
}) => {
  const { t, lang } = useT();
  const [manualGloss, setManualGloss] = useState('WATER');
  const [correctionStatus, setCorrectionStatus] = useState<string | null>(null);
  const meta = STATUS_META[recognition.status];
  const statusLabel = t.recognitionPanel.statuses[recognition.status] || meta.label;
  const top = recognition.topPredictions[0];

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualGloss.trim()) {
      onAcceptToken(manualGloss.trim().toUpperCase());
    }
  };

  const handleSubmitCorrection = async () => {
    const corrected = manualGloss.trim().toUpperCase();
    if (!corrected) return;
    const predicted = top?.gloss || 'UNKNOWN';
    try {
      const apiBase = getApiBaseUrl();
      const resp = await fetch(`${apiBase}/api/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consented: true,
          recognized_tokens: [predicted],
          suggested_sentence: predicted,
          corrected_sentence: corrected,
          language: 'en',
        }),
      });
      setCorrectionStatus(
        resp.ok
          ? `Saved correction (${predicted} → ${corrected}) for ISL model improvement.`
          : 'Could not save correction to backend.'
      );
    } catch {
      setCorrectionStatus('Backend offline — correction added to your local sentence only.');
    }
  };

  return (
    <div className="glass-card rounded-2xl p-5 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-[var(--accent-primary)]" aria-hidden="true" />
          <h2 className="font-semibold text-base text-[var(--text-primary)]">{t.recognitionPanel.title}</h2>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${meta.badgeClass}`}>
          {statusLabel}
        </span>
      </div>

      {/* Primary Recognized Sign + Live AI Vision Radar Indicator */}
      <div className="p-4 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center gap-4">
        <div className="shrink-0">
          <AiVisionGraphic
            compact
            status={recognition.status}
            cameraActive={
              recognition.detectedHands > 0 ||
              recognition.status === 'detecting' ||
              recognition.status === 'processing' ||
              recognition.status === 'waiting_for_hands'
            }
          />
        </div>
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">{t.recognitionPanel.currentSign}</span>
            <span className="text-[11px] text-[var(--text-secondary)] truncate">
              {t.recognitionPanel.modelLabel}:{' '}
              <strong className="text-[var(--text-primary)]">
                {recognition.modelAvailable ? recognition.modelMode : t.recognitionPanel.landmarksOnly}
              </strong>
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {top ? top.gloss : '—'}
            </span>
            {top && (
              <span
                className={`text-sm font-semibold ${
                  recognition.status === 'recognized' ? 'text-emerald-500' : 'text-[var(--accent-primary)]'
                }`}
              >
                {Math.round(top.confidence * 100)}%
              </span>
            )}
          </div>

          {(recognition.status === 'idle' || recognition.message) && (
            <p className="text-xs text-[var(--text-secondary)]">
              {recognition.status === 'idle' ? t.recognitionPanel.startPrompt : recognition.message}
            </p>
          )}
        </div>
      </div>

      {/* Confidence-Aware Error Recovery: Top 3 Predictions */}
      {(recognition.status === 'low_confidence' ||
        recognition.status === 'unknown_sign' ||
        recognition.topPredictions.length > 0) && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t.recognitionPanel.topPredictions}
            </span>
            {(recognition.status === 'low_confidence' || recognition.status === 'unknown_sign') && (
              <button
                type="button"
                onClick={onRepeatRequested}
                className="inline-flex items-center gap-1 text-xs text-amber-300 hover:underline"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t.recognitionPanel.repeatSign}</span>
              </button>
            )}
          </div>

          {recognition.topPredictions.length === 0 ? (
            <p className="text-xs text-slate-500">{t.recognitionPanel.noPredictions}</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {recognition.topPredictions.map((pred, i) => (
                <button
                  key={`${pred.gloss}-${i}`}
                  type="button"
                  onClick={() => !pred.isUnknown && onAcceptToken(pred.gloss)}
                  disabled={pred.isUnknown}
                  className="flex items-center justify-between px-3 py-2 rounded-xl border border-slate-700 bg-slate-800/70 hover:border-indigo-500 text-left text-xs disabled:opacity-50"
                >
                  <span className="font-semibold text-slate-100">{pred.gloss}</span>
                  <span className="text-slate-400">{Math.round(pred.confidence * 100)}%</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Measured Telemetry */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 text-xs">
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <div className="text-slate-400">{t.recognitionPanel.detectedHands}</div>
          <div className="font-semibold text-slate-100 mt-0.5">
            {recognition.detectedHands > 0
              ? `${recognition.detectedHands} (${recognition.handedness.join(', ')})`
              : '0'}
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <div className="text-slate-400">Motion</div>
          <div className="font-semibold text-amber-300 mt-0.5 capitalize">
            {recognition.motion?.isDynamic ? recognition.motion.direction : 'static'}
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <div className="text-slate-400">{t.recognitionPanel.faceExpression}</div>
          <div className="font-semibold text-sky-300 mt-0.5 capitalize">
            {recognition.faceExpression
              ? t.recognitionPanel.expressions[recognition.faceExpression.label] || recognition.faceExpression.label
              : t.recognitionPanel.expressions.neutral}
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <div className="text-slate-400">Head Movement</div>
          <div className="font-semibold text-emerald-300 mt-0.5 capitalize">
            {recognition.headMovement?.label ?? 'steady'}
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <div className="text-slate-400">Body Posture</div>
          <div className="font-semibold text-purple-300 mt-0.5 capitalize">
            {(recognition.bodyPosture?.label ?? 'upright').replace('_', ' ')}
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <div className="text-slate-400">{t.recognitionPanel.inferenceLatency}</div>
          <div className="font-semibold text-slate-100 mt-0.5">{recognition.latencyMs} ms</div>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <div className="text-slate-400">{t.recognitionPanel.processingFps}</div>
          <div className="font-semibold text-slate-100 mt-0.5">{recognition.fps} fps</div>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
          <div className="text-slate-400">{t.recognitionPanel.modelStatus}</div>
          <div className="font-semibold text-slate-100 mt-0.5 flex items-center gap-1">
            {recognition.modelAvailable ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>{t.recognitionPanel.ready}</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                <span>{t.recognitionPanel.landmarksOnly}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Manual Correction / Typed Sign Fallback */}
      <form onSubmit={handleManualAdd} className="pt-2 border-t border-slate-800 space-y-2">
        <div className="flex items-center gap-1.5 text-xs text-slate-400">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>{t.recognitionPanel.manualFallbackTitle}</span>
        </div>
        <div className="flex gap-2">
          <select
            value={manualGloss}
            onChange={(e) => setManualGloss(e.target.value)}
            aria-label="Select ISL sign gloss manually"
            className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-100"
          >
            {ISL_DICTIONARY.map((entry) => (
              <option key={entry.id} value={entry.gloss}>
                {entry.gloss} — {entry.meanings[lang] || entry.meanings.en}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.recognitionPanel.addBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleSubmitCorrection}
            className="px-3 py-2 rounded-xl border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-200 text-xs font-semibold"
            title="Report corrected ISL sign with opt-in consent"
          >
            {t.recognitionPanel.reportFixBtn}
          </button>
        </div>
        {correctionStatus && (
          <p className="text-[11px] text-sky-300">{correctionStatus}</p>
        )}
      </form>
    </div>
  );
};
