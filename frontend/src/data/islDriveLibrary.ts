export interface IslDriveFolderEntry {
  srNo: number;
  folderName: string;
  link: string;
  isMaster?: boolean;
}

export const ISL_DRIVE_FOLDERS: IslDriveFolderEntry[] = [
  {
    srNo: 1,
    folderName: 'All Dictionary Videos',
    link: 'https://drive.google.com/drive/folders/1UPr4r1cupgNOOq9NH_uTsQnPSVEKco',
    isMaster: true,
  },
  { srNo: 2, folderName: 'A', link: 'https://drive.google.com/drive/folders/1nkI7lddegUWDvmGsmn68QkB5ikp5_3kt?usp=drive_link' },
  { srNo: 3, folderName: 'B', link: 'https://drive.google.com/drive/folders/1SG5qoWth0aI9fLzKs8Myv2LyMrq8jUh?usp=drive_link' },
  { srNo: 4, folderName: 'C', link: 'https://drive.google.com/drive/folders/1iZvUpDh5gtzoRmQKWAVfCOe8iWEjzS2S?usp=drive_link' },
  { srNo: 5, folderName: 'D', link: 'https://drive.google.com/drive/folders/1aQywSGpfHXOdM1pfs2rfqU3Y_ScLXRjh?usp=drive_link' },
  { srNo: 6, folderName: 'E', link: 'https://drive.google.com/drive/folders/13pJC91P8ligEXJh7ZcVbdOdBv8OM7ugw?usp=drive_link' },
  { srNo: 7, folderName: 'F', link: 'https://drive.google.com/drive/folders/1uwjIGhYqxYTURtWMEpmCc9NzV13uzS?usp=drive_link' },
  { srNo: 8, folderName: 'G', link: 'https://drive.google.com/drive/folders/1_jxELuDPMQb67NM6woqcdcn5QWd2mVeC?usp=drive_link' },
  { srNo: 9, folderName: 'H', link: 'https://drive.google.com/drive/folders/1BL9C7zyFAcRQgDsMCiIjsoFMbSvTCt?usp=drive_link' },
  { srNo: 10, folderName: 'I', link: 'https://drive.google.com/drive/folders/1K6eUYZLdCRh21Ecxx9wcsAJ3HP7jd4CI?usp=drive_link' },
  { srNo: 11, folderName: 'J', link: 'https://drive.google.com/drive/folders/198cCQXlwdAwmxabGVvXMZKQlnDclO37?usp=drive_link' },
  { srNo: 12, folderName: 'K', link: 'https://drive.google.com/drive/folders/1rXKlSTKyWJNqDL6lupJuufMUZW7Zunc?usp=drive_link' },
  { srNo: 13, folderName: 'L', link: 'https://drive.google.com/drive/folders/1MbKLv9fBdLUPE4PrSbSGBCnudtuKRTg?usp=drive_link' },
  { srNo: 14, folderName: 'M', link: 'https://drive.google.com/drive/folders/1qDHOYx4Eijrgo3cZHucMIlPRKgcK__8Z?usp=drive_link' },
  { srNo: 15, folderName: 'N', link: 'https://drive.google.com/drive/folders/1UUeBYdHraz86n9wgJG2HR4gfMuO6o8e?usp=drive_link' },
  { srNo: 16, folderName: 'O', link: 'https://drive.google.com/drive/folders/1FZVV2snPZAR9_ZcyXEo15cKgcVbMiUM?usp=drive_link' },
  { srNo: 17, folderName: 'P', link: 'https://drive.google.com/drive/folders/1hR6GnLjEj8_I5UPDJg3ZE0oQDzCnzXFy?usp=drive_link' },
  { srNo: 18, folderName: 'Q', link: 'https://drive.google.com/drive/folders/1Q6BYTJRyUElN6XCKrU9RXW2YzHGICPUA?usp=drive_link' },
  { srNo: 19, folderName: 'R', link: 'https://drive.google.com/drive/folders/1Zkr_CWPmeGFjmJRmjAlYubIVnFyb7o?usp=drive_link' },
  { srNo: 20, folderName: 'S', link: 'https://drive.google.com/drive/folders/1EQaicx76vWxgQwSosFQcAbrzgePEwPYN?usp=drive_link' },
  { srNo: 21, folderName: 'T', link: 'https://drive.google.com/drive/folders/1QcM74V2Q4OGRzDhZrP_ULHd5W4XgzmPw?usp=drive_link' },
  { srNo: 22, folderName: 'U', link: 'https://drive.google.com/drive/folders/1g9DxvHVMcoID1PhbvR8kJ5Mhq921hDcM?usp=drive_link' },
  { srNo: 23, folderName: 'V', link: 'https://drive.google.com/drive/folders/1hdhswMEW2FbBhi4GPgYsTBrhThpuSoNK?usp=drive_link' },
  { srNo: 24, folderName: 'W', link: 'https://drive.google.com/drive/folders/1JMWkAryDQ074isVeD0_umJfFHOhb3f6t?usp=drive_link' },
  { srNo: 25, folderName: 'X', link: 'https://drive.google.com/drive/folders/1t4mOWrTel2OXS76RX7b9X2Gf6MqmrFp?usp=drive_link' },
  { srNo: 26, folderName: 'Y', link: 'https://drive.google.com/drive/folders/1wiWGUBD_R_KobXRAE3Erpp7XUZrUuYNb?usp=drive_link' },
  { srNo: 27, folderName: 'Z', link: 'https://drive.google.com/drive/folders/1cTyPjYRqrBTG2cEHQNXd4oRGkp9HtY4M?usp=drive_link' },
];

export function extractDriveFolderId(url: string): string | null {
  const match = url.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

export interface IslCurriculumTopic {
  id: string;
  gloss: string;
  title: string;
  category: 'alphabets' | 'greetings' | 'daily' | 'emergency' | 'grammar';
  meanings: { en: string; te: string; hi: string };
  driveLetter: string;
  guidance: string;
  regionalNote: string;
}

export interface IslSentenceModule {
  id: string;
  title: string;
  tokens: string[];
  grammarRule: string;
  translations: { en: string; te: string; hi: string };
  regionalNote: string;
}

export interface IslQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  driveLetter?: string;
}

const ENGLISH_FILTER_WORDS = new Set([
  'a', 'an', 'the', 'is', 'am', 'are', 'was', 'were', 'be', 'been',
  'to', 'of', 'for', 'in', 'on', 'at', 'with', 'some', 'please',
]);

/** Look up the official ISL Drive folder for a single A–Z letter (case-insensitive). */
export function getIslDriveFolderForLetter(letter: string): IslDriveFolderEntry | undefined {
  const norm = letter.trim().toUpperCase();
  if (!norm) return undefined;
  return ISL_DRIVE_FOLDERS.find((entry) => !entry.isMaster && entry.folderName === norm);
}

/**
 * Given any English phrase or sequence of tokens, return unique ISL alphabetical
 * Google Drive folder references matching the tokens' initial letters.
 */
export function getIslDriveFoldersForText(
  input: string | string[]
): Array<{ token: string; folder: IslDriveFolderEntry }> {
  const rawTokens = Array.isArray(input)
    ? input
    : input
        .replace(/[^\w\s]/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean);

  const seenLetters = new Set<string>();
  const matches: Array<{ token: string; folder: IslDriveFolderEntry }> = [];

  for (const raw of rawTokens) {
    const clean = raw.trim();
    if (!clean) continue;
    const lower = clean.toLowerCase();
    if (rawTokens.length > 1 && ENGLISH_FILTER_WORDS.has(lower)) continue;

    const firstChar = clean.charAt(0).toUpperCase();
    if (seenLetters.has(firstChar)) continue;
    const folder = getIslDriveFolderForLetter(firstChar);
    if (folder) {
      seenLetters.add(firstChar);
      matches.push({ token: clean.toUpperCase(), folder });
    }
  }
  return matches;
}

export const ISL_CURRICULUM_TOPICS: IslCurriculumTopic[] = [
  {
    id: 'isl-namaste',
    gloss: 'HELLO',
    title: 'Namaste / Hello Greeting',
    category: 'greetings',
    meanings: { en: 'Hello / Namaste', te: 'నమస్కారం / హలో', hi: 'नमस्ते / हैलो' },
    driveLetter: 'H',
    guidance:
      'Authentic ISL greeting uses folded palms (Namaste/Namaskar) at chest height or an open-hand wave depending on regional Deaf community preference.',
    regionalNote: 'North & South India Deaf communities commonly recognize both Namaste palms and open-palm wave.',
  },
  {
    id: 'isl-thank-you',
    gloss: 'THANK_YOU',
    title: 'Thank You (Dhanyavaad)',
    category: 'greetings',
    meanings: { en: 'Thank you', te: 'ధన్యవాదాలు', hi: 'धन्यवाद' },
    driveLetter: 'T',
    guidance:
      'Touch open fingertips gently near the chin/forehead and move outward smoothly with a warm expression.',
    regionalNote: 'Compare regional variations inside Folder T of the ISL Drive Video Library.',
  },
  {
    id: 'isl-water',
    gloss: 'WATER',
    title: 'Water (Paani / Neellu)',
    category: 'daily',
    meanings: { en: 'Water', te: 'నీళ్ళు', hi: 'पानी' },
    driveLetter: 'W',
    guidance:
      'Authentic ISL often uses an index/thumb drinking motion toward the mouth or regional Delhi/Mumbai water sign—always verify in Folder W.',
    regionalNote: 'Different from ASL W-on-chin; check Folder W & P (Paani) in ISL Drive videos.',
  },
  {
    id: 'isl-food',
    gloss: 'FOOD',
    title: 'Food / Eat (Khaana)',
    category: 'daily',
    meanings: { en: 'Food / Eat', te: 'భోజనం', hi: 'खाना' },
    driveLetter: 'F',
    guidance:
      'Bring bunched fingertips toward the mouth twice in a smooth eating rhythm with supportive mouthing.',
    regionalNote: 'Covered across Folder F (Food) and Folder E (Eat) in the ISL Drive library.',
  },
  {
    id: 'isl-help',
    gloss: 'HELP',
    title: 'Help / Assistance',
    category: 'emergency',
    meanings: { en: 'Help', te: 'సహాయం', hi: 'मदद' },
    driveLetter: 'H',
    guidance:
      'Two-handed supportive sign: place one hand resting on the opposite palm and lift together toward your listener.',
    regionalNote: 'High-priority emergency sign; see Folder H for authentic ISL video demonstrations.',
  },
  {
    id: 'isl-doctor',
    gloss: 'DOCTOR',
    title: 'Doctor / Medical Care',
    category: 'emergency',
    meanings: { en: 'Doctor', te: 'డాక్టర్', hi: 'डॉक्टर' },
    driveLetter: 'D',
    guidance:
      'Tap the inner wrist pulse point cleanly with index and middle fingertips on the opposite wrist.',
    regionalNote: 'Standard across Indian hospital & ISL dictionary resources in Folder D.',
  },
  {
    id: 'isl-bathroom',
    gloss: 'BATHROOM',
    title: 'Bathroom / Toilet',
    category: 'daily',
    meanings: { en: 'Bathroom / Washroom', te: 'బాత్రూమ్', hi: 'बाथरूम / शौचालय' },
    driveLetter: 'B',
    guidance:
      'Signed using ISL manual fingerspelling (two-handed T/B/W) or shaking pinky finger regionally; verify in Folder B / T.',
    regionalNote: 'Two-handed ISL fingerspelling differs distinctly from one-handed ASL T shake.',
  },
  {
    id: 'isl-please',
    gloss: 'PLEASE',
    title: 'Please / Request',
    category: 'greetings',
    meanings: { en: 'Please', te: 'దయచేసి', hi: 'कृपया' },
    driveLetter: 'P',
    guidance:
      'Flat palm makes a gentle circular rub over the center of the chest with raised polite brows.',
    regionalNote: 'Inspect Folder P for regional ISL video variations.',
  },
  {
    id: 'isl-sorry',
    gloss: 'SORRY',
    title: 'Sorry / Apology',
    category: 'greetings',
    meanings: { en: 'Sorry', te: 'క్షమించండి', hi: 'माफ़ कीजिए' },
    driveLetter: 'S',
    guidance:
      'Lightly tap or rub the chest/chin area with a soft apologetic facial expression.',
    regionalNote: 'Verify exact regional handshape in Folder S of the ISL Drive Video Library.',
  },
  {
    id: 'isl-pain',
    gloss: 'PAIN',
    title: 'Pain / Hurting',
    category: 'emergency',
    meanings: { en: 'Pain / Hurt', te: 'నొప్పి', hi: 'दर्द' },
    driveLetter: 'P',
    guidance:
      'Point or pulse two index fingers near the area of discomfort while showing intensity on the face (non-manual marker).',
    regionalNote: 'Facial expression encodes severity in authentic ISL communication.',
  },
];

export const ISL_SENTENCE_MODULES: IslSentenceModule[] = [
  {
    id: 'isl-sent-water',
    title: 'ISL SOV / Request: "I want water"',
    tokens: ['I', 'WATER', 'WANT'],
    grammarRule: 'ISL Subject-Object-Verb (SOV): I + WATER + WANT (no English "is/some")',
    translations: {
      en: 'I want some water.',
      te: 'నాకు కొంచెం నీళ్ళు కావాలి.',
      hi: 'मुझे थोड़ा पानी चाहिए।',
    },
    regionalNote: 'Matches Indian SOV spoken syntax while dropping English auxiliary verbs.',
  },
  {
    id: 'isl-sent-bathroom',
    title: 'ISL WH-Final Question: "Where is the bathroom?"',
    tokens: ['BATHROOM', 'WHERE'],
    grammarRule: 'ISL WH-Final Grammar: Topic (BATHROOM) + WH-word (WHERE) at end',
    translations: {
      en: 'Where is the bathroom?',
      te: 'బాత్రూమ్ ఎక్కడ ఉంది?',
      hi: 'बाथरूम कहाँ है?',
    },
    regionalNote: 'Lower/furrowed eyebrows accompany WHERE at the end of an ISL question.',
  },
  {
    id: 'isl-sent-help',
    title: 'ISL Urgent Assistance: "I need help"',
    tokens: ['I', 'HELP', 'NEED'],
    grammarRule: 'ISL Subject-Object-Verb (SOV): I + HELP + NEED',
    translations: {
      en: 'I need help.',
      te: 'నాకు సహాయం కావాలి.',
      hi: 'मुझे मदद चाहिए।',
    },
    regionalNote: 'Verify HELP and NEED variations in Folders H and N of the Drive library.',
  },
  {
    id: 'isl-sent-name',
    title: 'ISL Introduction: "What is your name?"',
    tokens: ['YOU', 'NAME', 'WHAT'],
    grammarRule: 'ISL WH-Final Grammar: YOU + NAME + WHAT + furrowed question brow',
    translations: {
      en: 'What is your name?',
      te: 'మీ పేరు ఏమిటి?',
      hi: 'आपका नाम क्या है?',
    },
    regionalNote: 'WH-signs (WHAT, WHERE, WHO) naturally close ISL information questions.',
  },
];

export const ISL_QUIZ_QUESTIONS: IslQuizQuestion[] = [
  {
    id: 'isl-q1',
    prompt: 'How are letters A–Z traditionally fingerspelled in authentic Indian Sign Language (ISL)?',
    options: [
      'Predominantly two-handed manual alphabet (using both hands together)',
      'Strictly one-handed fingerspelling only',
      'Purely lip-reading without handshapes',
    ],
    answerIndex: 0,
    explanation:
      'Unlike American Sign Language (one-handed), authentic Indian Sign Language uses a two-handed manual alphabet for most A–Z letters.',
    driveLetter: 'A',
  },
  {
    id: 'isl-q2',
    prompt: 'Where do WH-question words (WHAT, WHERE) typically appear in authentic ISL grammar?',
    options: [
      'At the start like English ("WHERE BATHROOM")',
      'At the end of the clause ("BATHROOM WHERE") with non-manual brow markers',
      'Inside the middle of a verb',
    ],
    answerIndex: 1,
    explanation:
      'ISL places WH-question signs at the end (e.g., YOU NAME WHAT / BATHROOM WHERE) paired with facial non-manual markers.',
    driveLetter: 'W',
  },
  {
    id: 'isl-q3',
    prompt: 'Which sentence structure does ISL follow instead of word-for-word English?',
    options: [
      'English SVO with articles ("is", "the", "a") signed word-by-word',
      'Subject-Object-Verb / Topic-Comment without English auxiliary filler words',
      'Random ungrammatical word order',
    ],
    answerIndex: 1,
    explanation:
      'ISL follows SOV / Topic-Comment grammar (e.g., I WATER WANT) and omits English helper verbs like "is/am/are/the".',
    driveLetter: 'I',
  },
  {
    id: 'isl-q4',
    prompt: 'Why does SignBridge AI link 27 regional Google Drive A–Z folders for ISL vocabulary?',
    options: [
      'To pretend ASL signs are identical to ISL signs',
      'Because ISL has rich vocabulary & regional variations across India best verified via authentic ISL video references',
      'To replace human Deaf educators completely',
    ],
    answerIndex: 1,
    explanation:
      'Honest ISL support acknowledges regional variations (Delhi, Mumbai, Bengaluru, Hyderabad) using verified ISL video libraries.',
    driveLetter: 'H',
  },
];
