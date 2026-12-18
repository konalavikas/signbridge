import * as ort from 'onnxruntime-web';
import type {
  CalibratedSample,
  FrameLandmarks,
  LandmarkPoint,
  ModelMode,
  RecognitionResult,
  RecognitionStatus,
  SignLanguageMode,
  SignPrediction,
} from '../../types/sign';
import {
  computeDtwDistance,
  computeMotionEnergy,
  cosineSimilarity,
  extractFrameFeatureVector,
} from './landmarkProcessor';
import {
  dist2D,
  dist3D,
  isFingerExtended,
  isThumbExtendedOut,
  predictIslAlphabetFromFrame,
  predictNumberFromFrame,
  selectActiveSigningHand,
} from './alphabetClassifier';

export const ESSENTIAL_28_GLOSSES = new Set<string>([
  'HELLO', 'NAMASTE', 'GOOD_MORNING', 'GOODBYE',
  'THANK_YOU', 'SORRY', 'PLEASE', 'WELCOME',
  'YES', 'NO', 'EXCUSE_ME', 'GOOD_NIGHT',
  'WATER', 'FOOD', 'HUNGRY', 'SLEEP',
  'HELP', 'STOP', 'DOCTOR', 'HOSPITAL',
  'PAIN', 'ACCIDENT', 'CALL', 'FIRE',
  'HOME', 'NAME', 'HAPPY', 'LOVE',
]);

function filterToEssential28(preds: SignPrediction[]): SignPrediction[] {
  const filtered = preds.filter(
    (p) => p.isUnknown || ESSENTIAL_28_GLOSSES.has(p.gloss.toUpperCase())
  );
  if (filtered.length === 0) {
    return [{ gloss: 'UNKNOWN', confidence: 0.35, isUnknown: true, source: preds[0]?.source ?? 'onnx' }];
  }
  return filtered.slice(0, 3);
}

export interface SignClassifierAdapter {
  readonly mode: ModelMode;
  isReady(): boolean;
  predict(sequence: number[][]): Promise<SignPrediction[]>;
}

interface ModelMetadata {
  labels: string[];
  sequence_length?: number;
  feature_dim?: number;
}

/**
 * ONNX Runtime Web classifier for exported Python/scikit-learn or PyTorch LSTM/TCN models.
 */
export class OnnxSignClassifier implements SignClassifierAdapter {
  readonly mode: ModelMode = 'onnx';
  private session: ort.InferenceSession | null = null;
  private labels: string[] = [];
  private featureDim = 126;

  async load(modelUrl = '/models/isl_sign_classifier.onnx', metaUrl = '/models/isl_model_metadata.json'): Promise<boolean> {
    try {
      const metaRes = await fetch(metaUrl);
      if (!metaRes.ok) return false;
      const meta = (await metaRes.json()) as ModelMetadata;
      this.labels = meta.labels || [];
      this.featureDim = meta.feature_dim || 126;

      const modelRes = await fetch(modelUrl, { method: 'HEAD' });
      if (!modelRes.ok) return false;

      this.session = await ort.InferenceSession.create(modelUrl, {
        executionProviders: ['wasm'],
      });
      return true;
    } catch {
      this.session = null;
      return false;
    }
  }

  isReady(): boolean {
    return this.session !== null && this.labels.length > 0;
  }

  async predict(sequence: number[][]): Promise<SignPrediction[]> {
    if (!this.session || sequence.length === 0) return [];

    // Pool sequence by averaging frames if static/MLP ONNX model expects [1, featureDim]
    const avgVec = new Float32Array(this.featureDim);
    for (const frame of sequence) {
      for (let i = 0; i < this.featureDim; i++) {
        avgVec[i] += (frame[i] ?? 0) / sequence.length;
      }
    }

    const inputName = this.session.inputNames[0];
    const tensor = new ort.Tensor('float32', avgVec, [1, this.featureDim]);
    const outputs = await this.session.run({ [inputName]: tensor });
    const outputName =
      this.session.outputNames.find((n) => n.toLowerCase().includes('prob')) ??
      this.session.outputNames[0];
    const probs = Array.from(outputs[outputName].data as Float32Array);

    const sumProb = probs.reduce((a, b) => a + b, 0);
    const alreadyNormalized =
      probs.length > 1 &&
      probs.every((v) => v >= 0 && v <= 1.0001) &&
      Math.abs(sumProb - 1) < 0.02;

    let normalized: number[];
    if (alreadyNormalized) {
      normalized = probs;
    } else {
      const maxVal = Math.max(...probs);
      const exps = probs.map((v) => Math.exp(v - maxVal));
      const sumExp = exps.reduce((a, b) => a + b, 0) || 1;
      normalized = exps.map((e) => e / sumExp);
    }

    const ranked = normalized
      .map((conf, idx) => ({
        gloss: this.labels[idx] ?? `CLASS_${idx}`,
        confidence: conf,
        isUnknown: (this.labels[idx] ?? '').toUpperCase() === 'UNKNOWN',
        source: 'onnx' as const,
      }))
      .sort((a, b) => b.confidence - a.confidence);
    return filterToEssential28(ranked);
  }
}

/**
 * Personalized local classifier using cosine similarity + DTW over user-calibrated samples.
 */
export class PersonalizedKnnClassifier implements SignClassifierAdapter {
  readonly mode: ModelMode = 'calibrated-knn';
  private samples: CalibratedSample[] = [];

  setSamples(samples: CalibratedSample[]): void {
    this.samples = samples;
  }

  isReady(): boolean {
    return this.samples.length > 0;
  }

  async predict(sequence: number[][]): Promise<SignPrediction[]> {
    if (this.samples.length === 0 || sequence.length === 0) return [];

    const latestVec = sequence[sequence.length - 1];
    const scoresByGloss = new Map<string, number>();

    for (const sample of this.samples) {
      const cosSim = Math.max(0, cosineSimilarity(latestVec, sample.featureVector));
      let combinedScore = cosSim;

      if (sample.sequenceFrames.length > 1 && sequence.length > 1) {
        const dtwDist = computeDtwDistance(sequence.slice(-15), sample.sequenceFrames.slice(-15));
        const dtwSim = Math.exp(-dtwDist * 2.5);
        combinedScore = 0.45 * cosSim + 0.55 * dtwSim;
      }

      const prev = scoresByGloss.get(sample.gloss) ?? 0;
      if (combinedScore > prev) {
        scoresByGloss.set(sample.gloss, combinedScore);
      }
    }

    return Array.from(scoresByGloss.entries())
      .map(([gloss, confidence]) => ({
        gloss,
        confidence: Math.min(0.99, confidence),
        isUnknown: false,
        source: 'calibrated' as const,
      }))
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 3);
  }
}

/**
 * Geometric hand-shape classifier using real 21-point MediaPipe landmarks.
 * Measures finger extension ratios relative to wrist (0) so basic static hand shapes
 * work out-of-the-box without requiring pre-trained ONNX weights.
 */
export class GeometricLandmarkClassifier {
  readonly mode: ModelMode = 'geometric-landmarks';

  predictFromFrame(frame: FrameLandmarks, history: FrameLandmarks[] = []): SignPrediction[] {
    const activeLeft =
      frame.leftHand && frame.leftHand.length === 21 && frame.leftHand[0].y <= 0.78
        ? frame.leftHand
        : undefined;
    const activeRight =
      frame.rightHand && frame.rightHand.length === 21 && frame.rightHand[0].y <= 0.78
        ? frame.rightHand
        : undefined;

    // Motion trajectory summary across recent frames
    let dy = 0;
    let xSpan = 0;
    let startY = (activeRight || activeLeft)?.[0].y ?? 0.5;
    let spreadDelta = 0;
    if (history.length >= 4) {
      const first = history[0];
      const last = history[history.length - 1];
      const fHand = first.rightHand || first.leftHand;
      const lHand = last.rightHand || last.leftHand;
      if (fHand && lHand) {
        startY = fHand[0].y;
        dy = lHand[0].y - fHand[0].y;
      }
      const xs = history
        .map((h) => (h.rightHand || h.leftHand)?.[8]?.x)
        .filter((v): v is number => v !== undefined);
      if (xs.length >= 2) {
        xSpan = Math.max(...xs) - Math.min(...xs);
      }
      if (first.leftHand && first.rightHand && last.leftHand && last.rightHand) {
        spreadDelta =
          dist2D(last.leftHand[0], last.rightHand[0]) -
          dist2D(first.leftHand[0], first.rightHand[0]);
      }
    }

    // Two-handed gestures (only when BOTH hands are actively raised in signing space)
    if (activeLeft && activeRight) {
      const lThumb = isThumbExtendedOut(activeLeft);
      const rThumb = isThumbExtendedOut(activeRight);
      const leftOpen = [
        [8, 6, 5],
        [12, 10, 9],
        [16, 14, 13],
        [20, 18, 17],
      ].filter(([t, p, m]) => isFingerExtended(activeLeft, t, p, m)).length;
      const rightOpen = [
        [8, 6, 5],
        [12, 10, 9],
        [16, 14, 13],
        [20, 18, 17],
      ].filter(([t, p, m]) => isFingerExtended(activeRight, t, p, m)).length;

      const wristDist = dist2D(activeLeft[0], activeRight[0]);
      const middleTipDist = dist2D(activeLeft[12], activeRight[12]);

      // LOVE: crossed open arms/wrists over chest
      if (leftOpen >= 3 && rightOpen >= 3 && activeLeft[0].x > activeRight[0].x + 0.04) {
        return [
          { gloss: 'LOVE', confidence: 0.87, isUnknown: false, source: 'geometric' },
          { gloss: 'NAMASTE', confidence: 0.08, isUnknown: false, source: 'geometric' },
          { gloss: 'HAPPY', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }

      // NAMASTE: both open palms pressed together at chest center
      if (leftOpen >= 3 && rightOpen >= 3 && wristDist < 0.16 && middleTipDist < 0.14) {
        return [
          { gloss: 'NAMASTE', confidence: 0.88, isUnknown: false, source: 'geometric' },
          { gloss: 'HELLO', confidence: 0.07, isUnknown: false, source: 'geometric' },
          { gloss: 'PLEASE', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }

      // HOME: both flat palms angled into roof peak overhead/upper chest
      if (
        leftOpen >= 3 &&
        rightOpen >= 3 &&
        middleTipDist < 0.15 &&
        wristDist >= 0.16 &&
        activeLeft[12].y < activeLeft[0].y - 0.04 &&
        activeRight[12].y < activeRight[0].y - 0.04
      ) {
        return [
          { gloss: 'HOME', confidence: 0.86, isUnknown: false, source: 'geometric' },
          { gloss: 'PLEASE', confidence: 0.09, isUnknown: false, source: 'geometric' },
          { gloss: 'WELCOME', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }

      // SORRY: both hands raised holding earlobes near ear height
      if (
        activeLeft[0].y < 0.48 &&
        activeRight[0].y < 0.48 &&
        wristDist > 0.22 &&
        leftOpen <= 2 &&
        rightOpen <= 2
      ) {
        return [
          { gloss: 'SORRY', confidence: 0.86, isUnknown: false, source: 'geometric' },
          { gloss: 'PAIN', confidence: 0.09, isUnknown: false, source: 'geometric' },
          { gloss: 'HELP', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }

      // Both hands open -> WELCOME / HAPPY / FIRE / PLEASE
      if (leftOpen >= 3 && rightOpen >= 3) {
        if (spreadDelta < -0.05) {
          return [
            { gloss: 'WELCOME', confidence: 0.86, isUnknown: false, source: 'geometric' },
            { gloss: 'LOVE', confidence: 0.09, isUnknown: false, source: 'geometric' },
            { gloss: 'NAMASTE', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        if (dy < -0.025 && xSpan < 0.055) {
          return [
            { gloss: 'HAPPY', confidence: 0.86, isUnknown: false, source: 'geometric' },
            { gloss: 'FIRE', confidence: 0.09, isUnknown: false, source: 'geometric' },
            { gloss: 'WELCOME', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        if (dy < -0.015 && xSpan >= 0.055) {
          return [
            { gloss: 'FIRE', confidence: 0.85, isUnknown: false, source: 'geometric' },
            { gloss: 'HAPPY', confidence: 0.1, isUnknown: false, source: 'geometric' },
            { gloss: 'HELP', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        if (dy > 0.025) {
          return [
            { gloss: 'PLEASE', confidence: 0.86, isUnknown: false, source: 'geometric' },
            { gloss: 'THANK_YOU', confidence: 0.09, isUnknown: false, source: 'geometric' },
            { gloss: 'WELCOME', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        return [
          { gloss: 'PLEASE', confidence: 0.82, isUnknown: false, source: 'geometric' },
          { gloss: 'WELCOME', confidence: 0.12, isUnknown: false, source: 'geometric' },
          { gloss: 'HAPPY', confidence: 0.06, isUnknown: false, source: 'geometric' },
        ];
      }

      // Both fists -> ACCIDENT
      if (leftOpen === 0 && rightOpen === 0) {
        return [
          { gloss: 'ACCIDENT', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'PAIN', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'HELP', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }

      // Both index fingers extended -> PAIN
      if (leftOpen === 1 && rightOpen === 1) {
        return [
          { gloss: 'PAIN', confidence: 0.86, isUnknown: false, source: 'geometric' },
          { gloss: 'ACCIDENT', confidence: 0.09, isUnknown: false, source: 'geometric' },
          { gloss: 'HELP', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }

      // One hand open + one hand fist (thumb up) -> HELP / STOP
      if ((leftOpen >= 3 && rightOpen <= 1) || (rightOpen >= 3 && leftOpen <= 1)) {
        if (lThumb || rThumb) {
          return [
            { gloss: 'HELP', confidence: 0.86, isUnknown: false, source: 'geometric' },
            { gloss: 'STOP', confidence: 0.09, isUnknown: false, source: 'geometric' },
            { gloss: 'DOCTOR', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        return [
          { gloss: 'STOP', confidence: 0.83, isUnknown: false, source: 'geometric' },
          { gloss: 'HELP', confidence: 0.11, isUnknown: false, source: 'geometric' },
          { gloss: 'PLEASE', confidence: 0.06, isUnknown: false, source: 'geometric' },
        ];
      }

      // One open + index&middle (2) -> DOCTOR pulse tap
      if ((leftOpen >= 3 && rightOpen === 2) || (rightOpen >= 3 && leftOpen === 2)) {
        return [
          { gloss: 'DOCTOR', confidence: 0.86, isUnknown: false, source: 'geometric' },
          { gloss: 'NAME', confidence: 0.09, isUnknown: false, source: 'geometric' },
          { gloss: 'STOP', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }

      // Two-finger taps -> NAME / DOCTOR / PAIN
      if (leftOpen === 2 && rightOpen === 2) {
        return [
          { gloss: 'NAME', confidence: 0.84, isUnknown: false, source: 'geometric' },
          { gloss: 'DOCTOR', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'PAIN', confidence: 0.06, isUnknown: false, source: 'geometric' },
        ];
      }

      return [
        { gloss: 'PAIN', confidence: 0.78, isUnknown: false, source: 'geometric' },
        { gloss: 'HELP', confidence: 0.14, isUnknown: false, source: 'geometric' },
        { gloss: 'DOCTOR', confidence: 0.08, isUnknown: false, source: 'geometric' },
      ];
    }

    const primary = selectActiveSigningHand(frame);
    if (!primary) {
      return [
        { gloss: 'UNKNOWN', confidence: 0.35, isUnknown: true, source: 'geometric' },
      ];
    }

    const thumb = isThumbExtendedOut(primary);
    const index = isFingerExtended(primary, 8, 6, 5);
    const middle = isFingerExtended(primary, 12, 10, 9);
    const ring = isFingerExtended(primary, 16, 14, 13);
    const pinky = isFingerExtended(primary, 20, 18, 17);
    const wristY = primary[0].y;

    const thumbIndexDist = dist2D(primary[4], primary[8]);
    const palmSize = dist3D(primary[9], primary[0]) || 0.1;
    const isPinching = thumbIndexDist < palmSize * 0.42;
    const indexMiddleDist = dist2D(primary[8], primary[12]);

    // 1. O / PLEASE (thumb+index pinched, middle+ring+pinky extended)
    if (isPinching && middle && ring && pinky) {
      return [
        { gloss: 'PLEASE', confidence: 0.84, isUnknown: false, source: 'geometric' },
        { gloss: 'THANK_YOU', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'GOODBYE', confidence: 0.06, isUnknown: false, source: 'geometric' },
      ];
    }

    // 2. FOOD (flattened O pinch near mouth/upper chest)
    if (isPinching && !middle && !ring && !pinky && wristY < 0.65) {
      return [
        { gloss: 'FOOD', confidence: 0.85, isUnknown: false, source: 'geometric' },
        { gloss: 'NO', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'WATER', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 3. CALL (thumb + pinky extended near ear/cheek)
    if (thumb && !index && !middle && !ring && pinky) {
      return [
        { gloss: 'CALL', confidence: 0.85, isUnknown: false, source: 'geometric' },
        { gloss: 'HELLO', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'HELP', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 6. Open palm (all 5 fingers) -> GOOD_MORNING / SLEEP / HELLO / GOODBYE / THANK_YOU
    if (thumb && index && middle && ring && pinky) {
      if (startY > 0.56 && dy < -0.05) {
        return [
          { gloss: 'GOOD_MORNING', confidence: 0.87, isUnknown: false, source: 'geometric' },
          { gloss: 'HELLO', confidence: 0.08, isUnknown: false, source: 'geometric' },
          { gloss: 'GOODBYE', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (startY < 0.42 && dy > 0.04) {
        return [
          { gloss: 'SLEEP', confidence: 0.86, isUnknown: false, source: 'geometric' },
          { gloss: 'THANK_YOU', confidence: 0.09, isUnknown: false, source: 'geometric' },
          { gloss: 'HELLO', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (xSpan >= 0.045 && wristY >= 0.4 && wristY <= 0.68) {
        return [
          { gloss: 'GOODBYE', confidence: 0.86, isUnknown: false, source: 'geometric' },
          { gloss: 'HELLO', confidence: 0.09, isUnknown: false, source: 'geometric' },
          { gloss: 'WELCOME', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (wristY < 0.5) {
        return [
          { gloss: 'HELLO', confidence: 0.88, isUnknown: false, source: 'geometric' },
          { gloss: 'GOODBYE', confidence: 0.08, isUnknown: false, source: 'geometric' },
          { gloss: 'THANK_YOU', confidence: 0.04, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: 'THANK_YOU', confidence: 0.84, isUnknown: false, source: 'geometric' },
        { gloss: 'HELLO', confidence: 0.11, isUnknown: false, source: 'geometric' },
        { gloss: 'PLEASE', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 7. 4 fingers open (thumb tucked) -> GOOD_NIGHT / EXCUSE_ME / HUNGRY / THANK_YOU / PLEASE
    if (!thumb && index && middle && ring && pinky) {
      if (startY > 0.56 && dy < -0.04 && wristY < 0.48) {
        return [
          { gloss: 'GOOD_NIGHT', confidence: 0.86, isUnknown: false, source: 'geometric' },
          { gloss: 'EXCUSE_ME', confidence: 0.09, isUnknown: false, source: 'geometric' },
          { gloss: 'THANK_YOU', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (dy < -0.03 && startY >= 0.48 && wristY < 0.54) {
        return [
          { gloss: 'EXCUSE_ME', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'THANK_YOU', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'GOOD_NIGHT', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (dy > 0.04 && startY >= 0.44 && startY < 0.62) {
        return [
          { gloss: 'HUNGRY', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'THANK_YOU', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'PLEASE', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (dy > 0.02 && startY < 0.52) {
        return [
          { gloss: 'THANK_YOU', confidence: 0.86, isUnknown: false, source: 'geometric' },
          { gloss: 'PLEASE', confidence: 0.09, isUnknown: false, source: 'geometric' },
          { gloss: 'EXCUSE_ME', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: 'PLEASE', confidence: 0.85, isUnknown: false, source: 'geometric' },
        { gloss: 'THANK_YOU', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'HELLO', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 8. 3 fingers (index, middle, ring) OR C-cup near chest/mouth -> WATER
    if (
      (index && middle && ring && !pinky) ||
      (thumb && !index && !middle && !pinky && thumbIndexDist >= palmSize * 0.42 && thumbIndexDist < palmSize * 1.15 && wristY < 0.6)
    ) {
      return [
        { gloss: 'WATER', confidence: 0.87, isUnknown: false, source: 'geometric' },
        { gloss: 'PLEASE', confidence: 0.09, isUnknown: false, source: 'geometric' },
        { gloss: 'FOOD', confidence: 0.04, isUnknown: false, source: 'geometric' },
      ];
    }

    // 9. 2 fingers (index + middle) -> HOSPITAL (together) / NAME / NO
    if (index && middle && !ring && !pinky) {
      if (indexMiddleDist < palmSize * 0.44 && wristY >= 0.48 && wristY <= 0.68) {
        return [
          { gloss: 'HOSPITAL', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'DOCTOR', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'NAME', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (indexMiddleDist < palmSize * 0.44) {
        return [
          { gloss: 'NAME', confidence: 0.84, isUnknown: false, source: 'geometric' },
          { gloss: 'HOSPITAL', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'NO', confidence: 0.06, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: 'NO', confidence: 0.85, isUnknown: false, source: 'geometric' },
        { gloss: 'NAME', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'HOSPITAL', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 10. 1 finger (index only) -> NO (wagging upright) or UNKNOWN (only 28 essential signs enabled)
    if (!thumb && index && !middle && !ring && !pinky) {
      const dx = Math.abs(primary[8].x - primary[5].x);
      const dyFinger = Math.abs(primary[8].y - primary[5].y);
      if (xSpan > 0.035 && dyFinger > dx * 1.15) {
        return [
          { gloss: 'NO', confidence: 0.86, isUnknown: false, source: 'geometric' },
          { gloss: 'STOP', confidence: 0.09, isUnknown: false, source: 'geometric' },
          { gloss: 'HELP', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: 'UNKNOWN', confidence: 0.36, isUnknown: true, source: 'geometric' },
        { gloss: 'NO', confidence: 0.25, isUnknown: false, source: 'geometric' },
      ];
    }

    // 11. Thumbs Up (YES) / Thumbs Down (NO)
    if (thumb && !index && !middle && !ring && !pinky) {
      const thumbTipY = primary[4].y;
      const thumbMcpY = primary[2].y;
      if (thumbTipY < thumbMcpY - 0.035) {
        return [
          { gloss: 'YES', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'HAPPY', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'HELP', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (thumbTipY > thumbMcpY + 0.035) {
        return [
          { gloss: 'NO', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'SORRY', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'PAIN', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
    }

    // 12. Closed fist -> SORRY / YES
    if (!index && !middle && !ring && !pinky) {
      if (wristY > 0.6) {
        return [
          { gloss: 'SORRY', confidence: 0.83, isUnknown: false, source: 'geometric' },
          { gloss: 'YES', confidence: 0.12, isUnknown: false, source: 'geometric' },
          { gloss: 'PAIN', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: 'YES', confidence: 0.84, isUnknown: false, source: 'geometric' },
        { gloss: 'SORRY', confidence: 0.11, isUnknown: false, source: 'geometric' },
        { gloss: 'FOOD', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    return [
      { gloss: 'UNKNOWN', confidence: 0.38, isUnknown: true, source: 'geometric' },
      { gloss: 'FOOD', confidence: 0.25, isUnknown: false, source: 'geometric' },
      { gloss: 'PLEASE', confidence: 0.2, isUnknown: false, source: 'geometric' },
    ];
  }
}

export interface PipelineConfig {
  confidenceThreshold: number;
  unknownThreshold: number;
  duplicateCooldownMs: number;
  mode?: 'words' | 'isl-alphabets' | 'isl-numbers';
  signLanguage?: SignLanguageMode;
}

/**
 * Stateful real-time ISL recognition pipeline:
 * handles temporal buffering, sign boundary detection, duplicate prevention, and confidence gating.
 */
export class RecognitionPipeline {
  private islOnnxClassifier = new OnnxSignClassifier();
  private calibratedClassifier = new PersonalizedKnnClassifier();
  private geometricClassifier = new GeometricLandmarkClassifier();
  private frameBuffer: number[][] = [];
  private frameHistory: FrameLandmarks[] = [];
  private indexTipTrail: LandmarkPoint[] = [];
  private pinkyTipTrail: LandmarkPoint[] = [];
  private prevFeatureVec: number[] | null = null;
  private lastAcceptedGloss: string | null = null;
  private lastAcceptedTime = 0;
  private voteWindow: string[] = [];
  private islChecked = false;

  setSignLanguage(_mode: SignLanguageMode): void {
    // Strictly Indian Sign Language (ISL)
  }

  private getActiveOnnxClassifier(): OnnxSignClassifier {
    return this.islOnnxClassifier;
  }

  async init(_signLanguage: SignLanguageMode = 'isl'): Promise<void> {
    if (!this.islChecked) {
      this.islChecked = true;
      await this.islOnnxClassifier.load(
        '/models/isl_sign_classifier.onnx',
        '/models/isl_model_metadata.json'
      );
    }
  }

  updateCalibratedSamples(samples: CalibratedSample[]): void {
    this.calibratedClassifier.setSamples(samples);
  }

  getActiveModelMode(): ModelMode {
    if (this.getActiveOnnxClassifier().isReady()) return 'onnx';
    if (this.calibratedClassifier.isReady()) return 'calibrated-knn';
    return 'geometric-landmarks';
  }

  async processFrame(
    frame: FrameLandmarks | null,
    fps: number,
    config: PipelineConfig
  ): Promise<RecognitionResult> {
    const start = performance.now();
    if (config.signLanguage) {
      this.setSignLanguage(config.signLanguage);
    }

    if (!frame || frame.handedness.length === 0) {
      this.frameBuffer = [];
      this.frameHistory = [];
      this.indexTipTrail = [];
      this.pinkyTipTrail = [];
      this.prevFeatureVec = null;
      this.voteWindow = [];
      return {
        status: 'waiting_for_hands',
        topPredictions: [],
        acceptedGloss: null,
        detectedHands: 0,
        handedness: [],
        latencyMs: Math.round(performance.now() - start),
        fps,
        modelAvailable: this.getActiveModelMode() !== 'unavailable',
        modelMode: this.getActiveModelMode(),
        message: 'Show one or both hands clearly in front of the camera.',
      };
    }

    const primaryHand = frame.rightHand || frame.leftHand;
    if (primaryHand && primaryHand.length === 21) {
      this.indexTipTrail.push(primaryHand[8]);
      this.pinkyTipTrail.push(primaryHand[20]);
      if (this.indexTipTrail.length > 20) this.indexTipTrail.shift();
      if (this.pinkyTipTrail.length > 20) this.pinkyTipTrail.shift();
    }

    const vec = extractFrameFeatureVector(frame);
    const motion = computeMotionEnergy(this.prevFeatureVec, vec);
    this.prevFeatureVec = vec;

    this.frameBuffer.push(vec);
    if (this.frameBuffer.length > 24) {
      this.frameBuffer.shift();
    }
    this.frameHistory.push(frame);
    if (this.frameHistory.length > 14) {
      this.frameHistory.shift();
    }

    // Reject high-speed transition spikes while allowing dynamic ISL gestures (e.g., HELLO, THANK_YOU, J)
    if (motion > 0.25) {
      this.voteWindow = [];
      return {
        status: 'detecting',
        topPredictions: [],
        acceptedGloss: null,
        detectedHands: frame.handedness.length,
        handedness: frame.handedness,
        latencyMs: Math.round(performance.now() - start),
        fps,
        modelAvailable: this.getActiveModelMode() !== 'unavailable',
        modelMode: this.getActiveModelMode(),
        faceExpression: frame.faceExpression,
        message: 'Moving rapidly between signs — hold or complete gesture cleanly to accept.',
      };
    }

    const activeMode = this.getActiveModelMode();
    if (activeMode === 'unavailable') {
      return {
        status: 'detecting',
        topPredictions: [],
        acceptedGloss: null,
        detectedHands: frame.handedness.length,
        handedness: frame.handedness,
        latencyMs: Math.round(performance.now() - start),
        fps,
        modelAvailable: false,
        modelMode: 'unavailable',
        message:
          'Hand landmarks active. No trained ONNX weights or personal calibration samples loaded yet.',
      };
    }

    if (this.frameBuffer.length < 3) {
      return {
        status: 'processing',
        topPredictions: [],
        acceptedGloss: null,
        detectedHands: frame.handedness.length,
        handedness: frame.handedness,
        latencyMs: Math.round(performance.now() - start),
        fps,
        modelAvailable: true,
        modelMode: activeMode,
        message: 'Buffering landmark sequence...',
      };
    }

    let predictions: SignPrediction[];
    const useIslAlphabets = config.mode === 'isl-alphabets';
    const useIslNumbers = config.mode === 'isl-numbers';

    if (useIslAlphabets) {
      predictions = predictIslAlphabetFromFrame(frame, {
        indexTips: this.indexTipTrail,
        pinkyTips: this.pinkyTipTrail,
      });
    } else if (useIslNumbers) {
      predictions = predictNumberFromFrame(frame);
    } else if (activeMode === 'onnx') {
      const onnxPreds = await this.getActiveOnnxClassifier().predict(this.frameBuffer);
      const geometricPreds = this.geometricClassifier.predictFromFrame(frame, this.frameHistory);
      if (this.calibratedClassifier.isReady()) {
        const calPreds = await this.calibratedClassifier.predict(this.frameBuffer);
        const topCal = calPreds[0];
        predictions =
          topCal && topCal.confidence >= Math.max(config.confidenceThreshold, 0.82)
            ? calPreds
            : onnxPreds;
      } else if (
        geometricPreds[0] &&
        !geometricPreds[0].isUnknown &&
        geometricPreds[0].confidence >= 0.82 &&
        (!onnxPreds[0] || onnxPreds[0].confidence < 0.88)
      ) {
        predictions = geometricPreds;
      } else {
        predictions = onnxPreds;
      }
    } else if (activeMode === 'calibrated-knn') {
      const calibratedPreds = await this.calibratedClassifier.predict(this.frameBuffer);
      const geometricPreds = this.geometricClassifier.predictFromFrame(frame, this.frameHistory);
      const topCal = calibratedPreds[0];
      predictions =
        topCal && topCal.confidence >= Math.max(config.confidenceThreshold, 0.78)
          ? calibratedPreds
          : geometricPreds;
    } else {
      predictions = filterToEssential28(this.geometricClassifier.predictFromFrame(frame, this.frameHistory));
    }

    const latencyMs = Math.round(performance.now() - start);
    const top = predictions[0];

    if (!top || top.isUnknown || top.confidence < config.unknownThreshold) {
      this.voteWindow = [];
      return {
        status: 'unknown_sign',
        topPredictions: predictions,
        acceptedGloss: null,
        detectedHands: frame.handedness.length,
        handedness: frame.handedness,
        latencyMs,
        fps,
        modelAvailable: true,
        modelMode: activeMode,
        message: useIslAlphabets
          ? 'Show one or both hands clearly in front of the camera for Indian Sign Language (ISLRTC A–Z) alphabets.'
          : useIslNumbers
            ? 'Show one clear handshape in front of the camera for ISL numbers 1–10 (or 0).'
            : 'Unknown or unsupported ISL sign. Please repeat or select manually.',
      };
    }

    if (top.confidence < config.confidenceThreshold) {
      this.voteWindow = [];
      return {
        status: 'low_confidence',
        topPredictions: predictions,
        acceptedGloss: null,
        detectedHands: frame.handedness.length,
        handedness: frame.handedness,
        latencyMs,
        fps,
        modelAvailable: true,
        modelMode: activeMode,
        message: 'Uncertain prediction — please repeat the sign or choose from top 3.',
      };
    }

    // Majority-vote sliding window (accept when >= 4 of last 6 frames agree, tolerant of 1-frame flicker)
    this.voteWindow.push(top.gloss);
    if (this.voteWindow.length > 6) {
      this.voteWindow.shift();
    }
    const votes = this.voteWindow.filter((g) => g === top.gloss).length;

    const REQUIRED_VOTES = 4;
    const INTER_SIGN_COOLDOWN_MS = 950;
    const now = Date.now();
    let acceptedGloss: string | null = null;
    const status: RecognitionStatus = 'recognized';

    const sameSignCooling =
      this.lastAcceptedGloss === top.gloss &&
      now - this.lastAcceptedTime < config.duplicateCooldownMs;
    const interSignCooling = now - this.lastAcceptedTime < INTER_SIGN_COOLDOWN_MS;

    if (votes >= REQUIRED_VOTES && !sameSignCooling && !interSignCooling) {
      acceptedGloss = top.gloss;
      this.lastAcceptedGloss = top.gloss;
      this.lastAcceptedTime = now;
      this.voteWindow = [];
    }

    return {
      status,
      topPredictions: predictions,
      acceptedGloss,
      detectedHands: frame.handedness.length,
      handedness: frame.handedness,
      latencyMs,
      fps,
      modelAvailable: true,
      modelMode: activeMode,
      faceExpression: frame.faceExpression,
    };
  }

  reset(): void {
    this.frameBuffer = [];
    this.indexTipTrail = [];
    this.pinkyTipTrail = [];
    this.prevFeatureVec = null;
    this.lastAcceptedGloss = null;
    this.lastAcceptedTime = 0;
    this.voteWindow = [];
  }
}

export const recognitionPipeline = new RecognitionPipeline();
