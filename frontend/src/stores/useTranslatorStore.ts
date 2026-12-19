import { create } from 'zustand';
import type {
  NonManualGrammarContext,
  RecognitionResult,
  SentenceConstructionResult,
} from '../types/sign';
import { buildSentenceFromTokens } from '../services/sentenceBuilder';

const NEUTRAL_NON_MANUAL: NonManualGrammarContext = {
  expression: 'neutral',
  headMovement: 'steady',
  bodyPosture: 'upright',
  isQuestion: false,
  isNegated: false,
  isAffirmative: false,
  isUrgent: false,
};

interface TranslatorState {
  tokens: string[];
  editedSentence: string;
  confirmedSentence: string | null;
  sentenceResult: SentenceConstructionResult;
  recognition: RecognitionResult;
  nonManualContext: NonManualGrammarContext;
  lightingScore: number;
  isCameraActive: boolean;

  setCameraActive: (active: boolean) => void;
  setLightingScore: (score: number) => void;
  setRecognition: (result: RecognitionResult) => void;
  resetNonManualContext: () => void;
  addToken: (gloss: string) => void;
  removeTokenAt: (index: number) => void;
  undoLastToken: () => void;
  clearSentence: () => void;
  setEditedSentence: (text: string) => void;
  confirmSentence: () => string;
}

const INITIAL_RECOGNITION: RecognitionResult = {
  status: 'idle',
  topPredictions: [],
  acceptedGloss: null,
  detectedHands: 0,
  handedness: [],
  latencyMs: 0,
  fps: 0,
  modelAvailable: false,
  modelMode: 'unavailable',
  message: 'Start the camera to begin sign recognition.',
};

export const useTranslatorStore = create<TranslatorState>((set, get) => ({
  tokens: [],
  editedSentence: '',
  confirmedSentence: null,
  sentenceResult: buildSentenceFromTokens([]),
  recognition: INITIAL_RECOGNITION,
  nonManualContext: NEUTRAL_NON_MANUAL,
  lightingScore: 70,
  isCameraActive: false,

  setCameraActive: (isCameraActive) => set({ isCameraActive }),
  setLightingScore: (lightingScore) => set({ lightingScore }),
  setRecognition: (recognition) => {
    const prev = get().nonManualContext;
    const incoming = recognition.nonManualGrammar;
    if (!incoming) {
      set({ recognition });
      return;
    }

    const nextContext: NonManualGrammarContext = {
      expression: incoming.expression !== 'neutral' ? incoming.expression : prev.expression,
      headMovement: incoming.headMovement !== 'steady' ? incoming.headMovement : prev.headMovement,
      bodyPosture: incoming.bodyPosture !== 'upright' ? incoming.bodyPosture : prev.bodyPosture,
      isQuestion: prev.isQuestion || incoming.isQuestion,
      isNegated: prev.isNegated || incoming.isNegated,
      isAffirmative: prev.isAffirmative || incoming.isAffirmative,
      isUrgent: prev.isUrgent || incoming.isUrgent,
    };

    const grammarChanged =
      nextContext.isQuestion !== prev.isQuestion ||
      nextContext.isNegated !== prev.isNegated ||
      nextContext.isUrgent !== prev.isUrgent ||
      nextContext.isAffirmative !== prev.isAffirmative ||
      nextContext.bodyPosture !== prev.bodyPosture;

    const currentTokens = get().tokens;
    if (grammarChanged && currentTokens.length > 0) {
      const sentenceResult = buildSentenceFromTokens(currentTokens, nextContext);
      set({
        recognition,
        nonManualContext: nextContext,
        sentenceResult,
        editedSentence: sentenceResult.suggestedSentence,
        confirmedSentence: null,
      });
    } else {
      set({ recognition, nonManualContext: nextContext });
    }
  },

  resetNonManualContext: () => {
    const currentTokens = get().tokens;
    const sentenceResult = buildSentenceFromTokens(currentTokens, NEUTRAL_NON_MANUAL);
    set({
      nonManualContext: NEUTRAL_NON_MANUAL,
      sentenceResult,
      editedSentence: sentenceResult.suggestedSentence,
      confirmedSentence: null,
    });
  },

  addToken: (gloss) => {
    const nextTokens = [...get().tokens, gloss.toUpperCase()];
    const sentenceResult = buildSentenceFromTokens(nextTokens, get().nonManualContext);
    set({
      tokens: nextTokens,
      sentenceResult,
      editedSentence: sentenceResult.suggestedSentence,
      confirmedSentence: null,
    });
  },

  removeTokenAt: (index) => {
    const nextTokens = get().tokens.filter((_, i) => i !== index);
    const sentenceResult = buildSentenceFromTokens(nextTokens, get().nonManualContext);
    set({
      tokens: nextTokens,
      sentenceResult,
      editedSentence: sentenceResult.suggestedSentence,
      confirmedSentence: null,
    });
  },

  undoLastToken: () => {
    const nextTokens = get().tokens.slice(0, -1);
    const sentenceResult = buildSentenceFromTokens(nextTokens, get().nonManualContext);
    set({
      tokens: nextTokens,
      sentenceResult,
      editedSentence: sentenceResult.suggestedSentence,
      confirmedSentence: null,
    });
  },

  clearSentence: () => {
    set({
      tokens: [],
      editedSentence: '',
      confirmedSentence: null,
      nonManualContext: NEUTRAL_NON_MANUAL,
      sentenceResult: buildSentenceFromTokens([]),
    });
  },

  setEditedSentence: (editedSentence) => set({ editedSentence, confirmedSentence: null }),

  confirmSentence: () => {
    const text = get().editedSentence.trim() || get().sentenceResult.suggestedSentence;
    set({ confirmedSentence: text });
    return text;
  },
}));
