import type { SentenceConstructionResult, SupportedLanguage } from '../types/sign';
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
    pattern: ['HELLO', 'YOU', 'HOW'],
    en: 'Hello, how are you?',
    te: 'నమస్కారం, మీరు ఎలా ఉన్నారు?',
    hi: 'नमस्ते, आप कैसे हैं?',
    alternatives: ['Hi, how are you doing?'],
    name: 'ISL Greeting + WH-Final: HELLO + YOU + HOW',
  },
  {
    pattern: ['GOOD', 'AFTERNOON'],
    en: 'Good afternoon.',
    te: 'శుభ మధ్యాహ్నం.',
    hi: 'शुभ दोपहर।',
    alternatives: ['Good afternoon!'],
    name: 'ISL Time Greeting: GOOD + AFTERNOON',
  },
  {
    pattern: ['GOOD', 'EVENING'],
    en: 'Good evening.',
    te: 'శుభ సాయంత్రం.',
    hi: 'शुभ संध्या।',
    alternatives: ['Good evening!'],
    name: 'ISL Time Greeting: GOOD + EVENING',
  },
  {
    pattern: ['GOOD', 'NIGHT'],
    en: 'Good night.',
    te: 'శుభ రాత్రి.',
    hi: 'शुभ रात्रि।',
    alternatives: ['Sleep well, good night.'],
    name: 'ISL Time Greeting: GOOD + NIGHT',
  },
  {
    pattern: ['NICE', 'MEET', 'YOU'],
    en: 'Nice to meet you.',
    te: 'మిమ్మల్ని కలవడం సంతోషంగా ఉంది.',
    hi: 'आपसे मिलकर अच्छा लगा।',
    alternatives: ['Glad to meet you.'],
    name: 'ISL Polite Introduction: NICE + MEET + YOU',
  },
  {
    pattern: ['THANK_YOU', 'VERY'],
    en: 'Thank you very much.',
    te: 'చాలా ధన్యవాదాలు.',
    hi: 'बहुत-बहुत धन्यवाद।',
    alternatives: ['Thanks a lot!'],
    name: 'ISL Emphatic Gratitude: THANK_YOU + VERY',
  },
  {
    pattern: ['YOU', 'WELCOME'],
    en: 'You are welcome.',
    te: 'మీకు స్వాగతం.',
    hi: 'आपका स्वागत है।',
    alternatives: ['Welcome!'],
    name: 'ISL Polite Response: YOU + WELCOME',
  },
  {
    pattern: ['PLEASE', 'HELP', 'ME'],
    en: 'Please help me.',
    te: 'దయచేసి నాకు సహాయం చేయండి.',
    hi: 'कृपया मेरी मदद करें।',
    alternatives: ['Could you please help me?'],
    name: 'ISL Request: PLEASE + HELP + ME',
  },
  {
    pattern: ['I', 'SORRY'],
    en: 'I am sorry.',
    te: 'నన్ను క్షమించండి.',
    hi: 'मुझे खेद है।',
    alternatives: ['Sorry about that.'],
    name: 'ISL Apology: I + SORRY',
  },
  {
    pattern: ['EXCUSE', 'ME'],
    en: 'Excuse me.',
    te: 'క్షమించండి.',
    hi: 'माफ़ कीजिए।',
    alternatives: ['Pardon me.'],
    name: 'ISL Courtesy: EXCUSE + ME',
  },
  {
    pattern: ['YES', 'I', 'UNDERSTAND'],
    en: 'Yes, I understand.',
    te: 'అవును, నాకు అర్థమైంది.',
    hi: 'हाँ, मैं समझ गया।',
    alternatives: ['Yes, I got it.'],
    name: 'ISL Comprehension: YES + I + UNDERSTAND',
  },
  {
    pattern: ['I', 'UNDERSTAND'],
    en: 'I understand.',
    te: 'నాకు అర్థమైంది.',
    hi: 'मैं समझ गया।',
    alternatives: ['Got it.'],
    name: 'ISL Comprehension: I + UNDERSTAND',
  },
  {
    pattern: ['NO', 'I', 'NO', 'UNDERSTAND'],
    en: "No, I don't understand.",
    te: 'లేదు, నాకు అర్థం కాలేదు.',
    hi: 'नहीं, मुझे समझ नहीं आया।',
    alternatives: ['Sorry, I did not understand.'],
    name: 'ISL Negation: NO + I + NO + UNDERSTAND',
  },
  {
    pattern: ['PLEASE', 'REPEAT'],
    en: 'Please repeat it.',
    te: 'దయచేసి మళ్ళీ చెప్పండి.',
    hi: 'कृपया इसे दोहराएं।',
    alternatives: ['Could you say that again?'],
    name: 'ISL Clarification: PLEASE + REPEAT',
  },
  {
    pattern: ['PLEASE', 'SPEAK', 'SLOWLY'],
    en: 'Please speak slowly.',
    te: 'దయచేసి నెమ్మదిగా మాట్లాడండి.',
    hi: 'कृपया धीरे बोलें।',
    alternatives: ['Could you slow down, please?'],
    name: 'ISL Pacing Request: PLEASE + SPEAK + SLOWLY',
  },
  {
    pattern: ['YOU', 'HELP', 'ME'],
    en: 'Can you help me?',
    te: 'మీరు నాకు సహాయం చేయగలరా?',
    hi: 'क्या आप मेरी मदद कर सकते हैं?',
    alternatives: ['Will you help me?'],
    name: 'ISL Yes/No Question: YOU + HELP + ME',
  },
  {
    pattern: ['YOU', 'GO', 'WHERE'],
    en: 'Where are you going?',
    te: 'మీరు ఎక్కడికి వెళ్తున్నారు?',
    hi: 'आप कहाँ जा रहे हैं?',
    alternatives: ['Where are you headed?'],
    name: 'ISL WH-Final: YOU + GO + WHERE',
  },
  {
    pattern: ['YOU', 'LIVE', 'WHERE'],
    en: 'Where do you live?',
    te: 'మీరు ఎక్కడ ఉంటారు?',
    hi: 'आप कहाँ रहते हैं?',
    alternatives: ['Where is your home?'],
    name: 'ISL WH-Final: YOU + LIVE + WHERE',
  },
  {
    pattern: ['YOU', 'BUSY'],
    en: 'Are you busy?',
    te: 'మీరు బిజీగా ఉన్నారా?',
    hi: 'क्या आप व्यस्त हैं?',
    alternatives: ['Are you occupied right now?'],
    name: 'ISL Yes/No Question: YOU + BUSY',
  },
  {
    pattern: ['YOU', 'FREE', 'TODAY'],
    en: 'Are you free now?',
    te: 'మీరు ఇప్పుడు ఖాళీగా ఉన్నారా?',
    hi: 'क्या आप अभी खाली हैं?',
    alternatives: ['Are you available today?'],
    name: 'ISL Yes/No Question: YOU + FREE + TODAY',
  },
  {
    pattern: ['I', 'HAPPY'],
    en: 'I am happy.',
    te: 'నేను సంతోషంగా ఉన్నాను.',
    hi: 'मैं खुश हूँ।',
    alternatives: ['Feeling happy!'],
    name: 'ISL State: I + HAPPY',
  },
  {
    pattern: ['I', 'SAD'],
    en: 'I am sad.',
    te: 'నేను బాధగా ఉన్నాను.',
    hi: 'मैं उदास हूँ।',
    alternatives: ['Feeling sad.'],
    name: 'ISL State: I + SAD',
  },
  {
    pattern: ['I', 'TIRED'],
    en: 'I am tired.',
    te: 'నేను అలసిపోయాను.',
    hi: 'मैं थका हुआ हूँ।',
    alternatives: ['I need to rest.'],
    name: 'ISL State: I + TIRED',
  },
  {
    pattern: ['I', 'HUNGRY'],
    en: 'I am hungry.',
    te: 'నాకు ఆకలిగా ఉంది.',
    hi: 'मुझे भूख लगी है।',
    alternatives: ['I would like something to eat.'],
    name: 'ISL State: I + HUNGRY',
  },
  {
    pattern: ['I', 'THIRSTY'],
    en: 'I am thirsty.',
    te: 'నాకు దాహంగా ఉంది.',
    hi: 'मुझे प्यास लगी है।',
    alternatives: ['I need some water.'],
    name: 'ISL State: I + THIRSTY',
  },
  {
    pattern: ['I', 'WATER', 'NEED'],
    en: 'I need water.',
    te: 'నాకు నీళ్ళు కావాలి.',
    hi: 'मुझे पानी चाहिए।',
    alternatives: ['Please give me water.'],
    name: 'ISL SOV: I + WATER + NEED',
  },
  {
    pattern: ['YOU', 'EAT'],
    en: 'Have you eaten?',
    te: 'మీరు భోజనం చేశారా?',
    hi: 'क्या आपने खाना खाया?',
    alternatives: ['Did you eat?'],
    name: 'ISL Yes/No Question: YOU + EAT',
  },
  {
    pattern: ['COME', 'HERE'],
    en: 'Come here.',
    te: 'ఇక్కడికి రండి.',
    hi: 'यहाँ आइए।',
    alternatives: ['Please come here.'],
    name: 'ISL Directive: COME + HERE',
  },
  {
    pattern: ['PLEASE', 'SIT'],
    en: 'Please sit down.',
    te: 'దయచేసి కూర్చోండి.',
    hi: 'कृपया बैठ जाइए।',
    alternatives: ['Have a seat, please.'],
    name: 'ISL Request: PLEASE + SIT',
  },
  {
    pattern: ['PLEASE', 'STAND'],
    en: 'Please stand up.',
    te: 'దయచేసి నిలబడండి.',
    hi: 'कृपया खड़े हो जाइए।',
    alternatives: ['Could you stand up, please?'],
    name: 'ISL Request: PLEASE + STAND',
  },
  {
    pattern: ['ME', 'WAIT'],
    en: 'Wait for me.',
    te: 'నా కోసం ఆగండి.',
    hi: 'मेरा इंतज़ार करें।',
    alternatives: ['Please wait for me.'],
    name: 'ISL SOV Request: ME + WAIT',
  },
  {
    pattern: ['WE', 'GO'],
    en: "Let's go.",
    te: 'మనం వెళ్దాం.',
    hi: 'चलो चलते हैं।',
    alternatives: ['We are going.'],
    name: 'ISL Collective Action: WE + GO',
  },
  {
    pattern: ['STOP', 'HERE'],
    en: 'Stop here.',
    te: 'ఇక్కడే ఆపండి.',
    hi: 'यहीं रुकिए।',
    alternatives: ['Please stop here.'],
    name: 'ISL Directive: STOP + HERE',
  },
  {
    pattern: ['TIME', 'WHAT'],
    en: 'What time is it?',
    te: 'ఇప్పుడు సమయం ఎంత అయింది?',
    hi: 'क्या समय हुआ है?',
    alternatives: ['Could you tell me the time?'],
    name: 'ISL WH-Final Time: TIME + WHAT',
  },
  {
    pattern: ['I', 'LATE'],
    en: 'I am getting late.',
    te: 'నాకు ఆలస్యం అవుతోంది.',
    hi: 'मुझे देर हो रही है।',
    alternatives: ['I am running late.'],
    name: 'ISL State: I + LATE',
  },
  {
    pattern: ['SEE', 'YOU', 'TOMORROW'],
    en: 'See you tomorrow.',
    te: 'రేపు కలుద్దాం.',
    hi: 'कल मिलते हैं।',
    alternatives: ['Until tomorrow!'],
    name: 'ISL Farewell: SEE + YOU + TOMORROW',
  },
  {
    pattern: ['SEE', 'YOU', 'LATER'],
    en: 'See you later.',
    te: 'తర్వాత కలుద్దాం.',
    hi: 'बाद में मिलते हैं।',
    alternatives: ['Catch up later!'],
    name: 'ISL Farewell: SEE + YOU + LATER',
  },
  {
    pattern: ['I', 'NO', 'FEEL', 'GOOD'],
    en: 'I am not feeling well.',
    te: 'నాకు ఆరోగ్యం బాగాలేదు.',
    hi: 'मेरी तबीयत ठीक नहीं है।',
    alternatives: ['I feel unwell.'],
    name: 'ISL Health Negation: I + NO + FEEL + GOOD',
  },
  {
    pattern: ['PLEASE', 'FRIEND', 'CALL'],
    en: 'Please call my friend.',
    te: 'దయచేసి నా స్నేహితుడికి ఫోన్ చేయండి.',
    hi: 'कृपया मेरे दोस्त को कॉल करें।',
    alternatives: ['Contact my friend, please.'],
    name: 'ISL Request: PLEASE + FRIEND + CALL',
  },
  {
    pattern: ['NO', 'WORRY'],
    en: "Don't worry.",
    te: 'చింతించకండి.',
    hi: 'चिंता मत करो।',
    alternatives: ['Everything is fine, no worries.'],
    name: 'ISL Reassurance: NO + WORRY',
  },
  {
    pattern: ['NICE', 'DAY'],
    en: 'Have a nice day.',
    te: 'మీ రోజు శుభప్రదంగా ఉండాలి.',
    hi: 'आपका दिन शुभ हो।',
    alternatives: ['Wishing you a great day!'],
    name: 'ISL Farewell: NICE + DAY',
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

export function buildSentenceFromTokens(rawTokens: string[]): SentenceConstructionResult {
  const tokens = rawTokens.map((t) => t.trim().toUpperCase()).filter(Boolean);

  if (tokens.length === 0) {
    return {
      tokens: [],
      suggestedSentence: '',
      alternatives: [],
      translations: { en: '', te: '', hi: '' },
      ruleApplied: 'No ISL signs recognized yet',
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

  // Heuristic ISL Topic-Comment / SOV / WH-final -> English SVO
  const collapsedTokens = collapseFingerspelledRuns(tokens);
  const isFingerspelled = collapsedTokens.length !== tokens.length;
  const enWords = [...collapsedTokens];
  const hasSubjectI = enWords[0] === 'I';
  const lastToken = enWords[enWords.length - 1];
  const isVerbLast = ['WANT', 'NEED', 'LEARN'].includes(lastToken);
  const isWhLast = ['WHAT', 'WHERE', 'HOW'].includes(lastToken);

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
