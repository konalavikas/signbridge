import type { SupportedLanguage } from './sign';

export type ParticipantRole = 'deaf_signer' | 'hearing_speaker';

export interface ConversationMessage {
  id: string;
  sender: ParticipantRole;
  senderName?: string;
  timestamp: number;
  rawSigns?: string[];
  originalText: string;
  translatedText: Record<SupportedLanguage, string>;
  selectedLanguage: SupportedLanguage;
  matchedSignIds?: string[];
  unsupportedTokens?: string[];
  confirmed: boolean;
}

export interface ConversationSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ConversationMessage[];
}

export type EmergencyCategory =
  | 'hospital'
  | 'police'
  | 'accident'
  | 'urgent'
  | 'medical'
  | 'communication'
  | 'safety';

export interface EmergencyPhrase {
  id: string;
  gloss: string;
  emoji?: string;
  category: EmergencyCategory;
  text: Record<SupportedLanguage, string>;
  isCustom?: boolean;
}
