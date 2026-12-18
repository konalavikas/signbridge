import type { EmergencyPhrase } from '../types/conversation';

export const DEFAULT_EMERGENCY_PHRASES: EmergencyPhrase[] = [
  {
    id: 'emg-help',
    gloss: 'HELP',
    emoji: '🆘',
    category: 'safety',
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
    category: 'medical',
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
    category: 'medical',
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
    category: 'medical',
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
    category: 'safety',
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
    category: 'communication',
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
    category: 'communication',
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
    category: 'medical',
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
    category: 'safety',
    text: {
      en: 'I am lost.',
      te: 'నేను దారి తప్పిపోయాను.',
      hi: 'मैं रास्ता भटक गया/गई हूँ।',
    },
  },
];
