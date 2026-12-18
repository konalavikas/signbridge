import type { SentenceConstructionResult, SupportedLanguage } from '../types/sign';
import { ASL_DICTIONARY } from '../data/aslDictionary';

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
    name: 'ASL Topic-Comment: I + WATER + WANT',
  },
  {
    pattern: ['WATER', 'I', 'WANT'],
    en: 'I want some water.',
    te: 'నాకు కొంచెం నీళ్ళు కావాలి.',
    hi: 'मुझे थोड़ा पानी चाहिए।',
    alternatives: ['Water, I want some.', 'Could I have water?'],
    name: 'ASL Topic-Comment: WATER (Topic) + I + WANT',
  },
  {
    pattern: ['WATER', 'WANT'],
    en: 'I want some water.',
    te: 'నాకు నీళ్ళు కావాలి.',
    hi: 'मुझे पानी चाहिए।',
    alternatives: ['Please give me water.', 'May I have water?'],
    name: 'ASL Pro-Drop: Object + WANT',
  },
  {
    pattern: ['I', 'FOOD', 'WANT'],
    en: 'I want some food.',
    te: 'నాకు భోజనం కావాలి.',
    hi: 'मुझे खाना चाहिए।',
    alternatives: ['I would like to eat.', 'I need food.'],
    name: 'ASL Topic-Comment: I + FOOD + WANT',
  },
  {
    pattern: ['I', 'HELP', 'NEED'],
    en: 'I need help.',
    te: 'నాకు సహాయం కావాలి.',
    hi: 'मुझे मदद चाहिए।',
    alternatives: ['Please help me.', 'Could you assist me?'],
    name: 'ASL Topic-Comment: I + HELP + NEED',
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
    name: 'ASL Topic-Comment: I + DOCTOR + NEED',
  },
  {
    pattern: ['I', 'PAIN'],
    en: 'I am in pain.',
    te: 'నాకు నొప్పిగా ఉంది.',
    hi: 'मुझे दर्द हो रहा है।',
    alternatives: ['It hurts.', 'I need medical help for pain.'],
    name: 'ASL State Expression: I + PAIN',
  },
  {
    pattern: ['BATHROOM', 'WHERE'],
    en: 'Where is the bathroom?',
    te: 'బాత్రూమ్ ఎక్కడ ఉంది?',
    hi: 'शौचालय कहाँ है?',
    alternatives: ['Could you direct me to the restroom?', 'Where is the washroom?'],
    name: 'ASL WH-Final: BATHROOM + WHERE',
  },
  {
    pattern: ['HELLO', 'NAME', 'WHAT'],
    en: 'Hello, what is your name?',
    te: 'నమస్కారం, మీ పేరు ఏమిటి?',
    hi: 'नमस्ते, आपका नाम क्या है?',
    alternatives: ['Hi! May I know your name?'],
    name: 'ASL Greeting + WH-Final',
  },
  {
    pattern: ['YOU', 'NAME', 'WHAT'],
    en: 'What is your name?',
    te: 'మీ పేరు ఏమిటి?',
    hi: 'आपका नाम क्या है?',
    alternatives: ['May I ask your name?'],
    name: 'ASL WH-Final: YOU + NAME + WHAT',
  },
  {
    pattern: ['HELLO', 'I', 'HELP', 'NEED'],
    en: 'Hello, I need help.',
    te: 'నమస్కారం, నాకు సహాయం కావాలి.',
    hi: 'नमस्ते, मुझे मदद चाहिए।',
    alternatives: ['Hello, could you please help me?'],
    name: 'ASL Greeting + Request',
  },
  {
    pattern: ['BUS', 'STOP', 'WHERE'],
    en: 'Where is the bus stop?',
    te: 'బస్ స్టాప్ ఎక్కడ ఉంది?',
    hi: 'बस स्टॉप कहाँ है?',
    alternatives: ['Could you show me the bus stop?'],
    name: 'ASL WH-Final: BUS + STOP + WHERE',
  },
  {
    pattern: ['THANK_YOU'],
    en: 'Thank you.',
    te: 'ధన్యవాదాలు.',
    hi: 'धन्यवाद।',
    alternatives: ['Thank you very much.', 'Thanks!'],
    name: 'Single-sign ASL expression',
  },
  {
    pattern: ['I', 'KNOW'],
    en: 'I know.',
    te: 'నాకు తెలుసు.',
    hi: 'मुझे पता है।',
    alternatives: ['Yes, I know.', 'I understand.'],
    name: 'ASL Cognitive: I + KNOW',
  },
  {
    pattern: ['KNOW'],
    en: 'I know.',
    te: 'నాకు తెలుసు.',
    hi: 'मुझे पता है।',
    alternatives: ['I know about that.'],
    name: 'ASL Pro-Drop: KNOW',
  },
  {
    pattern: ['I', 'NO', 'KNOW'],
    en: "I don't know.",
    te: 'నాకు తెలియదు.',
    hi: 'मुझे नहीं पता।',
    alternatives: ['I am not sure.'],
    name: 'ASL Negation: I + NO + KNOW',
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
];

function lookupTokenMeaning(gloss: string, lang: SupportedLanguage): string {
  if (/^[A-Z]$/.test(gloss)) {
    return gloss === 'I' ? 'I' : gloss.toLowerCase();
  }
  const entry = ASL_DICTIONARY.find((item) => item.gloss === gloss);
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

export function buildSentenceFromTokens(rawTokens: string[]): SentenceConstructionResult {
  const tokens = rawTokens.map((t) => t.trim().toUpperCase()).filter(Boolean);

  if (tokens.length === 0) {
    return {
      tokens: [],
      suggestedSentence: '',
      alternatives: [],
      translations: { en: '', te: '', hi: '' },
      ruleApplied: 'No ASL signs recognized yet',
      usedLlmRefinement: false,
    };
  }

  const exactMatch = DETERMINISTIC_RULES.find(
    (rule) =>
      rule.pattern.length === tokens.length &&
      rule.pattern.every((p, idx) => p === tokens[idx])
  );

  if (exactMatch) {
    return {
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
    };
  }

  // Heuristic ASL Topic-Comment / WH-final -> English SVO
  const collapsedTokens = collapseFingerspelledRuns(tokens);
  const isFingerspelled = collapsedTokens.length !== tokens.length;
  const enWords = [...collapsedTokens];
  const hasSubjectI = enWords[0] === 'I';
  const lastToken = enWords[enWords.length - 1];
  const isVerbLast = ['WANT', 'NEED', 'LEARN'].includes(lastToken);
  const isWhLast = ['WHAT', 'WHERE', 'HOW'].includes(lastToken);

  let suggestedEn = '';
  let ruleApplied = isFingerspelled
    ? 'One-handed ASL A–Z fingerspelling composition'
    : 'ASL gloss-to-English composition';

  if (hasSubjectI && enWords.length === 3 && isVerbLast) {
    const obj = lookupTokenMeaning(enWords[1], 'en').toLowerCase();
    const verb = lookupTokenMeaning(enWords[2], 'en').toLowerCase();
    suggestedEn = `I ${verb} ${obj}.`;
    ruleApplied = 'Heuristic ASL Topic-Comment → English SVO';
  } else if (enWords.length >= 2 && isWhLast) {
    const whRaw = lookupTokenMeaning(lastToken, 'en');
    const wh = whRaw.charAt(0).toUpperCase() + whRaw.slice(1);
    const rest = enWords
      .slice(0, -1)
      .map((t) => lookupTokenMeaning(t, 'en'))
      .join(' ');
    suggestedEn = `${wh} is ${rest}?`;
    ruleApplied = 'Heuristic ASL WH-Final → Question';
  } else {
    const mapped = enWords.map((t) => lookupTokenMeaning(t, 'en'));
    const joined = mapped.join(' ');
    suggestedEn =
      (joined.charAt(0).toUpperCase() + joined.slice(1)).replace(/\bi\b/g, 'I') + '.';
  }

  const teJoined = collapsedTokens.map((t) => lookupTokenMeaning(t, 'te')).join(' ');
  const hiJoined = collapsedTokens.map((t) => lookupTokenMeaning(t, 'hi')).join(' ');

  return {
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
  };
}

function cleanAdjacentDuplicates(items: string[]): string[] {
  const result: string[] = [];
  for (const item of items) {
    if (result[result.length - 1] !== item) {
      result.push(item);
    }
  }
  return result;
}

export function refineSentenceLocally(tokens: string[], draftSentence: string): string {
  const cleanTokens = cleanAdjacentDuplicates(
    tokens.map((t) => t.trim().toUpperCase()).filter(Boolean)
  );
  const rawDraft = draftSentence.trim();
  const dedupedWords = cleanAdjacentDuplicates(
    rawDraft.split(/\s+/).filter(Boolean)
  );
  const dedupedDraft = dedupedWords.join(' ');

  if (cleanTokens.length > 0) {
    const built = buildSentenceFromTokens(cleanTokens);
    const derivedFromTokens = buildSentenceFromTokens(
      cleanAdjacentDuplicates(tokens.map((t) => t.trim().toUpperCase()).filter(Boolean))
    ).suggestedSentence;
    const isCustomUserEdit =
      rawDraft.length > 0 &&
      dedupedDraft.toLowerCase().replace(/[.!?]+$/, '') !==
        derivedFromTokens.toLowerCase().replace(/[.!?]+$/, '');
    if (!isCustomUserEdit && built.suggestedSentence) {
      return built.suggestedSentence;
    }
  }

  let polished = dedupedDraft
    .replace(/\s+/g, ' ')
    .replace(/\bi\b/g, 'I')
    .replace(/^i want water\.?$/i, 'I want some water.')
    .replace(/^i need help\.?$/i, 'I need help.')
    .replace(/^where is bathroom\??$/i, 'Where is the bathroom?')
    .replace(/^bathroom where\??$/i, 'Where is the bathroom?')
    .replace(/^what is your name\??$/i, 'What is your name?')
    .replace(/^you name what\??$/i, 'What is your name?')
    .replace(/^you do how\??$/i, 'How are you doing?')
    .replace(/^how you doing\??$/i, 'How are you doing?')
    .replace(/^i fine\.?$/i, 'I am fine.')
    .trim();

  if (!polished) return draftSentence;

  polished = polished.charAt(0).toUpperCase() + polished.slice(1);
  if (!/[.!?]$/.test(polished)) {
    const isQuestion = /^(what|where|how|who|when|why|can|could|would|do|does|did|is|are|may)\b/i.test(
      polished
    );
    polished += isQuestion ? '?' : '.';
  }
  return polished;
}

export async function refineSentenceWithBackend(
  tokens: string[],
  draftSentence: string,
  apiBaseUrl: string
): Promise<{ refinedSentence: string; usedLlm: boolean; note?: string }> {
  const localRefined = refineSentenceLocally(tokens, draftSentence);
  const isRemoteHost =
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1';
  const pointsToLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(
    apiBaseUrl.trim()
  );

  if (isRemoteHost && pointsToLocalhost) {
    return {
      refinedSentence: localRefined,
      usedLlm: false,
      note: 'Refined locally using built-in sign grammar rules.',
    };
  }

  try {
    const response = await fetch(`${apiBaseUrl}/api/refine-sentence`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tokens, draft_sentence: draftSentence }),
    });
    if (!response.ok) {
      return {
        refinedSentence: localRefined,
        usedLlm: false,
        note: 'Refined locally using built-in sign grammar rules.',
      };
    }
    const data = (await response.json()) as {
      refined_sentence: string;
      used_llm: boolean;
      note?: string;
    };
    const backendText = data.refined_sentence || localRefined;
    return {
      refinedSentence:
        !data.used_llm && backendText.trim() === draftSentence.trim()
          ? localRefined
          : backendText,
      usedLlm: Boolean(data.used_llm),
      note: data.note || (data.used_llm ? 'Refined with AI backend.' : 'Refined locally using built-in sign grammar rules.'),
    };
  } catch {
    return {
      refinedSentence: localRefined,
      usedLlm: false,
      note: 'Refined locally using built-in sign grammar rules.',
    };
  }
}

export async function translateWithBackend(
  text: string,
  targetLanguage: SupportedLanguage,
  apiBaseUrl: string
): Promise<{ translatedText: string; usedLlm: boolean }> {
  if (!text.trim() || targetLanguage === 'en') {
    return { translatedText: text, usedLlm: false };
  }
  try {
    const response = await fetch(`${apiBaseUrl}/api/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, target_language: targetLanguage }),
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
  }
}
