import type { EmergencyCategory, EmergencyPhrase } from '../types/conversation';

export interface EmergencyCategoryMeta {
  id: 'all' | 'hospital' | 'police' | 'accident' | 'urgent';
  label: Record<'en' | 'te' | 'hi', string>;
  shortLabel: Record<'en' | 'te' | 'hi', string>;
  emoji: string;
  helpline?: {
    number: string;
    label: Record<'en' | 'te' | 'hi', string>;
  };
}

export const EMERGENCY_CATEGORIES: EmergencyCategoryMeta[] = [
  {
    id: 'all',
    label: { en: 'All Urgent', te: 'అన్నీ', hi: 'सभी' },
    shortLabel: { en: 'All', te: 'అన్నీ', hi: 'सभी' },
    emoji: '🚨',
    helpline: { number: '112', label: { en: 'National', te: 'జాతీయ', hi: 'राष्ट्रीय' } },
  },
  {
    id: 'hospital',
    label: { en: 'Hospital', te: 'ఆసుపత్రి', hi: 'अस्पताल' },
    shortLabel: { en: 'Hospital', te: 'ఆసుపత్రి', hi: 'अस्पताल' },
    emoji: '🏥',
    helpline: { number: '108', label: { en: 'Ambulance', te: 'అంబులెన్స్', hi: 'एम्बुलेंस' } },
  },
  {
    id: 'police',
    label: { en: 'Police', te: 'పోలీస్', hi: 'पुलिस' },
    shortLabel: { en: 'Police', te: 'పోలీస్', hi: 'पुलिस' },
    emoji: '👮',
    helpline: { number: '100', label: { en: 'Police', te: 'పోలీస్', hi: 'पुलिस' } },
  },
  {
    id: 'accident',
    label: { en: 'Accidents', te: 'ప్రమాదాలు', hi: 'दुर्घटना' },
    shortLabel: { en: 'Accident', te: 'ప్రమాదం', hi: 'दुर्घटना' },
    emoji: '🚗',
    helpline: { number: '101', label: { en: 'Fire', te: 'ఫైర్', hi: 'दमकल' } },
  },
  {
    id: 'urgent',
    label: { en: 'Other Urgent', te: 'ఇతర అత్యవసరం', hi: 'अन्य आपात' },
    shortLabel: { en: 'Urgent', te: 'అత్యవసరం', hi: 'आपात' },
    emoji: '🆘',
  },
];

export const EMERGENCY_HELPLINES: Array<{
  number: string;
  label: Record<'en' | 'te' | 'hi', string>;
  emoji: string;
}> = [
  { number: '112', label: { en: 'Emergency', te: 'అత్యవసరం', hi: 'आपातकाल' }, emoji: '🚨' },
  { number: '108', label: { en: 'Ambulance', te: 'అంబులెన్స్', hi: 'एम्बुलेंस' }, emoji: '🚑' },
  { number: '100', label: { en: 'Police', te: 'పోలీస్', hi: 'पुलिस' }, emoji: '👮' },
  { number: '101', label: { en: 'Fire', te: 'ఫైర్', hi: 'दमकल' }, emoji: '🔥' },
];

export function normalizeEmergencyCategory(
  category: EmergencyCategory
): 'hospital' | 'police' | 'accident' | 'urgent' {
  if (category === 'hospital' || category === 'medical') return 'hospital';
  if (category === 'police') return 'police';
  if (category === 'accident') return 'accident';
  return 'urgent';
}

export const CORE_EMERGENCY_PHRASES: EmergencyPhrase[] = [
  {
    id: 'emg-help',
    gloss: 'HELP',
    emoji: '🆘',
    category: 'urgent',
    text: {
      en: 'I need help.',
      te: 'నాకు సహాయం కావాలి.',
      hi: 'मुझे मदद चाहिए।',
    },
  },
  {
    id: 'emg-doctor',
    gloss: 'DOCTOR',
    emoji: '🩺',
    category: 'hospital',
    text: {
      en: 'I need a doctor.',
      te: 'నాకు డాక్టర్ కావాలి.',
      hi: 'मुझे डॉक्टर की ज़रूरत है।',
    },
  },
  {
    id: 'emg-water',
    gloss: 'WATER',
    emoji: '💧',
    category: 'urgent',
    text: {
      en: 'I need water.',
      te: 'నాకు నీళ్ళు కావాలి.',
      hi: 'मुझे पानी चाहिए।',
    },
  },
  {
    id: 'emg-pain',
    gloss: 'PAIN',
    emoji: '🤕',
    category: 'hospital',
    text: {
      en: 'I am in pain.',
      te: 'నాకు నొప్పిగా ఉంది.',
      hi: 'मुझे दर्द हो रहा है।',
    },
  },
  {
    id: 'emg-family',
    gloss: 'FAMILY',
    emoji: '👨‍👩‍👧‍👦',
    category: 'urgent',
    text: {
      en: 'Please contact my family.',
      te: 'దయచేసి మా కుటుంబానికి తెలియజేయండి.',
      hi: 'कृपया मेरे परिवार से संपर्क करें।',
    },
  },
  {
    id: 'emg-deaf',
    gloss: 'DEAF',
    emoji: '🧏',
    category: 'urgent',
    text: {
      en: 'I cannot hear you.',
      te: 'నాకు మీ మాటలు వినిపించడం లేదు.',
      hi: 'मैं आपकी आवाज़ नहीं सुन सकता/सकती।',
    },
  },
  {
    id: 'emg-write',
    gloss: 'WRITE',
    emoji: '✍️',
    category: 'urgent',
    text: {
      en: 'Please write your message.',
      te: 'దయచేసి మీ సందేశాన్ని వ్రాసి చూపించండి.',
      hi: 'कृपया अपना संदेश लिखकर दिखाएं।',
    },
  },
  {
    id: 'emg-medicine',
    gloss: 'MEDICINE',
    emoji: '💊',
    category: 'hospital',
    text: {
      en: 'I need medicine.',
      te: 'నాకు మందులు కావాలి.',
      hi: 'मुझे दवाई चाहिए।',
    },
  },
  {
    id: 'emg-lost',
    gloss: 'LOST',
    emoji: '🧭',
    category: 'police',
    text: {
      en: 'I am lost.',
      te: 'నేను దారి తప్పిపోయాను.',
      hi: 'मैं रास्ता भटक गया/गई हूँ।',
    },
  },
];

export const DEFAULT_EMERGENCY_PHRASES: EmergencyPhrase[] = [
  ...CORE_EMERGENCY_PHRASES,
  // Hospital & Medical
  {
    id: 'emg-hospital',
    gloss: 'HOSPITAL',
    emoji: '🏥',
    category: 'hospital',
    text: {
      en: 'Take me to the nearest hospital.',
      te: 'నన్ను దగ్గరలోని ఆసుపత్రికి తీసుకెళ్ళండి.',
      hi: 'मुझे नज़दीकी अस्पताल ले चलिए।',
    },
  },
  {
    id: 'emg-ambulance',
    gloss: 'AMBULANCE',
    emoji: '🚑',
    category: 'hospital',
    text: {
      en: 'Please call an ambulance (108).',
      te: 'దయచేసి అంబులెన్స్ (108) కు కాల్ చేయండి.',
      hi: 'कृपया एम्बुलेंस (108) को कॉल करें।',
    },
  },
  {
    id: 'emg-breathing',
    gloss: 'BREATHING',
    emoji: '🫁',
    category: 'hospital',
    text: {
      en: 'I am having trouble breathing.',
      te: 'నాకు ఊపిరి తీసుకోవడం కష్టంగా ఉంది.',
      hi: 'मुझे सांस लेने में तकलीफ हो रही है।',
    },
  },
  {
    id: 'emg-allergy',
    gloss: 'ALLERGY',
    emoji: '💉',
    category: 'hospital',
    text: {
      en: 'I have a medicine allergy.',
      te: 'నాకు మందుల అలెర్జీ ఉంది.',
      hi: 'मुझे दवाई से एलर्जी है।',
    },
  },
  // Police Station
  {
    id: 'emg-police',
    gloss: 'POLICE',
    emoji: '👮',
    category: 'police',
    text: {
      en: 'Please call the police (100 / 112).',
      te: 'దయచేసి పోలీసులకు (100 / 112) కాల్ చేయండి.',
      hi: 'कृपया पुलिस (100 / 112) को कॉल करें।',
    },
  },
  {
    id: 'emg-station',
    gloss: 'STATION',
    emoji: '🏛️',
    category: 'police',
    text: {
      en: 'Where is the nearest police station?',
      te: 'దగ్గరలోని పోలీస్ స్టేషన్ ఎక్కడ ఉంది?',
      hi: 'नज़दीकी पुलिस स्टेशन कहाँ है?',
    },
  },
  {
    id: 'emg-stolen',
    gloss: 'STOLEN',
    emoji: '🎒',
    category: 'police',
    text: {
      en: 'My bag or phone was stolen.',
      te: 'నా బ్యాగ్ లేదా ఫోన్ దొంగిలించబడింది.',
      hi: 'मेरा बैग या फोन चोरी हो गया है।',
    },
  },
  {
    id: 'emg-unsafe',
    gloss: 'UNSAFE',
    emoji: '🛡️',
    category: 'police',
    text: {
      en: 'I do not feel safe here.',
      te: 'నాకు ఇక్కడ సురక్షితంగా అనిపించడం లేదు.',
      hi: 'मुझे यहाँ सुरक्षित महसूस नहीं हो रहा है।',
    },
  },
  // Accidents
  {
    id: 'emg-accident',
    gloss: 'ACCIDENT',
    emoji: '🚗',
    category: 'accident',
    text: {
      en: 'There has been an accident!',
      te: 'ఇక్కడ ప్రమాదం జరిగింది!',
      hi: 'यहाँ दुर्घटना हो गई है!',
    },
  },
  {
    id: 'emg-injured',
    gloss: 'INJURED',
    emoji: '🩸',
    category: 'accident',
    text: {
      en: 'Someone is injured and bleeding.',
      te: 'ఒకరికి గాయమై రక్తస్రావం అవుతోంది.',
      hi: 'कोई घायल है और खून बह रहा है।',
    },
  },
  {
    id: 'emg-fire',
    gloss: 'FIRE',
    emoji: '🔥',
    category: 'accident',
    text: {
      en: 'Fire! Please call the fire brigade (101).',
      te: 'మంట! దయచేసి అగ్నిమాపక దళానికి (101) కాల్ చేయండి.',
      hi: 'आग! कृपया दमकल (101) को कॉल करें।',
    },
  },
  {
    id: 'emg-trapped',
    gloss: 'TRAPPED',
    emoji: '🧱',
    category: 'accident',
    text: {
      en: 'I am trapped. Please rescue me.',
      te: 'నేను చిక్కుకున్నాను. దయచేసి నన్ను రక్షించండి.',
      hi: 'मैं फँस गया/गई हूँ। कृपया मुझे बचाएं।',
    },
  },
  // Other Urgent
  {
    id: 'emg-call',
    gloss: 'CALL',
    emoji: '📞',
    category: 'urgent',
    text: {
      en: 'Please make a phone call for me.',
      te: 'దయచేసి నా కోసం ఫోన్ కాల్ చేయండి.',
      hi: 'कृपया मेरे लिए एक फोन कॉल करें।',
    },
  },
  {
    id: 'emg-stop',
    gloss: 'STOP',
    emoji: '🛑',
    category: 'urgent',
    text: {
      en: 'Stop! Danger ahead.',
      te: 'ఆగండి! ముందు ప్రమాదం ఉంది.',
      hi: 'रुकिए! आगे खतरा है।',
    },
  },
];
