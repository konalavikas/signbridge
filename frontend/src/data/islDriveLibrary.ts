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
  youtubeVideoId?: string;
  youtubeTitle?: string;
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
  ...(
    [
      ['isl-how', 'HOW', 'How (Question)', 'everyday', 'How', 'ఎలా', 'कैसे', 'H', 'Ask with outward rolling palms and furrowed question brows.'],
      ['isl-do', 'DO', 'Do / Doing', 'everyday', 'Do / Doing', 'చేయడం', 'करना / कर रहे', 'D', 'Show everyday action with rhythmic palm or hand movement.'],
      ['isl-fine', 'FINE', 'Fine / Okay', 'greetings', 'Fine / Okay', 'బాగున్నాను', 'ठीक हूँ', 'F', 'Tap thumb cleanly onto chest with a reassuring expression.'],
      ['isl-morning', 'MORNING', 'Good Morning', 'greetings', 'Morning', 'ఉదయం', 'सुबह', 'M', 'Raise the dominant arm smoothly above the folded forearm like sunrise.'],
      ['isl-come', 'COME', 'Come Here', 'everyday', 'Come', 'రండి', 'आओ', 'C', 'Beckon smoothly inward toward your chest with index or palm.'],
      ['isl-go', 'GO', 'Go / Leave', 'everyday', 'Go', 'వెళ్ళండి', 'जाओ', 'G', 'Sweep index finger or flat palm cleanly forward away from torso.'],
      ['isl-wait', 'WAIT', 'Wait / Hold On', 'everyday', 'Wait', 'ఆగండి', 'रुकिए', 'W', 'Hold open palms up or raised in a calm waiting gesture.'],
      ['isl-work', 'WORK', 'Work / Job', 'education', 'Work / Job', 'పని', 'काम', 'W', 'Tap closed wrists/fists rhythmically at chest level.'],
      ['isl-write', 'WRITE', 'Write / Notes', 'education', 'Write', 'రాయండి', 'लिखना', 'W', 'Trace pen grip smoothly across the opposite open palm.'],
      ['isl-walk', 'WALK', 'Walk', 'transportation', 'Walk', 'నడవండి', 'चलना', 'W', 'Alternate palms smoothly in a steady walking step.'],
      ['isl-car', 'CAR', 'Car / Vehicle', 'transportation', 'Car', 'కారు', 'कार', 'C', 'Grip an imaginary steering wheel cleanly with both fists.'],
      ['isl-tea', 'TEA', 'Tea / Chai', 'food_water', 'Tea / Chai', 'టీ', 'चाय', 'T', 'Bring pinched fingers gently to mouth in a sipping motion.'],
      ['isl-milk', 'MILK', 'Milk', 'food_water', 'Milk', 'పాలు', 'दूध', 'M', 'Open and squeeze loose fists gently at chest height.'],
      ['isl-mother', 'MOTHER', 'Mother (Amma / Maa)', 'everyday', 'Mother', 'అమ్మ', 'माँ', 'M', 'Verify regional ISL MOTHER signs in Folder M.'],
      ['isl-child', 'CHILD', 'Child / Kid', 'everyday', 'Child', 'పిల్లలు', 'बच्चा', 'C', 'Pat flat palm gently downward at waist/child height.'],
      ['isl-police', 'POLICE', 'Police / Emergency Help', 'emergency', 'Police', 'పోలీసు', 'पुलिस', 'P', 'Tap chest/shoulder badge or check Folder P for urgent police sign.'],
      ['isl-question', 'QUESTION', 'Question / Ask', 'education', 'Question', 'ప్రశ్న', 'सवाल', 'Q', 'Trace question mark smoothly paired with inquisitive brows.'],
      ['isl-sign', 'SIGN', 'Sign Language', 'education', 'Sign Language', 'సంకేత భాష', 'सांकेतिक भाषा', 'S', 'Circle both index fingers alternately in front of the chest.'],
      ['isl-student', 'STUDENT', 'Student / Learner', 'education', 'Student', 'విద్యార్థి', 'छात्र', 'S', 'Pair learning forehead tap with downward person gesture.'],
      ['isl-teacher', 'TEACHER', 'Teacher / Educator', 'education', 'Teacher', 'ఉపాధ్యాయుడు', 'शिक्षक', 'T', 'Pair outward teaching gesture from temples with person marker.'],
      ['isl-time', 'TIME', 'Time / Hour', 'everyday', 'Time', 'సమయం', 'समय', 'T', 'Tap the wrist cleanly to indicate clock time.'],
      ['isl-india', 'INDIA', 'India', 'everyday', 'India', 'భారతదేశం', 'भारत', 'I', 'Point lightly near the forehead/bindi point (standard ISL country sign).'],
      ['isl-city', 'CITY', 'City / Town', 'transportation', 'City', 'నగరం', 'शहर', 'C', 'Touch angled fingertips together cleanly for city buildings.'],
      ['isl-close', 'CLOSE', 'Close / Near', 'everyday', 'Close / Near', 'మూసివేయండి / దగ్గర', 'बंद / पास', 'C', 'Bring open flat palms smoothly together.'],
      ['isl-cold', 'COLD', 'Cold / Chilly', 'everyday', 'Cold', 'చలి', 'ठंड', 'C', 'Hold clenched fists near chest and shiver slightly.'],
      ['isl-home', 'HOME', 'Home / House', 'everyday', 'Home', 'ఇల్లు', 'घर', 'H', 'Hold a flat horizontal palm cleanly at chest height (or form rooftop).'],
      ['isl-friend', 'FRIEND', 'Friend', 'everyday', 'Friend', 'స్నేహితుడు', 'दोस्त', 'F', 'Form a fist with thumb raised/extended warmly.'],
      ['isl-happy', 'HAPPY', 'Happy / Joy', 'greetings', 'Happy', 'సంతోషం', 'खुश', 'H', 'Hold open spread hands warmly and brush chest upward with a smile.'],
      ['isl-welcome', 'WELCOME', 'Welcome', 'greetings', 'Welcome', 'స్వాగతం', 'स्वागत है', 'W', 'Hold an open 5-hand upright and sweep gently inward in welcome.'],
      ['isl-we', 'WE', 'We / Us', 'everyday', 'We', 'మేము / మనము', 'हम', 'W', 'Extend index and middle fingers upright in a clean V posture.'],
      ['isl-they', 'THEY', 'They / Them', 'everyday', 'They', 'వారు', 'वे', 'T', 'Extend index, middle, and ring fingers upward toward the group.'],
      ['isl-me', 'ME', 'Me', 'everyday', 'Me', 'నాకు / నన్ను', 'मुझे', 'M', 'Hold a flat open hand angled inward toward your chest.'],
      ['isl-father', 'FATHER', 'Father / Dad', 'everyday', 'Father', 'నాన్న', 'पिता / पापा', 'F', 'Hold open 5-hand near forehead/temple cleanly.'],
      ['isl-brother', 'BROTHER', 'Brother', 'everyday', 'Brother', 'సోదరుడు / అన్న', 'भाई', 'B', 'Form a clean fist with thumb raised upright/sideways.'],
      ['isl-sister', 'SISTER', 'Sister', 'everyday', 'Sister', 'సోదరి / అక్క', 'बहन', 'S', 'Extend index and middle fingers cleanly alongside the chin/cheek.'],
      ['isl-family', 'FAMILY', 'Family', 'everyday', 'Family', 'కుటుంబం', 'परिवार', 'F', 'Angle both flat hands together overhead to form a peaked family roof.'],
      ['isl-college', 'COLLEGE', 'College', 'education', 'College', 'కళాశాల', 'कॉलेज', 'C', 'Touch both angled flat palms together into a high peaked roof shape.'],
      ['isl-office', 'OFFICE', 'Office', 'education', 'Office', 'కార్యాలయం', 'ऑफिस', 'O', 'Extend index and middle fingers horizontally side-by-side in front of chest.'],
      ['isl-rice', 'RICE', 'Rice', 'food_water', 'Rice', 'అన్నం / బియ్యం', 'चावल', 'R', 'Curve thumb and fingertips gently in a scooping rice gesture.'],
      ['isl-coffee', 'COFFEE', 'Coffee', 'food_water', 'Coffee', 'కాఫీ', 'कॉफ़ी', 'C', 'Form a curved O/C cup grip cleanly at chest level.'],
      ['isl-hungry', 'HUNGRY', 'Hungry', 'food_water', 'Hungry', 'ఆకలి', 'भूखा', 'H', 'Slide a curved C-hand downward from upper chest to stomach.'],
      ['isl-thirsty', 'THIRSTY', 'Thirsty', 'food_water', 'Thirsty', 'దాహం', 'प्यासा', 'T', 'Trace your extended index finger gently downward along your throat.'],
      ['isl-sad', 'SAD', 'Sad', 'greetings', 'Sad', 'బాధ / విచారం', 'उदास', 'S', 'Hold curved open palm drooping downward with a solemn expression.'],
      ['isl-angry', 'ANGRY', 'Angry', 'greetings', 'Angry', 'కోపం', 'गुस्सा', 'A', 'Curl fingers into a tense claw posture in front of face/chest.'],
      ['isl-tired', 'TIRED', 'Tired', 'everyday', 'Tired', 'అలసట', 'थका हुआ', 'T', 'Rest angled flat palms gently downward toward chest level.'],
      ['isl-love', 'LOVE', 'Love', 'greetings', 'Love', 'ప్రేమ', 'प्यार', 'L', 'Hold curved hand warmly against your chest/heart.'],
      ['isl-eat', 'EAT', 'Eat', 'food_water', 'Eat', 'తినండి', 'खाना', 'E', 'Pinch fingertips cleanly downward toward your lips twice.'],
      ['isl-drink', 'DRINK', 'Drink', 'food_water', 'Drink', 'తాగండి', 'पीना', 'D', 'Hold open curved fingers tilted cleanly toward your mouth.'],
      ['isl-sleep', 'SLEEP', 'Sleep', 'everyday', 'Sleep', 'నిద్ర', 'सोना', 'S', 'Hold horizontal flat fingers softly beside your cheek/head.'],
      ['isl-understand', 'UNDERSTAND', 'Understand', 'everyday', 'Understand', 'అర్థమైంది', 'समझना', 'U', 'Bring both flat palms together in an upright peak or nod affirmatively.'],
    ] as const
  ).map(([id, gloss, title, category, en, te, hi, driveLetter, guidance]) => ({
    id,
    gloss,
    title,
    category: category === 'everyday' || category === 'education' || category === 'food_water' || category === 'transportation' ? ('daily' as const) : (category as 'greetings' | 'emergency'),
    meanings: { en, te, hi },
    driveLetter,
    guidance,
    regionalNote: `Trained ISL dataset class & Folder ${driveLetter} Drive reference.`,
  })),
  ...(
    [
      ['isl-obj-pen', 'PEN', 'Pen (@ISLRTC)', 'Pen', 'పెన్ను', 'पेन', 'P', 'Hold thumb and index in a writing grip and trace across the open palm.', 'yk1x10hOd1M', 'pen (sign 1)'],
      ['isl-obj-pencil', 'PENCIL', 'Pencil (@ISLRTC)', 'Pencil', 'పెన్సిల్', 'पेंसिल', 'P', 'Touch pinched fingers lightly near mouth then glide across palm.', 'EbmFC4EitxU', 'pencil (sign 2)'],
      ['isl-obj-paper', 'PAPER', 'Paper (@ISLRTC)', 'Paper', 'కాగితం', 'कागज़', 'P', 'Brush dominant open palm across non-dominant palm.', 'KGd-YJ5cDTM', 'paper'],
      ['isl-obj-table', 'TABLE', 'Table / Desk (@ISLRTC)', 'Table / Desk', 'బల్ల / టేబుల్', 'मेज़ / टेबल', 'T', 'Stack flat forearms horizontally to represent a flat tabletop.', 'YQflbkaOx2g', 'table, desk'],
      ['isl-obj-chair', 'CHAIR', 'Chair (@ISLRTC)', 'Chair', 'కుర్చీ', 'कुर्सी', 'C', 'Place two extended fingers downward onto the opposite two fingers.', 'KoOiaLISDRI', 'chair'],
      ['isl-obj-bag', 'BAG', 'Bag (@ISLRTC)', 'Bag', 'సంచి / బ్యాగ్', 'बैग', 'B', 'Hold a fist grip near waist or shoulder like carrying a bag.', 'yqRuuOhG1Cs', 'bag'],
      ['isl-obj-bottle', 'BOTTLE', 'Bottle (@ISLRTC)', 'Bottle', 'బాటిల్', 'बोतल', 'B', 'Hold a curved C-hand above your flat palm like a bottle.', 'Rc_b4h5nFqo', 'bottle'],
      ['isl-obj-cup', 'CUP', 'Cup (@ISLRTC)', 'Cup', 'కప్పు', 'कप', 'C', 'Rest a curved C-hand onto your open palm.', 'S2TNXO2ObBo', 'cup'],
      ['isl-obj-plate', 'PLATE', 'Plate (@ISLRTC)', 'Plate', 'పళ్ళెం / ప్లేట్', 'थाली / प्लेट', 'P', 'Outline a circular plate rim with both curved hands.', 'g3I84gVyO9E', 'plate (sign 1)'],
      ['isl-obj-spoon', 'SPOON', 'Spoon (@ISLRTC)', 'Spoon', 'స్పూన్', 'चम्मच', 'S', 'Scoop dominant curved fingers upward from your cupped palm.', 'xNjvVLsrfbc', 'spoon (sign 1)'],
      ['isl-obj-bowl', 'BOWL', 'Bowl (@ISLRTC)', 'Bowl', 'గిన్నె', 'कटोरा', 'B', 'Cup both palms together in a clean bowl shape.', 'doWXendPFc0', 'bowl (sign 1)'],
      ['isl-obj-glass', 'GLASS', 'Glass (@ISLRTC)', 'Glass', 'గ్లాసు', 'गिलास', 'G', 'Hold a C-grip and tilt toward your lips cleanly.', 'l_iVlaZg-so', 'glass'],
      ['isl-obj-glasses', 'GLASSES', 'Glasses / Spectacles (@ISLRTC)', 'Glasses / Spectacles', 'కళ్ళద్దాలు', 'चश्मा', 'G', 'Form thumb-index circles around both eyes.', 'nRHDYOP78eE', 'spectacles'],
      ['isl-obj-phone', 'PHONE', 'Phone (@ISLRTC)', 'Phone', 'ఫోన్', 'फ़ोन', 'P', 'Hold a curved palm or Y-handshape cleanly beside your ear.', 'YhHAI3h-Pno', 'phone'],
      ['isl-obj-key', 'KEY', 'Key (@ISLRTC)', 'Key', 'తాళం చెవి', 'चाबी', 'K', 'Twist a bent index finger against your opposite palm.', 'FathKZe6_LI', 'key'],
      ['isl-obj-door', 'DOOR', 'Door (@ISLRTC)', 'Door', 'తలుపు', 'दरवाज़ा', 'D', 'Swing one flat palm open outward from the other stationary palm.', 'EXJmDDFi-5g', 'door'],
      ['isl-obj-window', 'WINDOW', 'Window (@ISLRTC)', 'Window', 'కిటికీ', 'खिड़की', 'W', 'Slide upper flat forearm up and down above lower arm.', 'IGLajxnXGIU', 'window'],
      ['isl-obj-fan', 'FAN', 'Fan (@ISLRTC)', 'Fan', 'ఫ్యాన్', 'पंखा', 'F', 'Rotate your index finger smoothly overhead.', 'DY7bPAPaDTM', 'fan'],
      ['isl-obj-lamp', 'LAMP', 'Lamp (@ISLRTC)', 'Lamp', 'దీపం / లైట్', 'लैंप', 'L', 'Snap pinched fingers open upward to show light beaming.', 'n_8B2_ChR7I', 'lamp'],
      ['isl-obj-tv', 'TELEVISION', 'Television (@ISLRTC)', 'Television', 'టీవీ', 'टीवी', 'T', 'Trace screen edges cleanly as shown in the @ISLRTC clip.', 'J0Jx4BIuGn0', 'television'],
      ['isl-obj-laptop', 'LAPTOP', 'Laptop / Computer (@ISLRTC)', 'Laptop / Computer', 'ల్యాప్‌టాప్', 'लैपटॉप', 'L', 'Lift top hand open from bottom palm like a laptop lid.', 'zkOqvdkGpS4', 'laptop (sign 2)'],
      ['isl-obj-clock', 'CLOCK', 'Clock (@ISLRTC)', 'Clock', 'గడియారం', 'घड़ी', 'C', 'Tap wrist watch spot then trace clock circle.', 'Ju08b0MS8-4', 'clock (sign2)'],
      ['isl-obj-money', 'MONEY', 'Money (@ISLRTC)', 'Money', 'డబ్బు', 'पैसा', 'M', 'Tap pinched O-hand twice onto open upward palm.', 'yzO4HfBGZO4', 'Money'],
      ['isl-obj-box', 'BOX', 'Box (@ISLRTC)', 'Box', 'బాక్స్', 'डिब्बा', 'B', 'Shape four sides of a box with flat hands.', 'OC7HHIF25ik', 'box'],
      ['isl-obj-soap', 'SOAP', 'Soap (@ISLRTC)', 'Soap', 'సబ్బు', 'साबुन', 'S', 'Rub open palms together in a clean hand-washing motion.', 'hurQiZ-f8WI', 'soap'],
      ['isl-obj-towel', 'TOWEL', 'Towel (@ISLRTC)', 'Towel', 'టవల్', 'तौलिया', 'T', 'Move closed fists side-to-side behind shoulders or chest.', 'yNv7aFGlGFA', 'towel'],
      ['isl-obj-mirror', 'MIRROR', 'Mirror (@ISLRTC)', 'Mirror', 'అద్దం', 'आईना', 'M', 'Hold flat open palm facing face and tilt gently.', 'I5Nw8MVpZt8', 'mirror'],
      ['isl-obj-scissors', 'SCISSORS', 'Scissors (@ISLRTC)', 'Scissors', 'కత్తెర', 'कैंची', 'S', 'Open and close extended index & middle fingers smoothly.', '2Os6w6jmxIg', 'scissors'],
      ['isl-obj-umbrella', 'UMBRELLA', 'Umbrella (@ISLRTC)', 'Umbrella', 'గొడుగు', 'छाता', 'U', 'Push upper fist cleanly upward above lower grip.', '1xTATM3v8k4', 'umbrella (sign 1)'],
      ['isl-obj-sofa', 'SOFA', 'Sofa (@ISLRTC)', 'Sofa', 'సోఫా', 'सोफ़ा', 'S', 'Sweep flat palms outward along seat level.', 'ds5AgTizcgg', 'sofa'],
    ] as const
  ).map(([id, gloss, title, en, te, hi, driveLetter, guidance, youtubeVideoId, youtubeTitle]) => ({
    id,
    gloss,
    title,
    category: 'daily' as const,
    meanings: { en, te, hi },
    driveLetter,
    guidance,
    regionalNote: `Official ISLRTC YouTube dictionary video ("${youtubeTitle}") + Folder ${driveLetter} reference.`,
    youtubeVideoId,
    youtubeTitle,
  })),
];

export const ISL_SENTENCE_MODULES: IslSentenceModule[] = [
  {
    id: 'isl-sent-hello-how',
    title: '51 · "Hello, how are you?"',
    tokens: ['HELLO', 'YOU', 'HOW'],
    grammarRule: 'ISL Greeting + WH-Final: HELLO + YOU + HOW',
    translations: {
      en: 'Hello, how are you?',
      te: 'నమస్కారం, మీరు ఎలా ఉన్నారు?',
      hi: 'नमस्ते, आप कैसे हैं?',
    },
    regionalNote: 'Combines open greeting with WH-question sign at the end.',
  },
  {
    id: 'isl-sent-good-morning',
    title: '52 · "Good morning."',
    tokens: ['GOOD', 'MORNING'],
    grammarRule: 'ISL Time Greeting: GOOD + MORNING',
    translations: {
      en: 'Good morning.',
      te: 'శుభోదయం.',
      hi: 'सुप्रभात।',
    },
    regionalNote: 'Raised palm reflects morning sunrise.',
  },
  {
    id: 'isl-sent-good-afternoon',
    title: '53 · "Good afternoon."',
    tokens: ['GOOD', 'AFTERNOON'],
    grammarRule: 'ISL Time Greeting: GOOD + AFTERNOON',
    translations: {
      en: 'Good afternoon.',
      te: 'శుభ మధ్యాహ్నం.',
      hi: 'शुभ दोपहर।',
    },
    regionalNote: 'Standard afternoon greeting in ISL.',
  },
  {
    id: 'isl-sent-good-evening',
    title: '54 · "Good evening."',
    tokens: ['GOOD', 'EVENING'],
    grammarRule: 'ISL Time Greeting: GOOD + EVENING',
    translations: {
      en: 'Good evening.',
      te: 'శుభ సాయంత్రం.',
      hi: 'शुभ संध्या।',
    },
    regionalNote: 'Setting palm motion denotes evening time.',
  },
  {
    id: 'isl-sent-good-night',
    title: '55 · "Good night."',
    tokens: ['GOOD', 'NIGHT'],
    grammarRule: 'ISL Time Greeting: GOOD + NIGHT',
    translations: {
      en: 'Good night.',
      te: 'శుభ రాత్రి.',
      hi: 'शुभ रात्रि।',
    },
    regionalNote: 'Downward arc across forearm marks nightfall.',
  },
  {
    id: 'isl-sent-how-are-you',
    title: '56 · "How are you?"',
    tokens: ['YOU', 'HOW'],
    grammarRule: 'ISL WH-Final Question: YOU + HOW',
    translations: {
      en: 'How are you?',
      te: 'మీరు ఎలా ఉన్నారు?',
      hi: 'आप कैसे हैं?',
    },
    regionalNote: 'Eyebrows furrow/lower on HOW at the end.',
  },
  {
    id: 'isl-sent-fine',
    title: '57 · "I am fine."',
    tokens: ['I', 'FINE'],
    grammarRule: 'ISL State Reply: I + FINE',
    translations: {
      en: 'I am fine.',
      te: 'నేను బాగున్నాను.',
      hi: 'मैं ठीक हूँ।',
    },
    regionalNote: 'Affirmative chest tap or thumbs-up.',
  },
  {
    id: 'isl-sent-name',
    title: '58 · "What is your name?"',
    tokens: ['YOU', 'NAME', 'WHAT'],
    grammarRule: 'ISL WH-Final Grammar: YOU + NAME + WHAT + furrowed question brow',
    translations: {
      en: 'What is your name?',
      te: 'మీ పేరు ఏమిటి?',
      hi: 'आपका नाम क्या है?',
    },
    regionalNote: 'WH-signs (WHAT, WHERE, HOW) close ISL information questions.',
  },
  {
    id: 'isl-sent-my-name',
    title: '59 · "My name is Rahul."',
    tokens: ['ME', 'NAME'],
    grammarRule: 'ISL Introduction: ME + NAME + (Fingerspell Name)',
    translations: {
      en: 'My name is Rahul.',
      te: 'నా పేరు రాహుల్.',
      hi: 'मेरा नाम राहुल है।',
    },
    regionalNote: 'Fingerspell names letter-by-letter using ISLRTC A–Z after NAME.',
  },
  {
    id: 'isl-sent-nice-meet',
    title: '60 · "Nice to meet you."',
    tokens: ['NICE', 'MEET', 'YOU'],
    grammarRule: 'ISL Polite Introduction: NICE + MEET + YOU',
    translations: {
      en: 'Nice to meet you.',
      te: 'మిమ్మల్ని కలవడం సంతోషంగా ఉంది.',
      hi: 'आपसे मिलकर अच्छा लगा।',
    },
    regionalNote: 'Two index fingers coming together represents meeting.',
  },
  {
    id: 'isl-sent-thank-very-much',
    title: '61 · "Thank you very much."',
    tokens: ['THANK_YOU', 'VERY'],
    grammarRule: 'ISL Emphatic Gratitude: THANK_YOU + VERY',
    translations: {
      en: 'Thank you very much.',
      te: 'చాలా ధన్యవాదాలు.',
      hi: 'बहुत-बहुत धन्यवाद।',
    },
    regionalNote: 'Pair facial warmth with outward palm movement.',
  },
  {
    id: 'isl-sent-welcome',
    title: '62 · "You are welcome."',
    tokens: ['YOU', 'WELCOME'],
    grammarRule: 'ISL Polite Response: YOU + WELCOME',
    translations: {
      en: 'You are welcome.',
      te: 'మీకు స్వాగతం.',
      hi: 'आपका स्वागत है।',
    },
    regionalNote: 'Open palm sweeps gently inward.',
  },
  {
    id: 'isl-sent-please-help',
    title: '63 · "Please help me."',
    tokens: ['PLEASE', 'HELP', 'ME'],
    grammarRule: 'ISL Request: PLEASE + HELP + ME',
    translations: {
      en: 'Please help me.',
      te: 'దయచేసి నాకు సహాయం చేయండి.',
      hi: 'कृपया मेरी मदद करें।',
    },
    regionalNote: 'Namaste/chest rub paired with supportive palm lift.',
  },
  {
    id: 'isl-sent-sorry',
    title: '64 · "I am sorry."',
    tokens: ['I', 'SORRY'],
    grammarRule: 'ISL Apology: I + SORRY',
    translations: {
      en: 'I am sorry.',
      te: 'నన్ను క్షమించండి.',
      hi: 'मुझे खेद है / माफ़ कीजिए।',
    },
    regionalNote: 'Facial remorse reinforces the sign clearly.',
  },
  {
    id: 'isl-sent-excuse-me',
    title: '65 · "Excuse me."',
    tokens: ['EXCUSE', 'ME'],
    grammarRule: 'ISL Attention / Courtesy: EXCUSE + ME',
    translations: {
      en: 'Excuse me.',
      te: 'క్షమించండి / దయచేసి వినండి.',
      hi: 'माफ़ कीजिए / सुनिए।',
    },
    regionalNote: 'Light fingertip brush across opposite palm.',
  },
  {
    id: 'isl-sent-yes-understand',
    title: '66 · "Yes, I understand."',
    tokens: ['YES', 'I', 'UNDERSTAND'],
    grammarRule: 'ISL Affirmative Comprehension: YES + I + UNDERSTAND',
    translations: {
      en: 'Yes, I understand.',
      te: 'అవును, నాకు అర్థమైంది.',
      hi: 'हाँ, मैं समझ गया।',
    },
    regionalNote: 'Pair with an affirmative head nod.',
  },
  {
    id: 'isl-sent-no-understand',
    title: '67 · "No, I don\'t understand."',
    tokens: ['NO', 'I', 'NO', 'UNDERSTAND'],
    grammarRule: 'ISL Negation: NO + I + NO + UNDERSTAND + head shake',
    translations: {
      en: "No, I don't understand.",
      te: 'లేదు, నాకు అర్థం కాలేదు.',
      hi: 'नहीं, मुझे समझ नहीं आया।',
    },
    regionalNote: 'Negative head shake is essential non-manual grammar in ISL.',
  },
  {
    id: 'isl-sent-repeat',
    title: '68 · "Please repeat it."',
    tokens: ['PLEASE', 'REPEAT'],
    grammarRule: 'ISL Clarification Request: PLEASE + REPEAT',
    translations: {
      en: 'Please repeat it.',
      te: 'దయచేసి మళ్ళీ చెప్పండి.',
      hi: 'कृपया इसे दोहराएं।',
    },
    regionalNote: 'Useful during live two-way conversations.',
  },
  {
    id: 'isl-sent-slowly',
    title: '69 · "Please speak slowly."',
    tokens: ['PLEASE', 'SPEAK', 'SLOWLY'],
    grammarRule: 'ISL Pacing Request: PLEASE + SPEAK + SLOWLY',
    translations: {
      en: 'Please speak slowly.',
      te: 'దయచేసి నెమ్మదిగా మాట్లాడండి.',
      hi: 'कृपया धीरे बोलें।',
    },
    regionalNote: 'Slow upward slide along the back of the opposite hand.',
  },
  {
    id: 'isl-sent-can-help',
    title: '70 · "Can you help me?"',
    tokens: ['YOU', 'HELP', 'ME'],
    grammarRule: 'ISL Yes/No Question: YOU + HELP + ME + raised brows',
    translations: {
      en: 'Can you help me?',
      te: 'మీరు నాకు సహాయం చేయగలరా?',
      hi: 'क्या आप मेरी मदद कर सकते हैं?',
    },
    regionalNote: 'Raise eyebrows for Yes/No question intonation.',
  },
  {
    id: 'isl-sent-doing',
    title: '71 · "What are you doing?"',
    tokens: ['YOU', 'DO', 'WHAT'],
    grammarRule: 'ISL WH-Final Question: YOU + DO + WHAT',
    translations: {
      en: 'What are you doing?',
      te: 'మీరు ఏం చేస్తున్నారు?',
      hi: 'आप क्या कर रहे हैं?',
    },
    regionalNote: 'WH-question word closes the sentence.',
  },
  {
    id: 'isl-sent-where-going',
    title: '72 · "Where are you going?"',
    tokens: ['YOU', 'GO', 'WHERE'],
    grammarRule: 'ISL WH-Final Question: YOU + GO + WHERE',
    translations: {
      en: 'Where are you going?',
      te: 'మీరు ఎక్కడికి వెళ్తున్నారు?',
      hi: 'आप कहाँ जा रहे हैं?',
    },
    regionalNote: 'Index/palm movement forward followed by WHERE.',
  },
  {
    id: 'isl-sent-where-live',
    title: '73 · "Where do you live?"',
    tokens: ['YOU', 'LIVE', 'WHERE'],
    grammarRule: 'ISL WH-Final Question: YOU + LIVE + WHERE',
    translations: {
      en: 'Where do you live?',
      te: 'మీరు ఎక్కడ ఉంటారు?',
      hi: 'आप कहाँ रहते हैं?',
    },
    regionalNote: 'Standard residential inquiry in ISL.',
  },
  {
    id: 'isl-sent-busy',
    title: '74 · "Are you busy?"',
    tokens: ['YOU', 'BUSY'],
    grammarRule: 'ISL Yes/No Question: YOU + BUSY + raised brows',
    translations: {
      en: 'Are you busy?',
      te: 'మీరు బిజీగా ఉన్నారా?',
      hi: 'क्या आप व्यस्त हैं?',
    },
    regionalNote: 'Raised brows turn statement into a question.',
  },
  {
    id: 'isl-sent-free',
    title: '75 · "Are you free now?"',
    tokens: ['YOU', 'FREE', 'TODAY'],
    grammarRule: 'ISL Yes/No Question: YOU + FREE + TODAY/NOW',
    translations: {
      en: 'Are you free now?',
      te: 'మీరు ఇప్పుడు ఖాళీగా ఉన్నారా?',
      hi: 'क्या आप अभी खाली हैं?',
    },
    regionalNote: 'Time sign pairs cleanly with availability.',
  },
  {
    id: 'isl-sent-happy',
    title: '76 · "I am happy."',
    tokens: ['I', 'HAPPY'],
    grammarRule: 'ISL Emotion Statement: I + HAPPY',
    translations: {
      en: 'I am happy.',
      te: 'నేను సంతోషంగా ఉన్నాను.',
      hi: 'मैं खुश हूँ।',
    },
    regionalNote: 'Smile reinforces HAPPY naturally.',
  },
  {
    id: 'isl-sent-sad',
    title: '77 · "I am sad."',
    tokens: ['I', 'SAD'],
    grammarRule: 'ISL Emotion Statement: I + SAD',
    translations: {
      en: 'I am sad.',
      te: 'నేను బాధగా ఉన్నాను.',
      hi: 'मैं उदास हूँ।',
    },
    regionalNote: 'Downward palm with solemn brow.',
  },
  {
    id: 'isl-sent-tired',
    title: '78 · "I am tired."',
    tokens: ['I', 'TIRED'],
    grammarRule: 'ISL State Expression: I + TIRED',
    translations: {
      en: 'I am tired.',
      te: 'నేను అలసిపోయాను.',
      hi: 'मैं थका हुआ हूँ।',
    },
    regionalNote: 'Relaxed shoulder droop completes the sign.',
  },
  {
    id: 'isl-sent-hungry',
    title: '79 · "I am hungry."',
    tokens: ['I', 'HUNGRY'],
    grammarRule: 'ISL State Expression: I + HUNGRY',
    translations: {
      en: 'I am hungry.',
      te: 'నాకు ఆకలిగా ఉంది.',
      hi: 'मुझे भूख लगी है।',
    },
    regionalNote: 'Downward chest C-hand slide.',
  },
  {
    id: 'isl-sent-thirsty',
    title: '80 · "I am thirsty."',
    tokens: ['I', 'THIRSTY'],
    grammarRule: 'ISL State Expression: I + THIRSTY',
    translations: {
      en: 'I am thirsty.',
      te: 'నాకు దాహంగా ఉంది.',
      hi: 'मुझे प्यास लगी है।',
    },
    regionalNote: 'Index traces gently down throat.',
  },
  {
    id: 'isl-sent-need-water',
    title: '81 · "I need water."',
    tokens: ['I', 'WATER', 'NEED'],
    grammarRule: 'ISL Subject-Object-Verb (SOV): I + WATER + NEED',
    translations: {
      en: 'I need water.',
      te: 'నాకు నీళ్ళు కావాలి.',
      hi: 'मुझे पानी चाहिए।',
    },
    regionalNote: 'Matches Indian SOV word order cleanly.',
  },
  {
    id: 'isl-sent-want-food',
    title: '82 · "I want food."',
    tokens: ['I', 'FOOD', 'WANT'],
    grammarRule: 'ISL Subject-Object-Verb (SOV): I + FOOD + WANT',
    translations: {
      en: 'I want food.',
      te: 'నాకు భోజనం కావాలి.',
      hi: 'मुझे खाना चाहिए।',
    },
    regionalNote: 'Omits English helper words.',
  },
  {
    id: 'isl-sent-have-eaten',
    title: '83 · "Have you eaten?"',
    tokens: ['YOU', 'EAT'],
    grammarRule: 'ISL Yes/No Question: YOU + EAT + raised brows',
    translations: {
      en: 'Have you eaten?',
      te: 'మీరు భోజనం చేశారా?',
      hi: 'क्या आपने खाना खाया?',
    },
    regionalNote: 'Common warm Indian daily greeting.',
  },
  {
    id: 'isl-sent-going-home',
    title: '84 · "I am going home."',
    tokens: ['I', 'HOME', 'GO'],
    grammarRule: 'ISL SOV Order: I + HOME + GO',
    translations: {
      en: 'I am going home.',
      te: 'నేను ఇంటికి వెళ్తున్నాను.',
      hi: 'मैं घर जा रहा हूँ।',
    },
    regionalNote: 'Destination precedes directional verb GO.',
  },
  {
    id: 'isl-sent-come-here',
    title: '85 · "Come here."',
    tokens: ['COME', 'HERE'],
    grammarRule: 'ISL Directive: COME + HERE',
    translations: {
      en: 'Come here.',
      te: 'ఇక్కడికి రండి.',
      hi: 'यहाँ आइए।',
    },
    regionalNote: 'Beckon inward toward signer.',
  },
  {
    id: 'isl-sent-sit-down',
    title: '86 · "Please sit down."',
    tokens: ['PLEASE', 'SIT'],
    grammarRule: 'ISL Polite Request: PLEASE + SIT',
    translations: {
      en: 'Please sit down.',
      te: 'దయచేసి కూర్చోండి.',
      hi: 'कृपया बैठ जाइए।',
    },
    regionalNote: 'Clean polite gesture for guests or visitors.',
  },
  {
    id: 'isl-sent-stand-up',
    title: '87 · "Please stand up."',
    tokens: ['PLEASE', 'STAND'],
    grammarRule: 'ISL Polite Request: PLEASE + STAND',
    translations: {
      en: 'Please stand up.',
      te: 'దయచేసి నిలబడండి.',
      hi: 'कृपया खड़े हो जाइए।',
    },
    regionalNote: 'Two upright fingers stand on opposite open palm.',
  },
  {
    id: 'isl-sent-wait-me',
    title: '88 · "Wait for me."',
    tokens: ['ME', 'WAIT'],
    grammarRule: 'ISL SOV Request: ME + WAIT',
    translations: {
      en: 'Wait for me.',
      te: 'నా కోసం ఆగండి.',
      hi: 'मेरा इंतज़ार करें।',
    },
    regionalNote: 'Point to self then raise calm WAIT palms.',
  },
  {
    id: 'isl-sent-lets-go',
    title: '89 · "Let\'s go."',
    tokens: ['WE', 'GO'],
    grammarRule: 'ISL Collective Action: WE + GO',
    translations: {
      en: "Let's go.",
      te: 'మనం వెళ్దాం.',
      hi: 'चलो चलते हैं।',
    },
    regionalNote: 'Subject WE followed by forward GO.',
  },
  {
    id: 'isl-sent-stop-here',
    title: '90 · "Stop here."',
    tokens: ['STOP', 'HERE'],
    grammarRule: 'ISL Directive: STOP + HERE',
    translations: {
      en: 'Stop here.',
      te: 'ఇక్కడే ఆపండి.',
      hi: 'यहीं रुकिए।',
    },
    regionalNote: 'Clear open stop posture plus HERE.',
  },
  {
    id: 'isl-sent-what-time',
    title: '91 · "What time is it?"',
    tokens: ['TIME', 'WHAT'],
    grammarRule: 'ISL WH-Final Time Question: TIME + WHAT',
    translations: {
      en: 'What time is it?',
      te: 'ఇప్పుడు సమయం ఎంత అయింది?',
      hi: 'क्या समय हुआ है?',
    },
    regionalNote: 'Tap wrist TIME then sign WHAT with question brows.',
  },
  {
    id: 'isl-sent-getting-late',
    title: '92 · "I am getting late."',
    tokens: ['I', 'LATE'],
    grammarRule: 'ISL State Expression: I + LATE',
    translations: {
      en: 'I am getting late.',
      te: 'నాకు ఆలస్యం అవుతోంది.',
      hi: 'मुझे देर हो रही है।',
    },
    regionalNote: 'Common transit & work expression.',
  },
  {
    id: 'isl-sent-see-tomorrow',
    title: '93 · "See you tomorrow."',
    tokens: ['SEE', 'YOU', 'TOMORROW'],
    grammarRule: 'ISL Farewell: SEE + YOU + TOMORROW',
    translations: {
      en: 'See you tomorrow.',
      te: 'రేపు కలుద్దాం.',
      hi: 'कल मिलते हैं।',
    },
    regionalNote: 'Cheek arc forward expresses tomorrow.',
  },
  {
    id: 'isl-sent-see-later',
    title: '94 · "See you later."',
    tokens: ['SEE', 'YOU', 'LATER'],
    grammarRule: 'ISL Farewell: SEE + YOU + LATER',
    translations: {
      en: 'See you later.',
      te: 'తర్వాత కలుద్దాం.',
      hi: 'बाद में मिलते हैं।',
    },
    regionalNote: 'Used for same-day farewells.',
  },
  {
    id: 'isl-sent-bus-stop',
    title: '95 · "Where is the bus stop?"',
    tokens: ['BUS', 'STOP', 'WHERE'],
    grammarRule: 'ISL WH-Final Transit Question: BUS + STOP + WHERE',
    translations: {
      en: 'Where is the bus stop?',
      te: 'బస్ స్టాప్ ఎక్కడ ఉంది?',
      hi: 'बस स्टॉप कहाँ है?',
    },
    regionalNote: 'Place WHERE at the end with furrowed question brow.',
  },
  {
    id: 'isl-sent-need-doctor',
    title: '96 · "I need a doctor."',
    tokens: ['I', 'DOCTOR', 'NEED'],
    grammarRule: 'ISL Urgent SOV Request: I + DOCTOR + NEED',
    translations: {
      en: 'I need a doctor.',
      te: 'నాకు డాక్టర్ అవసరం ఉంది.',
      hi: 'मुझे डॉक्टर की ज़रूरत है।',
    },
    regionalNote: 'High-priority medical emergency phrase.',
  },
  {
    id: 'isl-sent-not-well',
    title: '97 · "I am not feeling well."',
    tokens: ['I', 'NO', 'FEEL', 'GOOD'],
    grammarRule: 'ISL Health Statement: I + NO + FEEL + GOOD',
    translations: {
      en: 'I am not feeling well.',
      te: 'నాకు ఆరోగ్యం బాగాలేదు.',
      hi: 'मेरी तबीयत ठीक नहीं है।',
    },
    regionalNote: 'Pair with slight discomfort expression.',
  },
  {
    id: 'isl-sent-call-friend',
    title: '98 · "Please call my friend."',
    tokens: ['PLEASE', 'FRIEND', 'CALL'],
    grammarRule: 'ISL Request: PLEASE + FRIEND + CALL',
    translations: {
      en: 'Please call my friend.',
      te: 'దయచేసి నా స్నేహితుడికి ఫోన్ చేయండి.',
      hi: 'कृपया मेरे दोस्त को कॉल करें।',
    },
    regionalNote: 'Helpful for emergency or service desk requests.',
  },
  {
    id: 'isl-sent-dont-worry',
    title: '99 · "Don\'t worry."',
    tokens: ['NO', 'WORRY'],
    grammarRule: 'ISL Reassurance: NO + WORRY + head shake',
    translations: {
      en: "Don't worry.",
      te: 'చింతించకండి.',
      hi: 'चिंता मत करो।',
    },
    regionalNote: 'Calm reassuring expression paired with NO + WORRY.',
  },
  {
    id: 'isl-sent-nice-day',
    title: '100 · "Have a nice day."',
    tokens: ['NICE', 'DAY'],
    grammarRule: 'ISL Warm Farewell: NICE + DAY',
    translations: {
      en: 'Have a nice day.',
      te: 'మీ రోజు శుభప్రదంగా ఉండాలని కోరుకుంటున్నాను.',
      hi: 'आपका दिन शुभ हो।',
    },
    regionalNote: 'Warm polite closing across conversations.',
  },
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
