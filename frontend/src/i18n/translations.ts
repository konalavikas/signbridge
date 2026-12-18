import { useSettingsStore } from '../stores/useSettingsStore';
import type { SupportedLanguage } from '../types/sign';

export interface AppTranslations {
  nav: {
    home: string;
    translate: string;
    conversation: string;
    tutor: string;
    dictionary: string;
    emergency: string;
    calibration: string;
    history: string;
    settings: string;
    about: string;
  };
  headerFooter: {
    skipToMain: string;
    online: string;
    offline: string;
    tagline: string;
    footerNote: string;
    switchDark: string;
    switchLight: string;
  };
  hero: {
    badgeIsl: string;
    badgeAsl: string;
    tagline: string;
    descPrefix: string;
    descMid: string;
    ctaTranslate: string;
    ctaChat: string;
    ctaAcademy: string;
  };
  home: {
    sec2Tag: string;
    sec2Title: string;
    sec2Desc: string;
    launchTranslator: string;
    calibrateCamera: string;
    sec3Tag: string;
    sec3Title: string;
    sec3Desc: string;
    sec3Open: string;
    sec4Tag: string;
    sec4Title: string;
    sec4Desc: string;
    sec4Open: string;
    sec5Tag: string;
    sec5Title: string;
    sec5Desc: string;
    sec5Btn: string;
    sec6Tag: string;
    sec6Title: string;
    sec6DescPrefix: string;
    sec6Btn: string;
    sec7Tag: string;
    sec7Title: string;
    steps: Array<{ step: string; title: string; desc: string }>;
    sec8Tag: string;
    sec8Title: string;
    sec8Link: string;
    noFakeTitle: string;
    noFakeDesc: string;
    privacyTitle: string;
    privacyDesc: string;
    sec9Tag: string;
    sec9Title: string;
    sec9Desc: string;
    submitFeedback: string;
    submitting: string;
  };
  translator: {
    title: string;
    subtitleIsl: string;
    subtitleAsl: string;
    wordsBtn: string;
    testVoice: string;
    autoSentence: string;
    speakEachWord: string;
    detectedSentence: string;
    refineSpeakBtn: string;
    mascotTitle: string;
    mascotNote: string;
  };
  builder: {
    title: string;
    rule: string;
    tokensLabel: string;
    noTokens: string;
    sentenceLabel: string;
    sentencePlaceholder: string;
    alternatives: string;
    confirmBtn: string;
    confirmedBtn: string;
    speakBtn: string;
    copyBtn: string;
    copiedBtn: string;
    refineBtn: string;
    refiningBtn: string;
    undoBtn: string;
    clearBtn: string;
  };
  conversation: {
    title: string;
    subtitleIsl: string;
    subtitleAsl: string;
    deafSide: string;
    hearingSide: string;
    speakOrType: string;
    useMic: string;
    listening: string;
    quickPhrases: string;
    sendBtnIsl: string;
    sendBtnAsl: string;
    timelineTitle: string;
    clearConv: string;
    noMessages: string;
    deafLabel: string;
    hearingLabel: string;
    replayAudio: string;
    replaySignsIsl: string;
    replaySignsAsl: string;
  };
  pages: {
    tutorIslTitle: string;
    tutorAslTitle: string;
    tutorSubtitle: string;
    dictTitle: string;
    dictSubtitle: string;
    emergencyTitle: string;
    emergencyDesc: string;
    calibrationTitle: string;
    calibrationSubtitle: string;
    historyTitle: string;
    historyEmpty: string;
    historySubtitle: string;
    settingsTitle: string;
    settingsSubtitle: string;
    aboutTitle: string;
  };
}

const EN: AppTranslations = {
  nav: {
    home: 'Home',
    translate: 'Live Translator',
    conversation: 'Two-Way Chat',
    tutor: 'Sign Academy',
    dictionary: 'Dictionary',
    emergency: 'Emergency',
    calibration: 'Calibration',
    history: 'History',
    settings: 'Settings',
    about: 'About',
  },
  headerFooter: {
    skipToMain: 'Skip to main content',
    online: 'Online',
    offline: 'Offline',
    tagline: 'Every Sign Matters. Every Voice Deserves to Be Heard.',
    footerNote: 'Local-first landmark processing • WCAG 2.2 AA targeted • ISL & ASL Two-Way Support',
    switchDark: 'Switch to Dark mode',
    switchLight: 'Switch to Light mode',
  },
  hero: {
    badgeIsl: 'Indian Sign Language (ISL)',
    badgeAsl: 'American Sign Language (ASL)',
    tagline: 'Every Sign Matters. Every Voice Deserves to Be Heard.',
    descPrefix: 'Supports Indian Sign Language (ISL) with a searchable A–Z Google Drive video dictionary alongside',
    descMid: 'American Sign Language (ASL) real-time MediaPipe recognition',
    ctaTranslate: 'Start ASL Translation',
    ctaChat: 'Two-Way Live Chat',
    ctaAcademy: 'ASL Academy',
  },
  home: {
    sec2Tag: '02 · Real-Time Studio',
    sec2Title: 'Start ASL Translation',
    sec2Desc:
      'Open the camera studio to sign ASL words, sentences, numbers (1–10), and official one-handed ASL A–Z fingerspelling with confidence scoring, unknown-sign protection, and correction reporting.',
    launchTranslator: 'Launch Live Translator',
    calibrateCamera: 'Calibrate Camera',
    sec3Tag: '03 · Deaf to Hearing',
    sec3Title: 'ASL to Text & Speech',
    sec3Desc:
      'MediaPipe Hand, Pose, and Face landmarks run locally in your browser. Static and dynamic ASL glosses are ordered using ASL Topic-Comment / WH-final grammar rules and spoken aloud via Speech Synthesis.',
    sec3Open: 'Open ASL to Text & Speech',
    sec4Tag: '04 · Hearing to Deaf',
    sec4Title: 'Text & Speech to ASL',
    sec4Desc:
      'Type or speak in the Two-Way Live Communication workspace. SignBridge AI structures the phrase into authentic ASL gloss sequence order (WH-final & Topic-Comment), removes English filler words, and plays sequential 3D ASL demonstrations.',
    sec4Open: 'Open Text & Speech to ASL',
    sec5Tag: '05 · Guided Curriculum',
    sec5Title: 'Learn American Sign Language',
    sec5Desc:
      'Explore the ASL Learning Academy featuring one-handed ASL A–Z fingerspelling, ASL numbers 1–10, everyday phrases, emergency signs, ASL sentence construction drills, and interactive quizzes.',
    sec5Btn: 'Enter ASL Academy',
    sec6Tag: '06 · Dual Dictionary',
    sec6Title: 'ISL Video Library & ASL Dictionary',
    sec6DescPrefix:
      'Browse the searchable A–Z Indian Sign Language (ISL) Google Drive video library (27 folders) alongside',
    sec6Btn: 'Browse ISL & ASL Dictionary',
    sec7Tag: '07 · Architecture',
    sec7Title: 'How It Works',
    steps: [
      {
        step: '01',
        title: 'Capture Landmarks',
        desc: 'MediaPipe extracts 21-point hand landmarks, upper-body pose anchors, and face blendshapes locally.',
      },
      {
        step: '02',
        title: 'Classify ASL Signs',
        desc: 'Temporal smoothing and ONNX/geometric classifiers match authentic ASL signs and one-handed A–Z.',
      },
      {
        step: '03',
        title: 'Apply ASL Grammar',
        desc: 'Tokens are ordered via ASL Topic-Comment & WH-final syntax into natural English sentences.',
      },
      {
        step: '04',
        title: 'Speak & Sync Live',
        desc: 'Output is spoken via Web Speech API and optionally converted across English, Telugu, and Hindi.',
      },
    ],
    sec8Tag: '08 · Mission & Ethics',
    sec8Title: 'About the Project',
    sec8Link: 'Read Technical Honesty & Architecture',
    noFakeTitle: 'No Fabricated Accuracy',
    noFakeDesc:
      'Includes reproducible training scripts for reviewed datasets and transparent confidence reporting.',
    privacyTitle: 'Privacy First',
    privacyDesc:
      'Webcam frames stay in-browser. Only consented text corrections or feedback are saved when opted in.',
    sec9Tag: '09 · Community Validation',
    sec9Title: 'Contact and Feedback',
    sec9Desc:
      'Report sign variations, corrections, or accessibility suggestions to help improve SignBridge AI.',
    submitFeedback: 'Submit Feedback',
    submitting: 'Submitting...',
  },
  translator: {
    title: 'Live AI Sign Language Translator',
    subtitleIsl:
      'Indian Sign Language (ISL) — Custom calibrated ISL gestures match via local DTW alongside base real-time MediaPipe tracking and A–Z Drive video lookup.',
    subtitleAsl:
      'American Sign Language (ASL) — Sign words, numbers (1–10), or one-handed A–Z letters, then lower your hands briefly to finalize and speak.',
    wordsBtn: 'Words & Sentences',
    testVoice: 'Test Voice',
    autoSentence: 'Auto-Sentence on Pause',
    speakEachWord: 'Speak Each Word',
    detectedSentence: 'Detected Sentence',
    refineSpeakBtn: 'Refine & Speak Sentence',
    mascotTitle: 'AI Assistant Mascot',
    mascotNote: 'Visual companion • MediaPipe tracks signs',
  },
  builder: {
    title: 'Intelligent AI Sentence Builder',
    rule: 'Rule:',
    tokensLabel: 'Recognized Sign Tokens (Preserved for transparency)',
    noTokens: 'No signs buffered yet. Sign in front of the camera or add tokens manually.',
    sentenceLabel: 'Suggested & Editable Sentence (English)',
    sentencePlaceholder: 'Constructed sentence will appear here...',
    alternatives: 'Alternatives:',
    confirmBtn: 'Confirm Sentence',
    confirmedBtn: 'Confirmed',
    speakBtn: 'Speak',
    copyBtn: 'Copy',
    copiedBtn: 'Copied',
    refineBtn: 'Refine Grammar',
    refiningBtn: 'Refining...',
    undoBtn: 'Undo',
    clearBtn: 'Clear',
  },
  conversation: {
    title: 'Real-Time Two-Way Conversation',
    subtitleIsl:
      'Indian Sign Language (ISL) — Calibrated gestures & Sign-to-Speech on the left; Speech/Text-to-ISL Drive videos & visual gloss replay on the right.',
    subtitleAsl:
      'American Sign Language (ASL) — Split-screen communication: ASL-to-Speech on the left, Speech/Text-to-ASL on the right.',
    deafSide: "Deaf Signer's Side",
    hearingSide: "Hearing Person's Side",
    speakOrType: 'Speak or Type Reply',
    useMic: 'Use Microphone',
    listening: 'Listening...',
    quickPhrases: 'Quick phrases:',
    sendBtnIsl: 'Send & Show ISL References',
    sendBtnAsl: 'Send & Show ASL Signs',
    timelineTitle: 'Conversation Timeline',
    clearConv: 'Clear Conversation',
    noMessages: 'No messages yet. Confirm a signed sentence or send a spoken/typed reply to start.',
    deafLabel: 'Deaf Signer',
    hearingLabel: 'Hearing Speaker',
    replayAudio: 'Replay Audio',
    replaySignsIsl: 'Replay Signs & ISL Folders',
    replaySignsAsl: 'Replay ASL Signs',
  },
  pages: {
    tutorIslTitle: 'ISL Sign Academy',
    tutorAslTitle: 'ASL Learning Academy',
    tutorSubtitle:
      'Learn sign language interactively with 360° 3D sign playback, Google Drive & @ISLRTC videos, and practice.',
    dictTitle: 'SignBridge Dual Dictionary (ISL & ASL)',
    dictSubtitle:
      'Explore searchable Indian Sign Language (ISL) video folders, @ISLRTC object videos, and 3D signs.',
    emergencyTitle: 'Emergency Communication Board (Works Offline Without Camera)',
    emergencyDesc:
      'This board helps you communicate urgent needs quickly in person. It is not an emergency dispatch system (e.g., 112/911) or a replacement for professional medical interpretation.',
    calibrationTitle: 'Personal AI Calibration',
    calibrationSubtitle:
      "Adapt recognition to your own signing style using local landmark samples stored only in your browser's IndexedDB.",
    historyTitle: 'Saved Conversation History',
    historyEmpty: 'No saved conversations',
    historySubtitle: 'Conversations are not stored unless you opt in to local storage.',
    settingsTitle: 'Accessibility, Voice & Privacy Settings',
    settingsSubtitle: 'Customize display theme, text scale, voice language, and privacy preferences.',
    aboutTitle: 'About SignBridge AI & Architecture',
  },
};

const TE: AppTranslations = {
  nav: {
    home: 'హోమ్',
    translate: 'లైవ్ అనువాదకుడు',
    conversation: 'రెండు-వైపుల చాట్',
    tutor: 'సైన్ అకాడమీ',
    dictionary: 'నిఘంటువు',
    emergency: 'అత్యవసరం',
    calibration: 'కాలిబ్రేషన్',
    history: 'చరిత్ర',
    settings: 'సెట్టింగ్‌లు',
    about: 'గురించి',
  },
  headerFooter: {
    skipToMain: 'ప్రధాన విషయానికి వెళ్ళండి',
    online: 'ఆన్‌లైన్',
    offline: 'ఆఫ్‌లైన్',
    tagline: 'ప్రతి సంజ్ఞ ముఖ్యం. ప్రతి గొంతు వినబడాలి.',
    footerNote: 'బ్రౌజర్‌లోనే స్థానిక ప్రాసెసింగ్ • WCAG 2.2 AA • ISL & ASL రెండు-వైపుల మద్దతు',
    switchDark: 'డార్క్ మోడ్‌కు మారండి',
    switchLight: 'లైట్ మోడ్‌కు మారండి',
  },
  hero: {
    badgeIsl: 'భారతీయ సంకేత భాష (ISL)',
    badgeAsl: 'అమెరికన్ సంకేత భాష (ASL)',
    tagline: 'ప్రతి సంజ్ఞ ముఖ్యం. ప్రతి గొంతు వినబడాలి.',
    descPrefix: 'శోధించదగిన A–Z Google Drive వీడియో నిఘంటువుతో భారతీయ సంకేత భాష (ISL) మరియు',
    descMid: 'అమెరికన్ సంకేత భాష (ASL) రియల్-టైమ్ MediaPipe గుర్తింపుకు మద్దతు ఇస్తుంది',
    ctaTranslate: 'అనువాదం ప్రారంభించండి',
    ctaChat: 'రెండు-వైపుల లైవ్ చాట్',
    ctaAcademy: 'సైన్ అకాడమీ',
  },
  home: {
    sec2Tag: '02 · రియల్-టైమ్ స్టూడియో',
    sec2Title: 'లైవ్ సైన్ అనువాదం ప్రారంభించండి',
    sec2Desc:
      'పదాలు, వాక్యాలు, అంకెలు (1–10), మరియు A–Z అక్షరాలను నమ్మకమైన స్కోర్‌తో కెమెరా ద్వారా గుర్తించడానికి స్టూడియోను తెరవండి.',
    launchTranslator: 'లైవ్ అనువాదకుడిని తెరవండి',
    calibrateCamera: 'కెమెరా కాలిబ్రేట్ చేయండి',
    sec3Tag: '03 · సంజ్ఞ నుండి మాట',
    sec3Title: 'సంకేత భాష నుండి టెక్స్ట్ & వాయిస్',
    sec3Desc:
      'MediaPipe హ్యాండ్, పోజ్ మరియు ఫేస్ ల్యాండ్‌మార్క్‌లు మీ బ్రౌజర్‌లోనే పనిచేస్తాయి. సంజ్ఞలను వ్యాకరణ నియమాలతో వాక్యాలుగా మార్చి వినిపిస్తుంది.',
    sec3Open: 'సైన్ నుండి స్పీచ్ తెరవండి',
    sec4Tag: '04 · మాట నుండి సంజ్ఞ',
    sec4Title: 'టెక్స్ట్ & వాయిస్ నుండి సంకేత భాష',
    sec4Desc:
      'రెండు-వైపుల చాట్‌లో టైప్ చేయండి లేదా మాట్లాడండి. SignBridge AI వాక్యాలను 3D సంజ్ఞలుగా మరియు Drive వీడియోలుగా చూపిస్తుంది.',
    sec4Open: 'టెక్స్ట్ నుండి సైన్ తెరవండి',
    sec5Tag: '05 · శిక్షణ పాఠ్యక్రమం',
    sec5Title: 'సంకేత భాష నేర్చుకోండి',
    sec5Desc:
      'A–Z అక్షరాలు, 1–10 అంకెలు, రోజువారీ పదాలు, అత్యవసర సంజ్ఞలు మరియు క్విజ్‌లతో సైన్ అకాడమీని అన్వేషించండి.',
    sec5Btn: 'సైన్ అకాడమీలోకి వెళ్ళండి',
    sec6Tag: '06 · ద్వంద్వ నిఘంటువు',
    sec6Title: 'ISL వీడియో లైబ్రరీ & ASL నిఘంటువు',
    sec6DescPrefix: 'శోధించదగిన A–Z ISL Google Drive వీడియో లైబ్రరీ (27 ఫోల్డర్లు) మరియు',
    sec6Btn: 'నిఘంటువు చూడండి',
    sec7Tag: '07 · పనిచేసే విధానం',
    sec7Title: 'ఇది ఎలా పనిచేస్తుంది',
    steps: [
      {
        step: '01',
        title: 'ల్యాండ్‌మార్క్‌ల సేకరణ',
        desc: 'MediaPipe 21-పాయింట్ చేతి సంజ్ఞలు, శరీర భంగిమ మరియు ముఖ కవళికలను స్థానికంగా గుర్తిస్తుంది.',
      },
      {
        step: '02',
        title: 'సంజ్ఞల వర్గీకరణ',
        desc: 'ONNX మరియు జ్యామితీయ మోడళ్లు ఖచ్చితమైన ISL/ASL సంజ్ఞలు మరియు అక్షరాలను సరిపోల్చుతాయి.',
      },
      {
        step: '03',
        title: 'వ్యాకరణ నిర్మాణం',
        desc: 'గుర్తించిన పదాలను సహజమైన వాక్యాలుగా తెలుగు, హిందీ, ఇంగ్లీష్‌లో నిర్మిస్తుంది.',
      },
      {
        step: '04',
        title: 'మాట్లాడటం & చూపడం',
        desc: 'వాయిస్ ద్వారా వినిపిస్తుంది మరియు తగిన 3D లేదా Drive వీడియో సంజ్ఞలను చూపిస్తుంది.',
      },
    ],
    sec8Tag: '08 · లక్ష్యం & నైతికత',
    sec8Title: 'ప్రాజెక్ట్ గురించి',
    sec8Link: 'ఆర్కిటెక్చర్ మరియు వివరాలను చదవండి',
    noFakeTitle: 'కల్పిత ఖచ్చితత్వం లేదు',
    noFakeDesc: 'పరీక్షించిన డేటాసెట్ శిక్షణ మరియు పారదర్శక నమ్మక స్కోర్లను చూపిస్తుంది.',
    privacyTitle: 'గోప్యతకు ప్రాధాన్యం',
    privacyDesc: 'కెమెరా ఫ్రేమ్‌లు మీ బ్రౌజర్‌లోనే ఉంటాయి. అనుమతి ఇచ్చినప్పుడు మాత్రమే టెక్స్ట్ సేవ్ అవుతుంది.',
    sec9Tag: '09 · కమ్యూనిటీ ఫీడ్‌బ్యాక్',
    sec9Title: 'సంప్రదింపు & అభిప్రాయం',
    sec9Desc: 'SignBridge AI ని మెరుగుపరచడానికి సంజ్ఞల మార్పులు లేదా సూచనలను పంపండి.',
    submitFeedback: 'ఫీడ్‌బ్యాక్ పంపండి',
    submitting: 'పంపుతోంది...',
  },
  translator: {
    title: 'లైవ్ AI సంకేత భాష అనువాదకుడు',
    subtitleIsl:
      'భారతీయ సంకేత భాష (ISL) — కాలిబ్రేట్ చేసిన ISL సంజ్ఞలు మరియు MediaPipe ట్రాకింగ్ + Drive వీడియో శోధన.',
    subtitleAsl:
      'అమెరికన్ సంకేత భాష (ASL) — పదాలు, అంకెలు (1–10) లేదా A–Z సంజ్ఞలు చేసి చేతులు కిందకి దించి వాక్యం పూర్తి చేయండి.',
    wordsBtn: 'పదాలు & వాక్యాలు',
    testVoice: 'వాయిస్ పరీక్షించండి',
    autoSentence: 'విరామంలో స్వయంచాలక వాక్యం',
    speakEachWord: 'ప్రతి పదాన్ని చదవండి',
    detectedSentence: 'గుర్తించిన వాక్యం',
    refineSpeakBtn: 'వ్యాకరణం మెరుగుపరిచి చదవండి',
    mascotTitle: 'AI సహాయక మస్కట్',
    mascotNote: 'దృశ్య సహాయకుడు • MediaPipe సంజ్ఞలను ట్రాక్ చేస్తుంది',
  },
  builder: {
    title: 'తెలివైన AI వాక్య నిర్మాణి',
    rule: 'నియమం:',
    tokensLabel: 'గుర్తించిన సంజ్ఞ టోకెన్లు',
    noTokens: 'ఇంకా సంజ్ఞలు లేవు. కెమెరా ముందు సంజ్ఞ చేయండి లేదా మాన్యువల్‌గా కలపండి.',
    sentenceLabel: 'సూచించిన & సవరించదగిన వాక్యం',
    sentencePlaceholder: 'నిర్మించిన వాక్యం ఇక్కడ కనిపిస్తుంది...',
    alternatives: 'ప్రత్యామ్నాయాలు:',
    confirmBtn: 'వాక్యాన్ని నిర్ధారించండి',
    confirmedBtn: 'నిర్ధారించబడింది',
    speakBtn: 'మాట్లాడు',
    copyBtn: 'కాపీ',
    copiedBtn: 'కాపీ అయింది',
    refineBtn: 'వ్యాకరణం సరిదిద్దు',
    refiningBtn: 'సరిదిద్దుతోంది...',
    undoBtn: 'వెనక్కి',
    clearBtn: 'తుడిచివేయి',
  },
  conversation: {
    title: 'రియల్-టైమ్ రెండు-వైపుల సంభాషణ',
    subtitleIsl:
      'భారతీయ సంకేత భాష (ISL) — ఎడమవైపు సంజ్ఞ నుండి మాట; కుడివైపు మాట/టెక్స్ట్ నుండి ISL Drive వీడియోలు & 3D సంజ్ఞలు.',
    subtitleAsl:
      'అమెరికన్ సంకేత భాష (ASL) — ఎడమవైపు సంజ్ఞ నుండి మాట, కుడివైపు మాట/టెక్స్ట్ నుండి సంజ్ఞలు.',
    deafSide: 'చెవిటివారి వైపు',
    hearingSide: 'వినేవారి వైపు',
    speakOrType: 'సమాధానం చెప్పండి లేదా టైప్ చేయండి',
    useMic: 'మైక్రోఫోన్ వాడండి',
    listening: 'వింటోంది...',
    quickPhrases: 'త్వరిత వాక్యాలు:',
    sendBtnIsl: 'పంపండి & ISL వీడియోలు చూపండి',
    sendBtnAsl: 'పంపండి & సంజ్ఞలు చూపండి',
    timelineTitle: 'సంభాషణ కాలక్రమం',
    clearConv: 'సంభాషణ తుడిచివేయి',
    noMessages: 'ఇంకా సందేశాలు లేవు. ప్రారంభించడానికి సంజ్ఞ లేదా టెక్స్ట్ పంపండి.',
    deafLabel: 'సంజ్ఞ చేసేవారు',
    hearingLabel: 'మాట్లాడేవారు',
    replayAudio: 'మళ్ళీ వినిపించు',
    replaySignsIsl: 'సంజ్ఞలు & Drive వీడియోలు చూపు',
    replaySignsAsl: 'సంజ్ఞలు మళ్ళీ చూపు',
  },
  pages: {
    tutorIslTitle: 'ISL అభ్యాస అకాడమీ',
    tutorAslTitle: 'ASL అభ్యాస అకాడమీ',
    tutorSubtitle:
      '360° 3D సంజ్ఞలు, Google Drive & @ISLRTC వీడియోలతో సంకేత భాషను సులభంగా నేర్చుకోండి.',
    dictTitle: 'SignBridge ద్వంద్వ నిఘంటువు (ISL & ASL)',
    dictSubtitle:
      'A–Z ISL Google Drive వీడియో ఫోల్డర్లు, @ISLRTC వస్తువుల వీడియోలు మరియు 3D సంజ్ఞలను వెతకండి.',
    emergencyTitle: 'అత్యవసర సంభాషణ బోర్డు (కెమెరా లేకుండా ఆఫ్‌లైన్‌లో పనిచేస్తుంది)',
    emergencyDesc:
      'ఈ బోర్డు అత్యవసర అవసరాలను త్వరగా తెలియజేయడానికి సహాయపడుతుంది. ఇది 112/911 సేవలకు ప్రత్యామ్నాయం కాదు.',
    calibrationTitle: 'వ్యక్తిగత AI కాలిబ్రేషన్',
    calibrationSubtitle:
      'మీ స్వంత సంజ్ఞా శైలిని బ్రౌజర్ IndexedDB లోనే రికార్డ్ చేసి మెరుగుపరచండి.',
    historyTitle: 'సేవ్ చేసిన సంభాషణల చరిత్ర',
    historyEmpty: 'సేవ్ చేసిన సంభాషణలు లేవు',
    historySubtitle: 'మీరు అనుమతి ఇస్తే తప్ప సంభాషణలు సేవ్ చేయబడవు.',
    settingsTitle: 'యాక్సెసిబిలిటీ, వాయిస్ & గోప్యత సెట్టింగ్‌లు',
    settingsSubtitle: 'థీమ్, అక్షర పరిమాణం, వాయిస్ భాష మరియు గోప్యతా ప్రాధాన్యతలను మార్చుకోండి.',
    aboutTitle: 'SignBridge AI & నిర్మాణం గురించి',
  },
};

const HI: AppTranslations = {
  nav: {
    home: 'होम',
    translate: 'लाइव अनुवादक',
    conversation: 'दो-तरफ़ा चैट',
    tutor: 'साइन अकादमी',
    dictionary: 'शब्दकोश',
    emergency: 'आपातकालीन',
    calibration: 'कैलिब्रेशन',
    history: 'इतिहास',
    settings: 'सेटिंग्स',
    about: 'परिचय',
  },
  headerFooter: {
    skipToMain: 'मुख्य सामग्री पर जाएं',
    online: 'ऑनलाइन',
    offline: 'ऑफ़लाइन',
    tagline: 'हर संकेत मायने रखता है। हर आवाज़ सुनी जानी चाहिए।',
    footerNote: 'ब्राउज़र में स्थानीय प्रोसेसिंग • WCAG 2.2 AA • ISL और ASL दो-तरफ़ा समर्थन',
    switchDark: 'डार्क मोड पर स्विच करें',
    switchLight: 'लाइट मोड पर स्विच करें',
  },
  hero: {
    badgeIsl: 'भारतीय सांकेतिक भाषा (ISL)',
    badgeAsl: 'अमेरिकन सांकेतिक भाषा (ASL)',
    tagline: 'हर संकेत मायने रखता है। हर आवाज़ सुनी जानी चाहिए।',
    descPrefix: 'खोजने योग्य A–Z Google Drive वीडियो शब्दकोश के साथ भारतीय सांकेतिक भाषा (ISL) और',
    descMid: 'अमेरिकन सांकेतिक भाषा (ASL) रीयल-टाइम MediaPipe पहचान का समर्थन करता है',
    ctaTranslate: 'साइन अनुवाद शुरू करें',
    ctaChat: 'दो-तरफ़ा लाइव चैट',
    ctaAcademy: 'साइन अकादमी',
  },
  home: {
    sec2Tag: '02 · रीयल-टाइम स्टूडियो',
    sec2Title: 'लाइव साइन अनुवाद शुरू करें',
    sec2Desc:
      'कैमरे के माध्यम से शब्द, वाक्य, संख्याएं (1–10) और A–Z अक्षर सटीक स्कोर के साथ पहचानने के लिए स्टूडियो खोलें।',
    launchTranslator: 'लाइव अनुवादक खोलें',
    calibrateCamera: 'कैमरा कैलिब्रेट करें',
    sec3Tag: '03 · संकेत से आवाज़',
    sec3Title: 'सांकेतिक भाषा से टेक्स्ट और आवाज़',
    sec3Desc:
      'MediaPipe हैंड, पोज़ और फेस लैंडमार्क सीधे आपके ब्राउज़र में चलते हैं और संकेतों को प्राकृतिक वाक्यों में बोलकर सुनाते हैं।',
    sec3Open: 'साइन से स्पीच खोलें',
    sec4Tag: '04 · आवाज़ से संकेत',
    sec4Title: 'टेक्स्ट और आवाज़ से सांकेतिक भाषा',
    sec4Desc:
      'दो-तरफ़ा चैट में टाइप करें या बोलें। SignBridge AI वाक्यों को 3D संकेतों और Drive वीडियो में बदलकर दिखाता है।',
    sec4Open: 'टेक्स्ट से साइन खोलें',
    sec5Tag: '05 · मार्गदर्शित पाठ्यक्रम',
    sec5Title: 'सांकेतिक भाषा सीखें',
    sec5Desc:
      'A–Z अक्षर, 1–10 संख्याएं, दैनिक वाक्यांश, आपातकालीन संकेत और क्विज़ के साथ साइन अकादमी का अभ्यास करें।',
    sec5Btn: 'साइन अकादमी में जाएं',
    sec6Tag: '06 · द्वि-शब्दकोश',
    sec6Title: 'ISL वीडियो लाइब्रेरी और ASL शब्दकोश',
    sec6DescPrefix: 'खोजने योग्य A–Z ISL Google Drive वीडियो लाइब्रेरी (27 फ़ोल्डर) और',
    sec6Btn: 'शब्दकोश देखें',
    sec7Tag: '07 · कार्यप्रणाली',
    sec7Title: 'यह कैसे काम करता है',
    steps: [
      {
        step: '01',
        title: 'लैंडमार्क कैप्चर',
        desc: 'MediaPipe स्थानीय रूप से 21-पॉइंट हाथ, शरीर और चेहरे के भावों को ट्रैक करता है।',
      },
      {
        step: '02',
        title: 'संकेत पहचान',
        desc: 'ONNX और ज्यामितीय मॉडल सटीक ISL/ASL संकेतों और अक्षरों का मिलान करते हैं।',
      },
      {
        step: '03',
        title: 'व्याकरण निर्माण',
        desc: 'पहचाने गए शब्दों को अंग्रेज़ी, तेलुगु और हिंदी में प्राकृतिक वाक्यों में बदलता है।',
      },
      {
        step: '04',
        title: 'बोलना और दिखाना',
        desc: 'वाक्य को आवाज़ में बोलता है और संबंधित 3D या Drive वीडियो संकेत चलाता है।',
      },
    ],
    sec8Tag: '08 · उद्देश्य और नैतिकता',
    sec8Title: 'परियोजना के बारे में',
    sec8Link: 'तकनीकी वास्तुकला पढ़ें',
    noFakeTitle: 'कोई झूठी सटीकता नहीं',
    noFakeDesc: 'समीक्षित डेटासेट और पारदर्शी कॉन्फिडेंस स्कोर के साथ ईमानदार पहचान।',
    privacyTitle: 'गोपनीयता सर्वोपरि',
    privacyDesc: 'कैमरा फ्रेम ब्राउज़र में ही रहते हैं। सहमति देने पर ही टेक्स्ट फ़ीडबैक सहेजा जाता है।',
    sec9Tag: '09 · सामुदायिक प्रतिक्रिया',
    sec9Title: 'संपर्क और फ़ीडबैक',
    sec9Desc: 'SignBridge AI को बेहतर बनाने के लिए अपने सुझाव या सुधार भेजें।',
    submitFeedback: 'फ़ीडबैक भेजें',
    submitting: 'भेजा जा रहा है...',
  },
  translator: {
    title: 'लाइव AI सांकेतिक भाषा अनुवादक',
    subtitleIsl:
      'भारतीय सांकेतिक भाषा (ISL) — कैलिब्रेटेड ISL संकेत, रीयल-टाइम MediaPipe ट्रैकिंग और Drive वीडियो खोज।',
    subtitleAsl:
      'अमेरिकन सांकेतिक भाषा (ASL) — शब्द, संख्याएं (1–10) या A–Z संकेत करें, फिर वाक्य पूरा करने के लिए हाथ नीचे करें।',
    wordsBtn: 'शब्द और वाक्य',
    testVoice: 'आवाज़ जांचें',
    autoSentence: 'विराम पर स्वतः वाक्य',
    speakEachWord: 'हर शब्द बोलें',
    detectedSentence: 'पहचाना गया वाक्य',
    refineSpeakBtn: 'व्याकरण सुधारें और बोलें',
    mascotTitle: 'AI सहायक मैस्कॉट',
    mascotNote: 'दृश्य साथी • MediaPipe संकेत ट्रैक करता है',
  },
  builder: {
    title: 'बुद्धिमान AI वाक्य निर्माता',
    rule: 'नियम:',
    tokensLabel: 'पहचाने गए संकेत टोकन',
    noTokens: 'अभी कोई संकेत नहीं। कैमरे के सामने संकेत करें या मैन्युअल रूप से जोड़ें।',
    sentenceLabel: 'सुझाया और संपादन योग्य वाक्य',
    sentencePlaceholder: 'बनाया गया वाक्य यहाँ दिखाई देगा...',
    alternatives: 'विकल्प:',
    confirmBtn: 'वाक्य की पुष्टि करें',
    confirmedBtn: 'पुष्टि हो गई',
    speakBtn: 'बोलें',
    copyBtn: 'कॉपी',
    copiedBtn: 'कॉपी हो गया',
    refineBtn: 'व्याकरण सुधारें',
    refiningBtn: 'सुधार हो रहा है...',
    undoBtn: 'पूर्ववत',
    clearBtn: 'साफ़ करें',
  },
  conversation: {
    title: 'रीयल-टाइम दो-तरफ़ा बातचीत',
    subtitleIsl:
      'भारतीय सांकेतिक भाषा (ISL) — बाईं ओर संकेत से आवाज़; दाईं ओर आवाज़/टेक्स्ट से ISL Drive वीडियो और 3D संकेत।',
    subtitleAsl:
      'अमेरिकन सांकेतिक भाषा (ASL) — बाईं ओर संकेत से आवाज़, दाईं ओर आवाज़/टेक्स्ट से संकेत।',
    deafSide: 'बधिर संकेतकर्ता पक्ष',
    hearingSide: 'सुनने वाले का पक्ष',
    speakOrType: 'जवाब बोलें या लिखें',
    useMic: 'माइक्रोफ़ोन उपयोग करें',
    listening: 'सुन रहा है...',
    quickPhrases: 'त्वरित वाक्यांश:',
    sendBtnIsl: 'भेजें और ISL संदर्भ दिखाएं',
    sendBtnAsl: 'भेजें और संकेत दिखाएं',
    timelineTitle: 'बातचीत समयरेखा',
    clearConv: 'बातचीत साफ़ करें',
    noMessages: 'अभी कोई संदेश नहीं। शुरू करने के लिए संकेत या संदेश भेजें।',
    deafLabel: 'संकेतकर्ता',
    hearingLabel: 'वक्ता',
    replayAudio: 'आवाज़ फिर सुनें',
    replaySignsIsl: 'संकेत और Drive वीडियो दिखाएं',
    replaySignsAsl: 'संकेत फिर दिखाएं',
  },
  pages: {
    tutorIslTitle: 'ISL शिक्षण अकादमी',
    tutorAslTitle: 'ASL शिक्षण अकादमी',
    tutorSubtitle:
      '360° 3D संकेतों, Google Drive और @ISLRTC वीडियो के साथ इंटरैक्टिव रूप से सांकेतिक भाषा सीखें।',
    dictTitle: 'SignBridge द्वि-शब्दकोश (ISL और ASL)',
    dictSubtitle:
      'खोजने योग्य A–Z ISL Google Drive वीडियो फ़ोल्डर, @ISLRTC वस्तु वीडियो और 3D संकेत देखें।',
    emergencyTitle: 'आपातकालीन संचार बोर्ड (कैमरे के बिना ऑफ़लाइन काम करता है)',
    emergencyDesc:
      'यह बोर्ड तुरंत ज़रूरतें बताने में मदद करता है। यह 112/911 आपातकालीन सेवा का विकल्प नहीं है।',
    calibrationTitle: 'व्यक्तिगत AI कैलिब्रेशन',
    calibrationSubtitle:
      'अपने ब्राउज़र के IndexedDB में स्थानीय सैंपल सहेजकर अपनी संकेत शैली के अनुसार पहचान सुधारें।',
    historyTitle: 'सहेजा गया बातचीत इतिहास',
    historyEmpty: 'कोई सहेजी गई बातचीत नहीं',
    historySubtitle: 'जब तक आप अनुमति नहीं देते, बातचीत सहेजी नहीं जाती।',
    settingsTitle: 'एक्सेसिबिलिटी, आवाज़ और गोपनीयता सेटिंग्स',
    settingsSubtitle: 'थीम, टेक्स्ट आकार, भाषा और गोपनीयता विकल्प बदलें।',
    aboutTitle: 'SignBridge AI और वास्तुकला के बारे में',
  },
};

export const TRANSLATIONS: Record<SupportedLanguage, AppTranslations> = {
  en: EN,
  te: TE,
  hi: HI,
};

export function useT(): { lang: SupportedLanguage; t: AppTranslations } {
  const lang = useSettingsStore((s) => s.speech.language);
  return { lang, t: TRANSLATIONS[lang] || EN };
}
