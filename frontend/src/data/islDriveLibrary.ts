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
      ['isl-home', 'HOME', 'Home / House', 'everyday', 'Home', 'ఇల్లు', 'घर', 'H', 'Shape roof fingertips or mouth-to-cheek tap; compare Folder H.'],
      ['isl-friend', 'FRIEND', 'Friend', 'everyday', 'Friend', 'స్నేహితుడు', 'दोस्त', 'F', 'Hook or clasp index fingers together warmly.'],
      ['isl-happy', 'HAPPY', 'Happy / Joy', 'greetings', 'Happy', 'సంతోషం', 'खुश', 'H', 'Brush chest upward smoothly with a smiling expression.'],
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
  {
    id: 'isl-sent-family-school',
    title: 'ISL Time-First SOV: "Yesterday brother and sister read at school"',
    tokens: ['YESTERDAY', 'BROTHER', 'SISTER', 'SCHOOL', 'READ'],
    grammarRule: 'ISL Time-Topic-Verb: Time sign (YESTERDAY) opens the clause before subject & verb',
    translations: {
      en: 'Yesterday my brother and sister read at school.',
      te: 'నిన్న మా అన్నయ్య మరియు సోదరి పాఠశాలలో చదివారు.',
      hi: 'कल मेरे भाई और बहन ने स्कूल में पढ़ा।',
    },
    regionalNote: 'In ISL, time markers (TODAY, TOMORROW, YESTERDAY) consistently come at the beginning.',
  },
  {
    id: 'isl-sent-tea-how-many',
    title: 'ISL Quantity WH-Final: "How many cups of tea do you want?"',
    tokens: ['YOU', 'TEA', 'WANT', 'HOW_MANY'],
    grammarRule: 'ISL Topic + WH-Quantity Final: YOU + TEA + WANT + HOW_MANY',
    translations: {
      en: 'How many cups of tea do you want?',
      te: 'మీకు ఎన్ని కప్పుల టీ కావాలి?',
      hi: 'आपको कितने कप चाय चाहिए?',
    },
    regionalNote: 'Raise eyebrows for yes/no offers and furrow brows at the end on HOW_MANY.',
  },
  {
    id: 'isl-sent-why-tired',
    title: 'ISL Non-Manual Emotion: "Why are you tired?"',
    tokens: ['YOU', 'TIRED', 'WHY'],
    grammarRule: 'ISL Subject + State + WH-Final with slumped posture & question brow',
    translations: {
      en: 'Why are you tired?',
      te: 'మీరు ఎందుకు అలసిపోయారు?',
      hi: 'आप क्यों थके हुए हैं?',
    },
    regionalNote: 'Body posture (slumped shoulders) and facial expression reinforce states like TIRED and ANGRY.',
  },
  {
    id: 'isl-sent-train-night',
    title: 'ISL Future Time: "Tomorrow the train arrives late at night"',
    tokens: ['TOMORROW', 'NIGHT', 'TRAIN', 'LATE'],
    grammarRule: 'ISL Time-Frame First: TOMORROW + NIGHT + TRAIN + LATE',
    translations: {
      en: 'Tomorrow night the train will be late.',
      te: 'రేపు రాత్రి రైలు ఆలస్యంగా వస్తుంది.',
      hi: 'कल रात ट्रेन देर से आएगी।',
    },
    regionalNote: 'Forward cheek arc for TOMORROW contrasts clearly with backward shoulder arc for YESTERDAY.',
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
    prompt: 'Where do WH-question words (WHAT, WHERE, WHY, HOW_MANY) typically appear in authentic ISL grammar?',
    options: [
      'At the start like English ("WHERE BATHROOM")',
      'At the end of the clause ("BATHROOM WHERE" / "YOU TIRED WHY") with furrowed brows',
      'Inside the middle of a verb',
    ],
    answerIndex: 1,
    explanation:
      'ISL places WH-question signs at the end (e.g., YOU NAME WHAT / YOU TIRED WHY) paired with furrowed brow non-manual markers.',
    driveLetter: 'W',
  },
  {
    id: 'isl-q3',
    prompt: 'Which sentence structure does ISL follow instead of word-for-word English?',
    options: [
      'English SVO with articles ("is", "the", "a") signed word-by-word',
      'Time-first / Subject-Object-Verb / Topic-Comment without English auxiliary filler words',
      'Random ungrammatical word order',
    ],
    answerIndex: 1,
    explanation:
      'ISL places time markers first (e.g., TOMORROW), follows SOV / Topic-Comment order (e.g., I WATER WANT), and omits helper verbs.',
    driveLetter: 'I',
  },
  {
    id: 'isl-q4',
    prompt: 'How do facial expressions, head movement, and body posture contribute to ISL meaning?',
    options: [
      'They are only decorative and carry no grammar',
      'Raised/furrowed brows mark questions, head shakes negate clauses, and posture conveys urgency or state (e.g. TIRED, ANGRY)',
      'Only hand position matters in ISL',
    ],
    answerIndex: 1,
    explanation:
      'Non-manual markers (facial expressions, head nods/shakes, and upper-body posture) encode question grammar, negation, and emotional intensity in ISL.',
    driveLetter: 'H',
  },
  {
    id: 'isl-q5',
    prompt: 'How are future (TOMORROW) and past (YESTERDAY) distinguished along the ISL timeline?',
    options: [
      'TOMORROW arcs forward away from the cheek, whereas YESTERDAY arcs backward over the shoulder',
      'Both signs move straight downward toward the floor',
      'Only fingerspelling is used for time words',
    ],
    answerIndex: 0,
    explanation:
      'In ISL spatial timeline grammar, future time moves forward in front of the signer (TOMORROW) while past time moves backward behind the shoulder (YESTERDAY).',
    driveLetter: 'T',
  },
];
