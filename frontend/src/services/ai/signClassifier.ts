import * as ort from 'onnxruntime-web';
import type {
  BodyPostureSignals,
  CalibratedSample,
  FaceExpressionSignals,
  FrameLandmarks,
  HeadMovementLabel,
  HeadMovementSignals,
  LandmarkPoint,
  ModelMode,
  MotionDirectionLabel,
  MotionSignals,
  NonManualGrammarContext,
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

export const VOLUME_2_50_GLOSSES = new Set<string>([
  'BROTHER', 'SISTER', 'TEACHER', 'STUDENT', 'CHILD', 'PEOPLE',
  'TODAY', 'TOMORROW', 'YESTERDAY', 'NIGHT', 'TIME', 'LATE',
  'WHY', 'WHEN', 'HOW_MANY', 'I', 'YOU', 'WE',
  'STAND', 'WALK', 'RUN', 'READ', 'WRITE', 'LISTEN',
  'SEE', 'SPEAK', 'LEARN', 'GIVE', 'TAKE', 'OPEN',
  'CLOSE', 'BIG', 'SMALL', 'HOT', 'COLD', 'BAD',
  'TEA', 'MILK', 'FRUIT', 'BUY', 'KEY', 'CLOTHES',
  'BUS', 'TRAIN', 'AIRPLANE', 'ROAD', 'LEFT', 'RIGHT',
  'TIRED', 'ANGRY',
]);

export const ESSENTIAL_ISL_GLOSSES = new Set<string>([
  ...ESSENTIAL_28_GLOSSES,
  ...VOLUME_2_50_GLOSSES,
]);

function filterToEssentialIsl(preds: SignPrediction[]): SignPrediction[] {
  const filtered = preds.filter(
    (p) => p.isUnknown || ESSENTIAL_ISL_GLOSSES.has(p.gloss.toUpperCase())
  );
  if (filtered.length === 0) {
    return [{ gloss: 'UNKNOWN', confidence: 0.35, isUnknown: true, source: preds[0]?.source ?? 'onnx' }];
  }
  return filtered.slice(0, 3);
}

interface TrajectoryDetails extends MotionSignals {
  startY: number;
  reversalsX: number;
  reversalsY: number;
  curlDelta: number;
}

export function analyzeMotionTrajectory(history: FrameLandmarks[], speed = 0): TrajectoryDetails {
  if (history.length < 3) {
    const curHand = history[history.length - 1]?.rightHand || history[history.length - 1]?.leftHand;
    return {
      speed,
      dx: 0,
      dy: 0,
      xSpan: 0,
      ySpan: 0,
      spreadDelta: 0,
      direction: 'static',
      isDynamic: false,
      startY: curHand?.[0]?.y ?? 0.5,
      reversalsX: 0,
      reversalsY: 0,
      curlDelta: 0,
    };
  }

  const first = history[0];
  const last = history[history.length - 1];
  const fHand = first.rightHand || first.leftHand;
  const lHand = last.rightHand || last.leftHand;
  const startY = fHand?.[0]?.y ?? 0.5;
  const dx = fHand && lHand ? lHand[0].x - fHand[0].x : 0;
  const dy = fHand && lHand ? lHand[0].y - fHand[0].y : 0;

  const xs = history
    .map((h) => (h.rightHand || h.leftHand)?.[8]?.x ?? (h.rightHand || h.leftHand)?.[0]?.x)
    .filter((v): v is number => v !== undefined);
  const ys = history
    .map((h) => (h.rightHand || h.leftHand)?.[8]?.y ?? (h.rightHand || h.leftHand)?.[0]?.y)
    .filter((v): v is number => v !== undefined);

  const xSpan = xs.length >= 2 ? Math.max(...xs) - Math.min(...xs) : 0;
  const ySpan = ys.length >= 2 ? Math.max(...ys) - Math.min(...ys) : 0;

  let reversalsX = 0;
  let lastDirX = 0;
  for (let i = 1; i < xs.length; i++) {
    const d = xs[i] - xs[i - 1];
    if (Math.abs(d) > 0.008) {
      const sign = d > 0 ? 1 : -1;
      if (lastDirX !== 0 && sign !== lastDirX) reversalsX++;
      lastDirX = sign;
    }
  }

  let reversalsY = 0;
  let lastDirY = 0;
  for (let i = 1; i < ys.length; i++) {
    const d = ys[i] - ys[i - 1];
    if (Math.abs(d) > 0.008) {
      const sign = d > 0 ? 1 : -1;
      if (lastDirY !== 0 && sign !== lastDirY) reversalsY++;
      lastDirY = sign;
    }
  }

  let spreadDelta = 0;
  if (first.leftHand && first.rightHand && last.leftHand && last.rightHand) {
    spreadDelta =
      dist2D(last.leftHand[0], last.rightHand[0]) -
      dist2D(first.leftHand[0], first.rightHand[0]);
  }

  let curlDelta = 0;
  if (fHand && lHand && fHand.length === 21 && lHand.length === 21) {
    const avgOpen = (h: LandmarkPoint[]) =>
      [
        [8, 6, 5],
        [12, 10, 9],
        [16, 14, 13],
        [20, 18, 17],
      ].filter(([t, p, m]) => isFingerExtended(h, t, p, m)).length / 4;
    curlDelta = avgOpen(fHand) - avgOpen(lHand); // positive = closing fingers, negative = opening fingers
  }

  const netDist = Math.hypot(dx, dy);
  const isCircular =
    xSpan > 0.035 &&
    ySpan > 0.035 &&
    (reversalsX >= 1 || reversalsY >= 1) &&
    netDist < Math.max(xSpan, ySpan) * 0.85;

  let direction: MotionDirectionLabel = 'static';
  if (spreadDelta > 0.05) {
    direction = 'opening';
  } else if (spreadDelta < -0.05) {
    direction = 'closing';
  } else if (reversalsX >= 2 && xSpan > 0.04) {
    direction = 'wave';
  } else if (isCircular) {
    direction = 'circular';
  } else if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 0.04) {
    direction = dx < 0 ? 'left' : 'right';
  } else if (Math.abs(dy) > 0.035) {
    direction = dy < 0 ? 'upward' : 'downward';
  }

  const isDynamic =
    direction !== 'static' ||
    xSpan > 0.045 ||
    ySpan > 0.045 ||
    Math.abs(spreadDelta) > 0.045 ||
    reversalsY >= 2 ||
    Math.abs(curlDelta) > 0.35;

  return {
    speed,
    dx,
    dy,
    xSpan,
    ySpan,
    spreadDelta,
    direction,
    isDynamic,
    startY,
    reversalsX,
    reversalsY,
    curlDelta,
  };
}

export function inferHeadMovement(
  frame: FrameLandmarks,
  history: FrameLandmarks[]
): HeadMovementSignals {
  if (frame.headMovement) {
    return frame.headMovement;
  }

  const samples = history
    .map((h) => h.pose)
    .filter((p): p is LandmarkPoint[] => Boolean(p && p.length > 8))
    .map((pose) => {
      const nose = pose[0];
      const lEar = pose[7];
      const rEar = pose[8];
      const earMidX = (lEar.x + rEar.x) / 2;
      const earMidY = (lEar.y + rEar.y) / 2;
      const span = Math.max(0.04, Math.abs(rEar.x - lEar.x));
      return {
        pitch: (nose.y - earMidY) / span,
        yaw: (nose.x - earMidX) / span,
        roll: Math.atan2(rEar.y - lEar.y, rEar.x - lEar.x),
      };
    });

  if (samples.length === 0) {
    return { pitch: 0, yaw: 0, roll: 0, label: 'steady' };
  }

  const latest = samples[samples.length - 1];
  let label: HeadMovementLabel = 'steady';
  if (samples.length >= 4) {
    const pitches = samples.map((s) => s.pitch);
    const yaws = samples.map((s) => s.yaw);
    const pitchRange = Math.max(...pitches) - Math.min(...pitches);
    const yawRange = Math.max(...yaws) - Math.min(...yaws);

    if (yawRange > 0.14 && yawRange > pitchRange * 1.15) {
      label = 'shaking';
    } else if (pitchRange > 0.11 && pitchRange >= yawRange) {
      label = 'nodding';
    } else if (Math.abs(latest.roll) > 0.18) {
      label = 'tilted';
    }
  } else if (Math.abs(latest.roll) > 0.18) {
    label = 'tilted';
  }

  return { pitch: latest.pitch, yaw: latest.yaw, roll: latest.roll, label };
}

export function inferBodyPosture(frame: FrameLandmarks): BodyPostureSignals {
  if (frame.bodyPosture) {
    return frame.bodyPosture;
  }
  const pose = frame.pose;
  if (!pose || pose.length <= 12 || !pose[0] || !pose[11] || !pose[12]) {
    return { shoulderTilt: 0, shoulderDrop: 0, forwardLean: 0, label: 'upright' };
  }
  const nose = pose[0];
  const lShoulder = pose[11];
  const rShoulder = pose[12];
  const shoulderMidY = (lShoulder.y + rShoulder.y) / 2;
  const shoulderWidth = Math.max(0.08, Math.abs(lShoulder.x - rShoulder.x));
  const shoulderTilt = (lShoulder.y - rShoulder.y) / shoulderWidth;
  const neckGap = (shoulderMidY - nose.y) / shoulderWidth;
  const forwardLean =
    nose.z !== undefined && lShoulder.z !== undefined ? lShoulder.z - nose.z : 0;

  let label: BodyPostureSignals['label'] = 'upright';
  if (neckGap < 0.36 || shoulderMidY > 0.72) {
    label = 'slumped';
  } else if (neckGap < 0.44 && Math.abs(shoulderTilt) > 0.15) {
    label = 'tense';
  } else if (forwardLean > 0.22) {
    label = 'leaning_forward';
  }

  return { shoulderTilt, shoulderDrop: 0, forwardLean, label };
}

export function buildNonManualGrammar(
  faceExpression: FaceExpressionSignals | undefined,
  headMovement: HeadMovementSignals,
  bodyPosture: BodyPostureSignals
): NonManualGrammarContext {
  const expr = faceExpression?.label ?? 'neutral';
  const isQuestion = expr === 'question' || (faceExpression?.browRaise ?? 0) > 0.34;
  const isNegated = headMovement.label === 'shaking';
  const isAffirmative =
    headMovement.label === 'nodding' || expr === 'affirmative';
  const isUrgent =
    expr === 'concern' ||
    expr === 'angry' ||
    expr === 'surprised' ||
    bodyPosture.label === 'tense';

  return {
    expression: expr,
    headMovement: headMovement.label,
    bodyPosture: bodyPosture.label,
    isQuestion,
    isNegated,
    isAffirmative,
    isUrgent,
  };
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
    return filterToEssentialIsl(ranked);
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

    const traj = analyzeMotionTrajectory(history);
    const dxMove = traj.dx;
    const dy = traj.dy;
    const xSpan = traj.xSpan;
    const startY = traj.startY;
    const spreadDelta = traj.spreadDelta;
    const head = inferHeadMovement(frame, history);
    const posture = inferBodyPosture(frame);
    const exprLabel = frame.faceExpression?.label ?? 'neutral';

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

      // ANGRY: angry expression or tense posture + upward curved/spread hands
      if (
        (exprLabel === 'angry' || posture.label === 'tense') &&
        leftOpen >= 2 &&
        rightOpen >= 2 &&
        dy < -0.02
      ) {
        return [
          { gloss: 'ANGRY', confidence: 0.88, isUnknown: false, source: 'geometric' },
          { gloss: 'FIRE', confidence: 0.08, isUnknown: false, source: 'geometric' },
          { gloss: 'STOP', confidence: 0.04, isUnknown: false, source: 'geometric' },
        ];
      }

      // TIRED: slumped posture or hands slumping downward from upper chest
      if (
        posture.label === 'slumped' &&
        leftOpen >= 3 &&
        rightOpen >= 3 &&
        dy >= 0.015
      ) {
        return [
          { gloss: 'TIRED', confidence: 0.87, isUnknown: false, source: 'geometric' },
          { gloss: 'TODAY', confidence: 0.08, isUnknown: false, source: 'geometric' },
          { gloss: 'PLEASE', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }

      // HOW_MANY: both hands flicking from closed/curled into spread open fingers (often with question brow)
      if (
        traj.curlDelta < -0.25 &&
        leftOpen >= 3 &&
        rightOpen >= 3
      ) {
        return [
          { gloss: 'HOW_MANY', confidence: 0.87, isUnknown: false, source: 'geometric' },
          { gloss: 'OPEN', confidence: 0.08, isUnknown: false, source: 'geometric' },
          { gloss: 'WELCOME', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }

      // TAKE: both hands pulling inward and closing into fists
      if (
        spreadDelta < -0.04 &&
        traj.curlDelta > 0.22 &&
        leftOpen <= 2 &&
        rightOpen <= 2
      ) {
        return [
          { gloss: 'TAKE', confidence: 0.86, isUnknown: false, source: 'geometric' },
          { gloss: 'COLD', confidence: 0.09, isUnknown: false, source: 'geometric' },
          { gloss: 'ACCIDENT', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }

      // SORRY: both hands raised holding earlobes near ear height (or head tilted + concern)
      if (
        activeLeft[0].y < 0.48 &&
        activeRight[0].y < 0.48 &&
        wristDist > 0.22 &&
        leftOpen <= 2 &&
        rightOpen <= 2
      ) {
        return [
          { gloss: 'SORRY', confidence: exprLabel === 'concern' || head.label === 'tilted' ? 0.9 : 0.86, isUnknown: false, source: 'geometric' },
          { gloss: 'PAIN', confidence: 0.06, isUnknown: false, source: 'geometric' },
          { gloss: 'HELP', confidence: 0.04, isUnknown: false, source: 'geometric' },
        ];
      }

      // Both hands open -> WELCOME / HAPPY / FIRE / OPEN / CLOSE / BIG / SMALL / TODAY / GIVE / WALK / CLOTHES / TIRED / PLEASE
      if (leftOpen >= 3 && rightOpen >= 3) {
        if (spreadDelta > 0.05) {
          return [
            { gloss: 'OPEN', confidence: 0.85, isUnknown: false, source: 'geometric' },
            { gloss: 'BIG', confidence: 0.1, isUnknown: false, source: 'geometric' },
            { gloss: 'WELCOME', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        if (spreadDelta < -0.05 && wristDist < 0.24) {
          return [
            { gloss: 'CLOSE', confidence: 0.85, isUnknown: false, source: 'geometric' },
            { gloss: 'SMALL', confidence: 0.1, isUnknown: false, source: 'geometric' },
            { gloss: 'WELCOME', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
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
            { gloss: 'ANGRY', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        if (dy < -0.015 && xSpan >= 0.055) {
          return [
            { gloss: 'FIRE', confidence: 0.85, isUnknown: false, source: 'geometric' },
            { gloss: 'HAPPY', confidence: 0.1, isUnknown: false, source: 'geometric' },
            { gloss: 'HELP', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        if (dy > 0.03 && startY < 0.5) {
          return [
            { gloss: 'TODAY', confidence: 0.85, isUnknown: false, source: 'geometric' },
            { gloss: 'TIRED', confidence: 0.1, isUnknown: false, source: 'geometric' },
            { gloss: 'CLOTHES', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        if (dy > 0.025) {
          return [
            { gloss: 'PLEASE', confidence: 0.86, isUnknown: false, source: 'geometric' },
            { gloss: 'THANK_YOU', confidence: 0.09, isUnknown: false, source: 'geometric' },
            { gloss: 'GIVE', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        if (wristDist > 0.42) {
          return [
            { gloss: 'BIG', confidence: 0.84, isUnknown: false, source: 'geometric' },
            { gloss: 'OPEN', confidence: 0.1, isUnknown: false, source: 'geometric' },
            { gloss: 'WELCOME', confidence: 0.06, isUnknown: false, source: 'geometric' },
          ];
        }
        return [
          { gloss: 'PLEASE', confidence: 0.82, isUnknown: false, source: 'geometric' },
          { gloss: 'GIVE', confidence: 0.12, isUnknown: false, source: 'geometric' },
          { gloss: 'WALK', confidence: 0.06, isUnknown: false, source: 'geometric' },
        ];
      }

      // Both fists -> ACCIDENT / COLD / BUS / RUN / HOW_MANY / TAKE
      if (leftOpen === 0 && rightOpen === 0) {
        if (wristDist < 0.22) {
          return [
            { gloss: 'ACCIDENT', confidence: 0.85, isUnknown: false, source: 'geometric' },
            { gloss: 'COLD', confidence: 0.1, isUnknown: false, source: 'geometric' },
            { gloss: 'PAIN', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        if (activeLeft[0].y < 0.5 && activeRight[0].y < 0.5) {
          return [
            { gloss: 'COLD', confidence: 0.84, isUnknown: false, source: 'geometric' },
            { gloss: 'BUS', confidence: 0.1, isUnknown: false, source: 'geometric' },
            { gloss: 'RUN', confidence: 0.06, isUnknown: false, source: 'geometric' },
          ];
        }
        return [
          { gloss: 'BUS', confidence: 0.84, isUnknown: false, source: 'geometric' },
          { gloss: 'RUN', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'ACCIDENT', confidence: 0.06, isUnknown: false, source: 'geometric' },
        ];
      }

      // Both index fingers extended -> BROTHER (pointing inward horizontally) / WHEN / PAIN
      if (leftOpen === 1 && rightOpen === 1) {
        const idxHoriz =
          Math.abs(activeRight[8].x - activeRight[5].x) >
          Math.abs(activeRight[8].y - activeRight[5].y) * 1.15;
        if (idxHoriz && dist2D(activeLeft[8], activeRight[8]) < 0.14) {
          return [
            { gloss: 'BROTHER', confidence: 0.85, isUnknown: false, source: 'geometric' },
            { gloss: 'SISTER', confidence: 0.1, isUnknown: false, source: 'geometric' },
            { gloss: 'PAIN', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        if (traj.direction === 'circular' || exprLabel === 'question') {
          return [
            { gloss: 'WHEN', confidence: 0.85, isUnknown: false, source: 'geometric' },
            { gloss: 'PAIN', confidence: 0.1, isUnknown: false, source: 'geometric' },
            { gloss: 'BROTHER', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        return [
          { gloss: 'PAIN', confidence: exprLabel === 'concern' ? 0.9 : 0.86, isUnknown: false, source: 'geometric' },
          { gloss: 'BROTHER', confidence: 0.07, isUnknown: false, source: 'geometric' },
          { gloss: 'WHEN', confidence: 0.04, isUnknown: false, source: 'geometric' },
        ];
      }

      // One hand open + one hand fist/index -> HELP / STOP / TIME / WRITE / KEY / BUY
      if ((leftOpen >= 3 && rightOpen <= 1) || (rightOpen >= 3 && leftOpen <= 1)) {
        if (lThumb || rThumb) {
          return [
            { gloss: 'HELP', confidence: 0.86, isUnknown: false, source: 'geometric' },
            { gloss: 'STOP', confidence: 0.09, isUnknown: false, source: 'geometric' },
            { gloss: 'BUY', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        if (leftOpen === 1 || rightOpen === 1) {
          return [
            { gloss: 'TIME', confidence: 0.84, isUnknown: false, source: 'geometric' },
            { gloss: 'KEY', confidence: 0.1, isUnknown: false, source: 'geometric' },
            { gloss: 'WRITE', confidence: 0.06, isUnknown: false, source: 'geometric' },
          ];
        }
        return [
          { gloss: 'STOP', confidence: 0.83, isUnknown: false, source: 'geometric' },
          { gloss: 'HELP', confidence: 0.11, isUnknown: false, source: 'geometric' },
          { gloss: 'WRITE', confidence: 0.06, isUnknown: false, source: 'geometric' },
        ];
      }

      // One open + index&middle (2) -> DOCTOR / STAND / READ
      if ((leftOpen >= 3 && rightOpen === 2) || (rightOpen >= 3 && leftOpen === 2)) {
        return [
          { gloss: 'DOCTOR', confidence: 0.86, isUnknown: false, source: 'geometric' },
          { gloss: 'STAND', confidence: 0.09, isUnknown: false, source: 'geometric' },
          { gloss: 'READ', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }

      // Two-finger taps/slides -> NAME / TRAIN / PEOPLE
      if (leftOpen === 2 && rightOpen === 2) {
        if (activeLeft[12].y > activeLeft[0].y + 0.04 && activeRight[12].y > activeRight[0].y + 0.04) {
          return [
            { gloss: 'PEOPLE', confidence: 0.84, isUnknown: false, source: 'geometric' },
            { gloss: 'TRAIN', confidence: 0.1, isUnknown: false, source: 'geometric' },
            { gloss: 'NAME', confidence: 0.06, isUnknown: false, source: 'geometric' },
          ];
        }
        return [
          { gloss: 'NAME', confidence: 0.84, isUnknown: false, source: 'geometric' },
          { gloss: 'TRAIN', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'DOCTOR', confidence: 0.06, isUnknown: false, source: 'geometric' },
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

    // 1. F/OK shape (thumb+index pinched, middle+ring+pinky extended) -> FRUIT (near cheek) / PLEASE
    if (isPinching && middle && ring && pinky) {
      if (wristY < 0.45) {
        return [
          { gloss: 'FRUIT', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'PLEASE', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'THANK_YOU', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: 'PLEASE', confidence: 0.84, isUnknown: false, source: 'geometric' },
        { gloss: 'FRUIT', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'THANK_YOU', confidence: 0.06, isUnknown: false, source: 'geometric' },
      ];
    }

    // 2. FOOD / SISTER (flattened O pinch near mouth/nose/upper chest)
    if (isPinching && !middle && !ring && !pinky && wristY < 0.65) {
      return [
        { gloss: 'FOOD', confidence: 0.85, isUnknown: false, source: 'geometric' },
        { gloss: 'SISTER', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'TEA', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 3. CALL / WHY / AIRPLANE (thumb + pinky extended)
    if (thumb && index && !middle && !ring && pinky) {
      return [
        { gloss: 'AIRPLANE', confidence: 0.86, isUnknown: false, source: 'geometric' },
        { gloss: 'CALL', confidence: 0.09, isUnknown: false, source: 'geometric' },
        { gloss: 'WHY', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    if (thumb && !index && !middle && !ring && pinky) {
      if (dy > 0.03) {
        return [
          { gloss: 'WHY', confidence: exprLabel === 'question' ? 0.9 : 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'CALL', confidence: 0.07, isUnknown: false, source: 'geometric' },
          { gloss: 'HELP', confidence: 0.04, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: 'CALL', confidence: 0.85, isUnknown: false, source: 'geometric' },
        { gloss: 'WHY', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'HELLO', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 6. Open palm (all 5 fingers) -> GOOD_MORNING / SLEEP / TOMORROW / LISTEN / HELLO / GOODBYE / BAD / NO (head shake) / THANK_YOU
    if (thumb && index && middle && ring && pinky) {
      if (head.label === 'shaking') {
        return [
          { gloss: 'NO', confidence: 0.87, isUnknown: false, source: 'geometric' },
          { gloss: 'GOODBYE', confidence: 0.08, isUnknown: false, source: 'geometric' },
          { gloss: 'STOP', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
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
          { gloss: 'BAD', confidence: 0.09, isUnknown: false, source: 'geometric' },
          { gloss: 'THANK_YOU', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if ((head.label === 'tilted' || traj.direction === 'upward') && wristY < 0.52) {
        return [
          { gloss: 'LISTEN', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'HELLO', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'TOMORROW', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (traj.reversalsX >= 2 || (xSpan >= 0.045 && wristY >= 0.4 && wristY <= 0.68)) {
        return [
          { gloss: 'GOODBYE', confidence: 0.86, isUnknown: false, source: 'geometric' },
          { gloss: 'HELLO', confidence: 0.09, isUnknown: false, source: 'geometric' },
          { gloss: 'TOMORROW', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (wristY < 0.5) {
        return [
          { gloss: 'HELLO', confidence: exprLabel === 'affirmative' ? 0.91 : 0.88, isUnknown: false, source: 'geometric' },
          { gloss: 'LISTEN', confidence: 0.06, isUnknown: false, source: 'geometric' },
          { gloss: 'TOMORROW', confidence: 0.03, isUnknown: false, source: 'geometric' },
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

    // 9. 2 fingers (index + middle) -> SEE (below eye) / HOSPITAL (shoulder) / NAME / NO
    if (index && middle && !ring && !pinky) {
      if (indexMiddleDist >= palmSize * 0.44 && wristY < 0.45) {
        return [
          { gloss: 'SEE', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'HOSPITAL', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'NAME', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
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
        { gloss: 'SEE', confidence: 0.1, isUnknown: false, source: 'geometric' },
        { gloss: 'NAME', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 10. 1 finger (index only) -> LEFT / RIGHT / WE / NO (head shake or wagging) / SPEAK / I / YOU
    if (!thumb && index && !middle && !ring && !pinky) {
      const dxFinger = Math.abs(primary[8].x - primary[5].x);
      const dyFinger = Math.abs(primary[8].y - primary[5].y);
      if (dxMove < -0.045 && dxFinger > dyFinger) {
        return [
          { gloss: 'LEFT', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'WE', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'YOU', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (dxMove > 0.045 && dxFinger > dyFinger) {
        return [
          { gloss: 'RIGHT', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'WE', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'YOU', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (xSpan > 0.09 && Math.abs(dxMove) > 0.075 && wristY >= 0.4 && wristY <= 0.65) {
        return [
          { gloss: 'WE', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'RIGHT', confidence: 0.09, isUnknown: false, source: 'geometric' },
          { gloss: 'LEFT', confidence: 0.06, isUnknown: false, source: 'geometric' },
        ];
      }
      if (head.label === 'shaking' || (xSpan > 0.035 && dyFinger > dxFinger * 1.15)) {
        return [
          { gloss: 'NO', confidence: 0.87, isUnknown: false, source: 'geometric' },
          { gloss: 'STOP', confidence: 0.08, isUnknown: false, source: 'geometric' },
          { gloss: 'HELP', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (wristY > 0.54 || dxFinger > dyFinger * 1.15) {
        return [
          { gloss: 'I', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'SPEAK', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'WE', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: 'YOU', confidence: 0.84, isUnknown: false, source: 'geometric' },
        { gloss: 'I', confidence: 0.11, isUnknown: false, source: 'geometric' },
        { gloss: 'NO', confidence: 0.05, isUnknown: false, source: 'geometric' },
      ];
    }

    // 11. Thumbs Up (YESTERDAY / YES) / Thumbs Down (NO)
    if (thumb && !index && !middle && !ring && !pinky) {
      const thumbTipY = primary[4].y;
      const thumbMcpY = primary[2].y;
      if (thumbTipY < thumbMcpY - 0.035) {
        if (wristY < 0.48 && head.label !== 'nodding') {
          return [
            { gloss: 'YESTERDAY', confidence: 0.84, isUnknown: false, source: 'geometric' },
            { gloss: 'YES', confidence: 0.11, isUnknown: false, source: 'geometric' },
            { gloss: 'HELP', confidence: 0.05, isUnknown: false, source: 'geometric' },
          ];
        }
        return [
          { gloss: 'YES', confidence: head.label === 'nodding' ? 0.91 : 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'YESTERDAY', confidence: 0.06, isUnknown: false, source: 'geometric' },
          { gloss: 'HAPPY', confidence: 0.03, isUnknown: false, source: 'geometric' },
        ];
      }
      if (thumbTipY > thumbMcpY + 0.035) {
        return [
          { gloss: 'NO', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'BAD', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'SORRY', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
    }

    // 12. Closed fist -> SORRY / YES (head nod) / NO (head shake)
    if (!index && !middle && !ring && !pinky) {
      if (head.label === 'shaking') {
        return [
          { gloss: 'NO', confidence: 0.85, isUnknown: false, source: 'geometric' },
          { gloss: 'SORRY', confidence: 0.1, isUnknown: false, source: 'geometric' },
          { gloss: 'BAD', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      if (wristY > 0.6 && head.label !== 'nodding') {
        return [
          { gloss: 'SORRY', confidence: 0.83, isUnknown: false, source: 'geometric' },
          { gloss: 'YES', confidence: 0.12, isUnknown: false, source: 'geometric' },
          { gloss: 'PAIN', confidence: 0.05, isUnknown: false, source: 'geometric' },
        ];
      }
      return [
        { gloss: 'YES', confidence: head.label === 'nodding' || traj.reversalsY >= 1 ? 0.9 : 0.84, isUnknown: false, source: 'geometric' },
        { gloss: 'SORRY', confidence: 0.07, isUnknown: false, source: 'geometric' },
        { gloss: 'FOOD', confidence: 0.03, isUnknown: false, source: 'geometric' },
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
      const headMovement = frame ? inferHeadMovement(frame, []) : undefined;
      const bodyPosture = frame ? inferBodyPosture(frame) : undefined;
      const nonManualGrammar =
        frame && headMovement && bodyPosture
          ? buildNonManualGrammar(frame.faceExpression, headMovement, bodyPosture)
          : undefined;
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
        faceExpression: frame?.faceExpression,
        headMovement,
        bodyPosture,
        nonManualGrammar,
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
    if (this.frameHistory.length > 18) {
      this.frameHistory.shift();
    }

    const motionSignals = analyzeMotionTrajectory(this.frameHistory, motion);
    const headMovement = inferHeadMovement(frame, this.frameHistory);
    const bodyPosture = inferBodyPosture(frame);
    const nonManualGrammar = buildNonManualGrammar(
      frame.faceExpression,
      headMovement,
      bodyPosture
    );

    // Reject only extreme teleport spikes while allowing brisk dynamic ISL motion signs
    if (motion > 0.55) {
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
        headMovement,
        bodyPosture,
        motion: motionSignals,
        nonManualGrammar,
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
        faceExpression: frame.faceExpression,
        headMovement,
        bodyPosture,
        motion: motionSignals,
        nonManualGrammar,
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
        faceExpression: frame.faceExpression,
        headMovement,
        bodyPosture,
        motion: motionSignals,
        nonManualGrammar,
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
      const hasStrongMotionOrNonManual =
        motionSignals.isDynamic ||
        headMovement.label !== 'steady' ||
        bodyPosture.label !== 'upright' ||
        nonManualGrammar.expression === 'angry';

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
        ((hasStrongMotionOrNonManual && geometricPreds[0].confidence >= 0.84) ||
          (geometricPreds[0].confidence >= 0.82 && (!onnxPreds[0] || onnxPreds[0].confidence < 0.88)))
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
      predictions = filterToEssentialIsl(this.geometricClassifier.predictFromFrame(frame, this.frameHistory));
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
        faceExpression: frame.faceExpression,
        headMovement,
        bodyPosture,
        motion: motionSignals,
        nonManualGrammar,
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
        faceExpression: frame.faceExpression,
        headMovement,
        bodyPosture,
        motion: motionSignals,
        nonManualGrammar,
        message: 'Uncertain prediction — please repeat the sign or choose from top 3.',
      };
    }

    // Majority-vote sliding window (accept at 3/6 for dynamic motion signs, 4/6 for static holds)
    this.voteWindow.push(top.gloss);
    if (this.voteWindow.length > 6) {
      this.voteWindow.shift();
    }
    const votes = this.voteWindow.filter((g) => g === top.gloss).length;

    const REQUIRED_VOTES = motionSignals.isDynamic ? 3 : 4;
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
      headMovement,
      bodyPosture,
      motion: motionSignals,
      nonManualGrammar,
    };
  }

  reset(): void {
    this.frameBuffer = [];
    this.frameHistory = [];
    this.indexTipTrail = [];
    this.pinkyTipTrail = [];
    this.prevFeatureVec = null;
    this.lastAcceptedGloss = null;
    this.lastAcceptedTime = 0;
    this.voteWindow = [];
  }
}

export const recognitionPipeline = new RecognitionPipeline();
