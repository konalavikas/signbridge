import type {
  NonManualGrammarContext,
  SentenceConstructionResult,
  SupportedLanguage,
} from '../types/sign';
import { ISL_DICTIONARY } from '../data/islDictionary';

interface PhraseRule {
  pattern: string[];
  en: string;
  te: string;
  hi: string;
  alternatives: string[];
  name: string;
}

const DETERMINISTIC_RULES: PhraseRule[] = [
  {
    pattern: ['I', 'WATER', 'WANT'],
    en: 'I want some water.',
    te: 'నాకు కొంచెం నీళ్ళు కావాలి.',
    hi: 'मुझे थोड़ा पानी चाहिए।',
    alternatives: ['Could I please have some water?', 'I need water.'],
    name: 'ISL Topic-Comment / SOV: I + WATER + WANT',
  },
  {
    pattern: ['WATER', 'I', 'WANT'],
    en: 'I want some water.',
    te: 'నాకు కొంచెం నీళ్ళు కావాలి.',
    hi: 'मुझे थोड़ा पानी चाहिए।',
    alternatives: ['Water, I want some.', 'Could I have water?'],
    name: 'ISL Topic-Comment: WATER (Topic) + I + WANT',
  },
  {
    pattern: ['WATER', 'WANT'],
    en: 'I want some water.',
    te: 'నాకు నీళ్ళు కావాలి.',
    hi: 'मुझे पानी चाहिए।',
    alternatives: ['Please give me water.', 'May I have water?'],
    name: 'ISL Pro-Drop: Object + WANT',
  },
  {
    pattern: ['I', 'FOOD', 'WANT'],
    en: 'I want some food.',
    te: 'నాకు భోజనం కావాలి.',
    hi: 'मुझे खाना चाहिए।',
    alternatives: ['I would like to eat.', 'I need food.'],
    name: 'ISL Topic-Comment / SOV: I + FOOD + WANT',
  },
  {
    pattern: ['I', 'HELP', 'NEED'],
    en: 'I need help.',
    te: 'నాకు సహాయం కావాలి.',
    hi: 'मुझे मदद चाहिए।',
    alternatives: ['Please help me.', 'Could you assist me?'],
    name: 'ISL Topic-Comment / SOV: I + HELP + NEED',
  },
  {
    pattern: ['HELP', 'PLEASE'],
    en: 'Please help me.',
    te: 'దయచేసి నాకు సహాయం చేయండి.',
    hi: 'कृपया मेरी मदद करें।',
    alternatives: ['I need assistance, please.', 'Can you help me?'],
    name: 'Polite Request: HELP + PLEASE',
  },
  {
    pattern: ['I', 'DOCTOR', 'NEED'],
    en: 'I need a doctor.',
    te: 'నాకు డాక్టర్ అవసరం ఉంది.',
    hi: 'मुझे डॉक्टर की ज़रूरत है।',
    alternatives: ['Please call a doctor.', 'I need medical attention.'],
    name: 'ISL Topic-Comment / SOV: I + DOCTOR + NEED',
  },
  {
    pattern: ['I', 'PAIN'],
    en: 'I am in pain.',
    te: 'నాకు నొప్పిగా ఉంది.',
    hi: 'मुझे दर्द हो रहा है।',
    alternatives: ['It hurts.', 'I need medical help for pain.'],
    name: 'ISL State Expression: I + PAIN',
  },
  {
    pattern: ['BATHROOM', 'WHERE'],
    en: 'Where is the bathroom?',
    te: 'బాత్రూమ్ ఎక్కడ ఉంది?',
    hi: 'शौचालय कहाँ है?',
    alternatives: ['Could you direct me to the restroom?', 'Where is the washroom?'],
    name: 'ISL WH-Final: BATHROOM + WHERE',
  },
  {
    pattern: ['HELLO', 'NAME', 'WHAT'],
    en: 'Hello, what is your name?',
    te: 'నమస్కారం, మీ పేరు ఏమిటి?',
    hi: 'नमस्ते, आपका नाम क्या है?',
    alternatives: ['Hi! May I know your name?'],
    name: 'ISL Greeting + WH-Final',
  },
  {
    pattern: ['YOU', 'NAME', 'WHAT'],
    en: 'What is your name?',
    te: 'మీ పేరు ఏమిటి?',
    hi: 'आपका नाम क्या है?',
    alternatives: ['May I ask your name?'],
    name: 'ISL WH-Final: YOU + NAME + WHAT',
  },
  {
    pattern: ['HELLO', 'I', 'HELP', 'NEED'],
    en: 'Hello, I need help.',
    te: 'నమస్కారం, నాకు సహాయం కావాలి.',
    hi: 'नमस्ते, मुझे मदद चाहिए।',
    alternatives: ['Hello, could you please help me?'],
    name: 'ISL Greeting + Request',
  },
  {
    pattern: ['BUS', 'STOP', 'WHERE'],
    en: 'Where is the bus stop?',
    te: 'బస్ స్టాప్ ఎక్కడ ఉంది?',
    hi: 'बस स्टॉप कहाँ है?',
    alternatives: ['Could you show me the bus stop?'],
    name: 'ISL WH-Final: BUS + STOP + WHERE',
  },
  {
    pattern: ['THANK_YOU'],
    en: 'Thank you.',
    te: 'ధన్యవాదాలు.',
    hi: 'धन्यवाद।',
    alternatives: ['Thank you very much.', 'Thanks!'],
    name: 'Single-sign ISL expression',
  },
  {
    pattern: ['I', 'KNOW'],
    en: 'I know.',
    te: 'నాకు తెలుసు.',
    hi: 'मुझे पता है।',
    alternatives: ['Yes, I know.', 'I understand.'],
    name: 'ISL Cognitive: I + KNOW',
  },
  {
    pattern: ['KNOW'],
    en: 'I know.',
    te: 'నాకు తెలుసు.',
    hi: 'मुझे पता है।',
    alternatives: ['I know about that.'],
    name: 'ISL Pro-Drop: KNOW',
  },
  {
    pattern: ['I', 'NO', 'KNOW'],
    en: "I don't know.",
    te: 'నాకు తెలియదు.',
    hi: 'मुझे नहीं पता।',
    alternatives: ['I am not sure.'],
    name: 'ISL Negation: I + NO + KNOW',
  },
  {
    pattern: ['YOU', 'HOW'],
    en: 'How are you?',
    te: 'మీరు ఎలా ఉన్నారు?',
    hi: 'आप कैसे हैं?',
    alternatives: ['How are you doing?'],
    name: 'WH-Final Greeting: YOU + HOW',
  },
  {
    pattern: ['YOU', 'DO', 'HOW'],
    en: 'How are you doing?',
    te: 'మీరు ఎలా ఉన్నారు? ఏం చేస్తున్నారు?',
    hi: 'आप कैसे हैं? क्या कर रहे हैं?',
    alternatives: ['How are you?'],
    name: 'Conversational WH-Final: YOU + DO + HOW',
  },
  {
    pattern: ['YOU', 'DO', 'WHAT'],
    en: 'What are you doing?',
    te: 'మీరు ఏం చేస్తున్నారు?',
    hi: 'आप क्या कर रहे हैं?',
    alternatives: ['What are you working on?'],
    name: 'Conversational WH-Final: YOU + DO + WHAT',
  },
  {
    pattern: ['I', 'FINE'],
    en: 'I am fine.',
    te: 'నేను బాగున్నాను.',
    hi: 'मैं ठीक हूँ।',
    alternatives: ['I am doing well.'],
    name: 'Greeting Reply: I + FINE',
  },
  {
    pattern: ['GOOD', 'MORNING'],
    en: 'Good morning!',
    te: 'శుభోదయం!',
    hi: 'सुप्रभात!',
    alternatives: ['Morning!'],
    name: 'Greeting: GOOD + MORNING',
  },
  {
    pattern: ['I', 'HOME', 'GO'],
    en: 'I am going home.',
    te: 'నేను ఇంటికి వెళ్తున్నాను.',
    hi: 'मैं घर जा रहा हूँ।',
    alternatives: ['Heading home.'],
    name: 'SOV / Topic-Comment: I + HOME + GO',
  },
  {
    pattern: ['TEA', 'PLEASE'],
    en: 'Tea, please.',
    te: 'దయచేసి టీ ఇవ్వండి.',
    hi: 'कृपया चाय दीजिए।',
    alternatives: ['Could I have some tea?'],
    name: 'Polite Request: TEA + PLEASE',
  },
  {
    pattern: ['I', 'PEN', 'WANT'],
    en: 'I want a pen.',
    te: 'నాకు ఒక పెన్ను కావాలి.',
    hi: 'मुझे एक पेन चाहिए।',
    alternatives: ['Could I borrow a pen?'],
    name: 'Object Request: I + PEN + WANT',
  },
  {
    pattern: ['I', 'PEN', 'NEED'],
    en: 'I need a pen.',
    te: 'నాకు పెన్ను అవసరం ఉంది.',
    hi: 'मुझे पेन की ज़रूरत है।',
    alternatives: ['Do you have a pen?'],
    name: 'Object Request: I + PEN + NEED',
  },
  {
    pattern: ['TABLE', 'WHERE'],
    en: 'Where is the table?',
    te: 'టేబుల్ ఎక్కడ ఉంది?',
    hi: 'मेज़ कहाँ है?',
    alternatives: ['Which table is available?'],
    name: 'WH-Final Object Question: TABLE + WHERE',
  },
  {
    pattern: ['I', 'HUNGRY'],
    en: 'I am hungry.',
    te: 'నాకు ఆకలిగా ఉంది.',
    hi: 'मुझे भूख लगी है।',
    alternatives: ['I feel hungry.'],
    name: 'Subject-Predicate: I + HUNGRY',
  },
  {
    pattern: ['I', 'SLEEP'],
    en: 'I want to sleep.',
    te: 'నాకు నిద్ర వస్తోంది.',
    hi: 'मुझे नींद आ रही है।',
    alternatives: ['I am going to sleep.'],
    name: 'Subject-Verb: I + SLEEP',
  },
  {
    pattern: ['HOSPITAL', 'WHERE'],
    en: 'Where is the hospital?',
    te: 'ఆసుపత్రి ఎక్కడ ఉంది?',
    hi: 'अस्पताल कहाँ है?',
    alternatives: ['Could you show me the hospital?'],
    name: 'WH-Final Emergency Question: HOSPITAL + WHERE',
  },
  {
    pattern: ['FIRE', 'HELP'],
    en: 'Fire! Please help!',
    te: 'మంట! దయచేసి సహాయం చేయండి!',
    hi: 'आग! कृपया मदद करें!',
    alternatives: ['There is a fire, help!'],
    name: 'Emergency Alert: FIRE + HELP',
  },
  {
    pattern: ['ACCIDENT', 'HELP'],
    en: 'Accident! Please help!',
    te: 'ప్రమాదం! దయచేసి సహాయం చేయండి!',
    hi: 'दुर्घटना! कृपया मदद करें!',
    alternatives: ['There was an accident, please help!'],
    name: 'Emergency Alert: ACCIDENT + HELP',
  },
  {
    pattern: ['I', 'TIRED'],
    en: 'I am tired.',
    te: 'నాకు అలసటగా ఉంది.',
    hi: 'मैं थका हुआ हूँ।',
    alternatives: ['I feel tired.'],
    name: 'Volume 2 State: I + TIRED',
  },
  {
    pattern: ['I', 'TEA', 'WANT'],
    en: 'I want some tea.',
    te: 'నాకు టీ కావాలి.',
    hi: 'मुझे चाय चाहिए।',
    alternatives: ['May I have tea, please?'],
    name: 'Volume 2 SOV: I + TEA + WANT',
  },
  {
    pattern: ['I', 'MILK', 'WANT'],
    en: 'I want some milk.',
    te: 'నాకు పాలు కావాలి.',
    hi: 'मुझे दूध चाहिए।',
    alternatives: ['Could I have some milk?'],
    name: 'Volume 2 SOV: I + MILK + WANT',
  },
  {
    pattern: ['I', 'FRUIT', 'BUY'],
    en: 'I want to buy fruit.',
    te: 'నేను పండ్లు కొనాలనుకుంటున్నాను.',
    hi: 'मैं फल खरीदना चाहता हूँ।',
    alternatives: ['I am buying fruit.'],
    name: 'Volume 2 SOV: I + FRUIT + BUY',
  },
  {
    pattern: ['TEA', 'HOT'],
    en: 'The tea is hot.',
    te: 'టీ వేడిగా ఉంది.',
    hi: 'चाय गर्म है।',
    alternatives: ['Tea is hot.'],
    name: 'Volume 2 Descriptor: TEA + HOT',
  },
  {
    pattern: ['WATER', 'COLD'],
    en: 'The water is cold.',
    te: 'నీళ్ళు చల్లగా ఉన్నాయి.',
    hi: 'पानी ठंडा है।',
    alternatives: ['Cold water.'],
    name: 'Volume 2 Descriptor: WATER + COLD',
  },
  {
    pattern: ['BUS', 'WHEN'],
    en: 'When is the bus?',
    te: 'బస్సు ఎప్పుడు వస్తుంది?',
    hi: 'बस कब आएगी?',
    alternatives: ['What time does the bus arrive?'],
    name: 'Volume 2 WH-Final: BUS + WHEN',
  },
  {
    pattern: ['TRAIN', 'WHEN'],
    en: 'When is the train?',
    te: 'రైలు ఎప్పుడు వస్తుంది?',
    hi: 'ट्रेन कब आएगी?',
    alternatives: ['What time is the train?'],
    name: 'Volume 2 WH-Final: TRAIN + WHEN',
  },
  {
    pattern: ['YOU', 'ANGRY', 'WHY'],
    en: 'Why are you angry?',
    te: 'మీకు ఎందుకు కోపం వచ్చింది?',
    hi: 'आप गुस्सा क्यों हैं?',
    alternatives: ['Why are you upset?'],
    name: 'Volume 2 WH-Final: YOU + ANGRY + WHY',
  },
  {
    pattern: ['WE', 'TOMORROW', 'READ'],
    en: 'We will read tomorrow.',
    te: 'మేము రేపు చదువుతాము.',
    hi: 'हम कल पढ़ेंगे।',
    alternatives: ['Tomorrow we read together.'],
    name: 'Volume 2 Time-First: WE + TOMORROW + READ',
  },
];

function lookupTokenMeaning(gloss: string, lang: SupportedLanguage): string {
  if (/^[A-Z]$/.test(gloss)) {
    return gloss === 'I' ? 'I' : gloss.toLowerCase();
  }
  const entry = ISL_DICTIONARY.find((item) => item.gloss === gloss);
  if (!entry) return gloss.toLowerCase().replace(/_/g, ' ');
  const raw = entry.meanings[lang];
  if (lang !== 'en') return raw;
  const primary = raw.split('/')[0].trim();
  const cleaned = primary.replace(/^(Number|Letter)\s+/i, '').trim();
  return cleaned === 'I' ? 'I' : cleaned.toLowerCase();
}

function collapseFingerspelledRuns(tokens: string[]): string[] {
  const result: string[] = [];
  let i = 0;
  while (i < tokens.length) {
    if (/^[A-Z]$/.test(tokens[i])) {
      let j = i;
      while (j < tokens.length && /^[A-Z]$/.test(tokens[j])) {
        j++;
      }
      if (j - i >= 2) {
        result.push(tokens.slice(i, j).join(''));
      } else {
        result.push(tokens[i]);
      }
      i = j;
    } else {
      result.push(tokens[i]);
      i++;
    }
  }
  return result;
}

function applyNonManualGrammar(
  result: SentenceConstructionResult,
  nonManual?: Partial<NonManualGrammarContext>
): SentenceConstructionResult {
  if (!nonManual || result.tokens.length === 0) {
    return result;
  }

  const normalized: NonManualGrammarContext = {
    expression: nonManual.expression ?? 'neutral',
    headMovement: nonManual.headMovement ?? 'steady',
    bodyPosture: nonManual.bodyPosture ?? 'upright',
    isQuestion: Boolean(nonManual.isQuestion),
    isNegated: Boolean(nonManual.isNegated),
    isAffirmative: Boolean(nonManual.isAffirmative),
    isUrgent: Boolean(nonManual.isUrgent),
  };

  let en = result.suggestedSentence;
  let te = result.translations.te;
  let hi = result.translations.hi;
  const notes: string[] = [];

  if (normalized.isNegated && !/\b(not|no|don't|cannot|can't|never)\b/i.test(en)) {
    const core = en.replace(/[.!?]+$/, '');
    if (/^I am\s+/i.test(core)) {
      en = core.replace(/^I am\s+/i, 'I am not ') + '.';
    } else if (/^(You|We) are\s+/i.test(core)) {
      en = core.replace(/^(You|We) are\s+/i, '$1 are not ') + '.';
    } else if (/^The (.+?) is\s+/i.test(core)) {
      en = core.replace(/^The (.+?) is\s+/i, 'The $1 is not ') + '.';
    } else if (/^(I|You|We)\s+(want|need|have|like|read|write|buy|know)\b/i.test(core)) {
      en = core.replace(/^(I|You|We)\s+/i, '$1 do not ') + '.';
    } else {
      en = `Not: ${core.charAt(0).toLowerCase()}${core.slice(1)}.`;
    }
    if (te && !te.includes('కాదు') && !te.includes('లేదు')) {
      te = `${te.replace(/[.!?]+$/, '')} (కాదు)`;
    }
    if (hi && !hi.includes('नहीं')) {
      hi = `${hi.replace(/[.!?।]+$/, '')} (नहीं)`;
    }
    notes.push('Head Shake: Negation');
  }

  if (normalized.isQuestion && !en.endsWith('?')) {
    const core = en.replace(/[.!?]+$/, '');
    if (/^I am\s+/i.test(core)) {
      en = core.replace(/^I am\s+/i, 'Am I ') + '?';
    } else if (/^(You|We) are\s+/i.test(core)) {
      en = core.replace(/^(You|We) are\s+/i, (_, subj) => `Are ${subj.toLowerCase()} `) + '?';
    } else if (/^The (.+?) is\s+/i.test(core)) {
      en = core.replace(/^The (.+?) is\s+/i, 'Is the $1 ') + '?';
    } else if (/^(I|You|We)\s+do not\s+/i.test(core)) {
      en = core.replace(/^(I|You|We)\s+do not\s+/i, (_, subj) => `Don't ${subj === 'I' ? 'I' : subj.toLowerCase()} `) + '?';
    } else if (/^(I|You|We)\s+/i.test(core)) {
      en = core.replace(/^(I|You|We)\s+/i, (_, subj) => `Do ${subj === 'I' ? 'I' : subj.toLowerCase()} `) + '?';
    } else {
      en = `${core}?`;
    }
    if (te) te = `${te.replace(/[.!?]+$/, '')}?`;
    if (hi) hi = `${hi.replace(/[.!?।]+$/, '')}?`;
    notes.push('Question Brows (NMM)');
  } else if (normalized.isUrgent && en.endsWith('.')) {
    en = `${en.slice(0, -1)}!`;
    notes.push(
      normalized.expression === 'angry'
        ? 'Angry Expression'
        : normalized.bodyPosture === 'tense'
          ? 'Tense Posture'
          : 'Urgent/Concern Expression'
    );
  } else if (normalized.isAffirmative && !normalized.isNegated) {
    notes.push(
      normalized.headMovement === 'nodding' ? 'Head Nod: Affirmative' : 'Affirmative Expression'
    );
  }

  if (normalized.bodyPosture === 'slumped') {
    notes.push('Posture: Slumped');
  } else if (normalized.bodyPosture === 'leaning_forward') {
    notes.push('Posture: Leaning Forward');
  }

  return {
    ...result,
    suggestedSentence: en,
    translations: {
      en,
      te,
      hi,
    },
    ruleApplied: notes.length > 0 ? `${result.ruleApplied} • ${notes.join(' • ')}` : result.ruleApplied,
    nonManualGrammar: normalized,
  };
}

export function buildSentenceFromTokens(
  rawTokens: string[],
  nonManual?: Partial<NonManualGrammarContext>
): SentenceConstructionResult {
  const tokens = rawTokens.map((t) => t.trim().toUpperCase()).filter(Boolean);

  if (tokens.length === 0) {
    return {
      tokens: [],
      suggestedSentence: '',
      alternatives: [],
      translations: { en: '', te: '', hi: '' },
      ruleApplied: 'No ISL signs recognized yet',
      usedLlmRefinement: false,
      nonManualGrammar: nonManual
        ? {
            expression: nonManual.expression ?? 'neutral',
            headMovement: nonManual.headMovement ?? 'steady',
            bodyPosture: nonManual.bodyPosture ?? 'upright',
            isQuestion: Boolean(nonManual.isQuestion),
            isNegated: Boolean(nonManual.isNegated),
            isAffirmative: Boolean(nonManual.isAffirmative),
            isUrgent: Boolean(nonManual.isUrgent),
          }
        : undefined,
    };
  }

  const exactMatch = DETERMINISTIC_RULES.find(
    (rule) =>
      rule.pattern.length === tokens.length &&
      rule.pattern.every((p, idx) => p === tokens[idx])
  );

  if (exactMatch) {
    return applyNonManualGrammar(
      {
        tokens,
        suggestedSentence: exactMatch.en,
        alternatives: exactMatch.alternatives,
        translations: {
          en: exactMatch.en,
          te: exactMatch.te,
          hi: exactMatch.hi,
        },
        ruleApplied: exactMatch.name,
        usedLlmRefinement: false,
      },
      nonManual
    );
  }

  // Heuristic ISL Topic-Comment / SOV / WH-final -> English SVO
  const collapsedTokens = collapseFingerspelledRuns(tokens);
  const isFingerspelled = collapsedTokens.length !== tokens.length;
  const enWords = [...collapsedTokens];
  const hasSubjectI = enWords[0] === 'I';
  const lastToken = enWords[enWords.length - 1];
  const isVerbLast = ['WANT', 'NEED', 'LEARN', 'READ', 'WRITE', 'BUY', 'GIVE', 'TAKE', 'OPEN', 'CLOSE'].includes(lastToken);
  const isWhLast = ['WHAT', 'WHERE', 'HOW', 'WHY', 'WHEN', 'HOW_MANY'].includes(lastToken);

  let suggestedEn = '';
  let ruleApplied = isFingerspelled
    ? 'ISL A–Z fingerspelling composition'
    : 'ISL gloss-to-English composition';

  if (hasSubjectI && enWords.length === 3 && isVerbLast) {
    const obj = lookupTokenMeaning(enWords[1], 'en').toLowerCase();
    const verb = lookupTokenMeaning(enWords[2], 'en').toLowerCase();
    suggestedEn = `I ${verb} ${obj}.`;
    ruleApplied = 'Heuristic ISL Topic-Comment → English SVO';
  } else if (enWords.length >= 2 && isWhLast) {
    const whRaw = lookupTokenMeaning(lastToken, 'en');
    const wh = whRaw.charAt(0).toUpperCase() + whRaw.slice(1);
    const rest = enWords
      .slice(0, -1)
      .map((t) => lookupTokenMeaning(t, 'en'))
      .join(' ');
    suggestedEn = `${wh} is ${rest}?`;
    ruleApplied = 'Heuristic ISL WH-Final → Question';
  } else {
    const mapped = enWords.map((t) => lookupTokenMeaning(t, 'en'));
    const joined = mapped.join(' ');
    suggestedEn =
      (joined.charAt(0).toUpperCase() + joined.slice(1)).replace(/\bi\b/g, 'I') + '.';
  }

  const teJoined = collapsedTokens.map((t) => lookupTokenMeaning(t, 'te')).join(' ');
  const hiJoined = collapsedTokens.map((t) => lookupTokenMeaning(t, 'hi')).join(' ');

  return applyNonManualGrammar(
    {
      tokens,
      suggestedSentence: suggestedEn,
      alternatives: [
        collapsedTokens.map((t) => lookupTokenMeaning(t, 'en')).join(' '),
      ],
      translations: {
        en: suggestedEn,
        te: teJoined,
        hi: hiJoined,
      },
      ruleApplied,
      usedLlmRefinement: false,
    },
    nonManual
  );
}

export async function refineSentenceWithBackend(
  tokens: string[],
  draftSentence: string,
  apiBaseUrl: string
): Promise<{ refinedSentence: string; usedLlm: boolean; note?: string }> {
  try {
    const response = await fetch(`${apiBaseUrl}/api/refine-sentence`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tokens, draft_sentence: draftSentence }),
    });
    if (!response.ok) {
      return { refinedSentence: draftSentence, usedLlm: false, note: 'Backend refinement unavailable' };
    }
    const data = (await response.json()) as {
      refined_sentence: string;
      used_llm: boolean;
      note?: string;
    };
    return {
      refinedSentence: data.refined_sentence || draftSentence,
      usedLlm: Boolean(data.used_llm),
      note: data.note,
    };
  } catch {
    return { refinedSentence: draftSentence, usedLlm: false, note: 'Offline or backend unreachable' };
  }
}

export function detectScriptLanguage(text: string): SupportedLanguage | null {
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  return null;
}

function normalizePhraseForLookup(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[?.!,।|]+$/g, '')
    .replace(/\s+/g, ' ');
}

export function lookupRuleTranslationToEnglish(
  text: string,
  sourceLanguage?: SupportedLanguage
): string | null {
  const normalized = normalizePhraseForLookup(text);
  if (!normalized) return null;
  const detected = detectScriptLanguage(text);
  const langs: Array<'te' | 'hi'> =
    sourceLanguage === 'te' || detected === 'te'
      ? ['te']
      : sourceLanguage === 'hi' || detected === 'hi'
        ? ['hi']
        : ['te', 'hi'];

  for (const rule of DETERMINISTIC_RULES) {
    for (const l of langs) {
      if (normalizePhraseForLookup(rule[l]) === normalized) {
        return rule.en;
      }
    }
  }
  return null;
}

export async function translateWithBackend(
  text: string,
  targetLanguage: SupportedLanguage,
  apiBaseUrl: string,
  sourceLanguage?: SupportedLanguage
): Promise<{ translatedText: string; usedLlm: boolean }> {
  const trimmed = text.trim();
  if (!trimmed) {
    return { translatedText: text, usedLlm: false };
  }
  const detected = detectScriptLanguage(trimmed);
  const effectiveSource = sourceLanguage ?? detected ?? undefined;

  if (targetLanguage === 'en' && (!effectiveSource || effectiveSource === 'en') && !detected) {
    return { translatedText: text, usedLlm: false };
  }
  if (effectiveSource && effectiveSource === targetLanguage) {
    return { translatedText: text, usedLlm: false };
  }

  // Avoid mixed-content block when an HTTPS page defaults to local HTTP backend URL.
  if (
    typeof window !== 'undefined' &&
    window.location?.protocol === 'https:' &&
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(apiBaseUrl)
  ) {
    return { translatedText: text, usedLlm: false };
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 3500) : null;

  try {
    const response = await fetch(`${apiBaseUrl}/api/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller?.signal,
      body: JSON.stringify({
        text: trimmed,
        target_language: targetLanguage,
        ...(effectiveSource ? { source_language: effectiveSource } : {}),
      }),
    });
    if (!response.ok) {
      return { translatedText: text, usedLlm: false };
    }
    const data = (await response.json()) as {
      translated_text: string;
      used_llm: boolean;
    };
    return {
      translatedText: data.translated_text || text,
      usedLlm: Boolean(data.used_llm),
    };
  } catch {
    return { translatedText: text, usedLlm: false };
  } finally {
    if (timeoutId !== null) clearTimeout(timeoutId);
  }
}
