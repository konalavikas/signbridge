export type SupportedLanguage = 'en' | 'te' | 'hi';

export type SignLanguageMode = 'isl';

export type RecognitionStatus =
  | 'idle'
  | 'waiting_for_hands'
  | 'detecting'
  | 'processing'
  | 'recognized'
  | 'low_confidence'
  | 'unknown_sign'
  | 'repeat_required'
  | 'camera_error';

export type SignCategory =
  | 'alphabets'
  | 'numbers'
  | 'greetings'
  | 'everyday'
  | 'objects'
  | 'food_water'
  | 'education'
  | 'transportation'
  | 'emergency';

export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface FaceExpressionSignals {
  browRaise: number;
  browFurrow: number;
  smile: number;
  jawOpen: number;
  mouthFrown?: number;
  eyeWide?: number;
  label: 'neutral' | 'question' | 'affirmative' | 'concern' | 'angry' | 'surprised';
}

export type HeadMovementLabel = 'steady' | 'nodding' | 'shaking' | 'tilted';

export interface HeadMovementSignals {
  pitch: number;
  yaw: number;
  roll: number;
  label: HeadMovementLabel;
}

export type BodyPostureLabel = 'upright' | 'leaning_forward' | 'slumped' | 'tense';

export interface BodyPostureSignals {
  shoulderTilt: number;
  shoulderDrop: number;
  forwardLean: number;
  label: BodyPostureLabel;
}

export type MotionDirectionLabel =
  | 'static'
  | 'upward'
  | 'downward'
  | 'left'
  | 'right'
  | 'wave'
  | 'circular'
  | 'opening'
  | 'closing';

export interface MotionSignals {
  speed: number;
  dx: number;
  dy: number;
  xSpan: number;
  ySpan: number;
  spreadDelta: number;
  direction: MotionDirectionLabel;
  isDynamic: boolean;
}

export interface NonManualGrammarContext {
  expression: FaceExpressionSignals['label'];
  headMovement: HeadMovementLabel;
  bodyPosture: BodyPostureLabel;
  isQuestion: boolean;
  isNegated: boolean;
  isAffirmative: boolean;
  isUrgent: boolean;
}

export interface FrameLandmarks {
  timestamp: number;
  leftHand?: LandmarkPoint[];
  rightHand?: LandmarkPoint[];
  pose?: LandmarkPoint[];
  faceExpression?: FaceExpressionSignals;
  headMovement?: HeadMovementSignals;
  bodyPosture?: BodyPostureSignals;
  handedness: ('Left' | 'Right')[];
  lightingScore: number; // 0-100 estimated frame luma quality
}

export interface SignPrediction {
  gloss: string;
  confidence: number;
  isUnknown: boolean;
  source: 'onnx' | 'calibrated' | 'geometric' | 'demo';
}

export type ModelMode =
  | 'onnx'
  | 'calibrated-knn'
  | 'geometric-landmarks'
  | 'demo-simulation'
  | 'unavailable';

export interface RecognitionResult {
  status: RecognitionStatus;
  topPredictions: SignPrediction[];
  acceptedGloss: string | null;
  detectedHands: number;
  handedness: ('Left' | 'Right')[];
  latencyMs: number;
  fps: number;
  modelAvailable: boolean;
  modelMode: ModelMode;
  faceExpression?: FaceExpressionSignals;
  headMovement?: HeadMovementSignals;
  bodyPosture?: BodyPostureSignals;
  motion?: MotionSignals;
  nonManualGrammar?: NonManualGrammarContext;
  message?: string;
}

export interface SignDictionaryEntry {
  id: string;
  gloss: string;
  grammarNote?: string;
  meanings: Record<SupportedLanguage, string>;
  category: SignCategory;
  twoHanded: boolean;
  isDynamic: boolean;
  motionInstructions: string;
  demonstrationSource: string;
  videoUrl?: string;
  youtubeVideoId?: string;
  youtubeTitle?: string;
  license: string;
  reviewStatus: 'educator-reviewed' | 'community-draft' | 'unverified';
  modelCompatibility: 'supported' | 'calibrated-only' | 'dictionary-only';
  regionalVariations?: string[];
  avatarPoseKey?: string;
}

export interface SentenceConstructionResult {
  tokens: string[];
  suggestedSentence: string;
  alternatives: string[];
  translations: Record<SupportedLanguage, string>;
  ruleApplied: string;
  usedLlmRefinement: boolean;
  nonManualGrammar?: NonManualGrammarContext;
}

export interface CalibratedSample {
  id: string;
  gloss: string;
  featureVector: number[];
  sequenceFrames: number[][];
  handedness: ('Left' | 'Right')[];
  createdAt: number;
}
