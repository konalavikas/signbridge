import { ISL_DICTIONARY } from '../data/islDictionary';
import { DEFAULT_EMERGENCY_PHRASES } from '../data/emergencyPhrases';
import type { SignDictionaryEntry, SupportedLanguage } from '../types/sign';
import {
  detectScriptLanguage,
  lookupRuleTranslationToEnglish,
  translateWithBackend,
} from './sentenceBuilder';
import { getApiBaseUrl } from './apiConfig';

export interface ReverseTranslationResult {
  originalText: string;
  matchedSigns: SignDictionaryEntry[];
  unsupportedTokens: string[];
  islGlossSequence: string[];
}

export interface MultilingualIslTranslation {
  originalText: string;
  sourceLanguage: SupportedLanguage;
  englishText: string;
  wasTranslatedToEnglish: boolean;
  usedBackend: boolean;
  reverse: ReverseTranslationResult;
}

const STOP_WORDS = new Set([
  'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'the', 'a', 'an', 'some', 'any', 'this', 'that', 'these', 'those',
  'to', 'of', 'for', 'in', 'on', 'at', 'by', 'with', 'from', 'into', 'about',
  'do', 'does', 'did', 'can', 'could', 'would', 'will', 'shall', 'should', 'may', 'might', 'must',
  'have', 'has', 'had', 'having',
  'and', 'or', 'but', 'so', 'then', 'than', 'very', 'really', 'just', 'too',
  'it', 'its', 'there', 'lets', 'let',
]);

const SYNONYM_TO_GLOSS: Record<string, string> = {
  hi: 'HELLO',
  hey: 'HELLO',
  hello: 'HELLO',
  namaste: 'NAMASTE',
  greetings: 'NAMASTE',
  goodbye: 'GOODBYE',
  bye: 'GOODBYE',
  welcome: 'WELCOME',
  thanks: 'THANK_YOU',
  thank: 'THANK_YOU',
  please: 'PLEASE',
  kindly: 'PLEASE',
  sorry: 'SORRY',
  apologize: 'SORRY',
  excuse: 'EXCUSE_ME',
  pardon: 'SORRY',
  i: 'I',
  me: 'I',
  my: 'I',
  mine: 'I',
  myself: 'I',
  we: 'WE',
  us: 'WE',
  our: 'WE',
  ours: 'WE',
  you: 'YOU',
  your: 'YOU',
  yours: 'YOU',
  u: 'YOU',
  ya: 'YOU',
  yes: 'YES',
  yeah: 'YES',
  yep: 'YES',
  sure: 'YES',
  no: 'NO',
  not: 'NO',
  nope: 'NO',
  never: 'NO',
  want: 'WANT',
  wants: 'WANT',
  wanted: 'WANT',
  wanting: 'WANT',
  like: 'WANT',
  need: 'NEED',
  needs: 'NEED',
  needed: 'NEED',
  needing: 'NEED',
  require: 'NEED',
  water: 'WATER',
  drink: 'WATER',
  drinking: 'WATER',
  thirsty: 'WATER',
  food: 'FOOD',
  eat: 'FOOD',
  eating: 'FOOD',
  hungry: 'HUNGRY',
  sleep: 'SLEEP',
  sleeping: 'SLEEP',
  sleepy: 'SLEEP',
  accident: 'ACCIDENT',
  crash: 'ACCIDENT',
  fire: 'FIRE',
  flame: 'FIRE',
  flames: 'FIRE',
  meal: 'FOOD',
  lunch: 'FOOD',
  dinner: 'FOOD',
  breakfast: 'FOOD',
  tea: 'TEA',
  chai: 'TEA',
  coffee: 'TEA',
  milk: 'MILK',
  help: 'HELP',
  helps: 'HELP',
  helping: 'HELP',
  helped: 'HELP',
  assist: 'HELP',
  assistance: 'HELP',
  doctor: 'DOCTOR',
  doctors: 'DOCTOR',
  hospital: 'HOSPITAL',
  clinic: 'HOSPITAL',
  medicine: 'MEDICINE',
  medicines: 'MEDICINE',
  tablet: 'MEDICINE',
  tablets: 'MEDICINE',
  pill: 'MEDICINE',
  pills: 'MEDICINE',
  deaf: 'DEAF',
  lost: 'LOST',
  missing: 'LOST',
  family: 'FAMILY',
  pain: 'PAIN',
  hurt: 'PAIN',
  hurts: 'PAIN',
  hurting: 'PAIN',
  ache: 'PAIN',
  emergency: 'EMERGENCY',
  urgent: 'EMERGENCY',
  police: 'POLICE',
  cop: 'POLICE',
  security: 'POLICE',
  name: 'NAME',
  names: 'NAME',
  what: 'WHAT',
  which: 'WHAT',
  where: 'WHERE',
  how: 'HOW',
  doing: 'DO',
  done: 'DO',
  make: 'DO',
  making: 'DO',
  fine: 'FINE',
  okay: 'FINE',
  ok: 'FINE',
  well: 'FINE',
  alright: 'FINE',
  good: 'GOOD',
  great: 'GOOD',
  nice: 'GOOD',
  awesome: 'GOOD',
  better: 'GOOD',
  best: 'GOOD',
  bad: 'BAD',
  terrible: 'BAD',
  wrong: 'BAD',
  morning: 'MORNING',
  happy: 'HAPPY',
  glad: 'HAPPY',
  joy: 'HAPPY',
  come: 'COME',
  comes: 'COME',
  coming: 'COME',
  came: 'COME',
  arrive: 'COME',
  go: 'GO',
  goes: 'GO',
  going: 'GO',
  went: 'GO',
  leave: 'GO',
  leaving: 'GO',
  wait: 'WAIT',
  waits: 'WAIT',
  waiting: 'WAIT',
  hold: 'WAIT',
  here: 'HERE',
  today: 'TODAY',
  now: 'TODAY',
  tomorrow: 'TOMORROW',
  yesterday: 'YESTERDAY',
  night: 'NIGHT',
  tonight: 'NIGHT',
  late: 'LATE',
  delayed: 'LATE',
  time: 'TIME',
  when: 'WHEN',
  soon: 'TIME',
  later: 'TIME',
  hour: 'TIME',
  why: 'WHY',
  home: 'HOME',
  house: 'HOME',
  room: 'HOME',
  friend: 'FRIEND',
  friends: 'FRIEND',
  buddy: 'FRIEND',
  brother: 'BROTHER',
  brothers: 'BROTHER',
  bro: 'BROTHER',
  sister: 'SISTER',
  sisters: 'SISTER',
  sis: 'SISTER',
  people: 'PEOPLE',
  everyone: 'PEOPLE',
  crowd: 'PEOPLE',
  person: 'PEOPLE',
  mother: 'MOTHER',
  mom: 'MOTHER',
  mama: 'MOTHER',
  amma: 'MOTHER',
  child: 'CHILD',
  children: 'CHILD',
  kid: 'CHILD',
  kids: 'CHILD',
  baby: 'CHILD',
  babies: 'CHILD',
  close: 'CLOSE',
  near: 'CLOSE',
  shut: 'CLOSE',
  open: 'OPEN',
  opens: 'OPEN',
  opening: 'OPEN',
  big: 'BIG',
  large: 'BIG',
  huge: 'BIG',
  small: 'SMALL',
  little: 'SMALL',
  tiny: 'SMALL',
  hot: 'HOT',
  warm: 'HOT',
  cold: 'COLD',
  chilly: 'COLD',
  fever: 'COLD',
  sick: 'COLD',
  stand: 'STAND',
  standing: 'STAND',
  run: 'RUN',
  runs: 'RUN',
  running: 'RUN',
  jog: 'RUN',
  jogging: 'RUN',
  listen: 'LISTEN',
  listening: 'LISTEN',
  hear: 'LISTEN',
  hearing: 'LISTEN',
  see: 'SEE',
  sees: 'SEE',
  seeing: 'SEE',
  look: 'SEE',
  looking: 'SEE',
  speak: 'SPEAK',
  speaks: 'SPEAK',
  speaking: 'SPEAK',
  talk: 'SPEAK',
  talking: 'SPEAK',
  say: 'SPEAK',
  give: 'GIVE',
  gives: 'GIVE',
  giving: 'GIVE',
  offer: 'GIVE',
  take: 'TAKE',
  takes: 'TAKE',
  taking: 'TAKE',
  grab: 'TAKE',
  fruit: 'FRUIT',
  fruits: 'FRUIT',
  buy: 'BUY',
  buys: 'BUY',
  buying: 'BUY',
  purchase: 'BUY',
  clothes: 'CLOTHES',
  cloth: 'CLOTHES',
  shirt: 'CLOTHES',
  dress: 'CLOTHES',
  train: 'TRAIN',
  trains: 'TRAIN',
  metro: 'TRAIN',
  railway: 'TRAIN',
  airplane: 'AIRPLANE',
  aeroplane: 'AIRPLANE',
  plane: 'AIRPLANE',
  flight: 'AIRPLANE',
  road: 'ROAD',
  roads: 'ROAD',
  way: 'ROAD',
  street: 'ROAD',
  path: 'ROAD',
  left: 'LEFT',
  right: 'RIGHT',
  tired: 'TIRED',
  exhausted: 'TIRED',
  sleepyhead: 'TIRED',
  angry: 'ANGRY',
  mad: 'ANGRY',
  furious: 'ANGRY',
  india: 'INDIA',
  indian: 'INDIA',
  bathroom: 'BATHROOM',
  washroom: 'BATHROOM',
  restroom: 'BATHROOM',
  toilet: 'BATHROOM',
  school: 'SCHOOL',
  schools: 'SCHOOL',
  college: 'SCHOOL',
  class: 'SCHOOL',
  book: 'BOOK',
  books: 'BOOK',
  read: 'READ',
  reads: 'READ',
  reading: 'READ',
  learn: 'LEARN',
  learning: 'LEARN',
  study: 'LEARN',
  studying: 'LEARN',
  know: 'KNOW',
  knows: 'KNOW',
  knowing: 'KNOW',
  understand: 'KNOW',
  work: 'WORK',
  works: 'WORK',
  working: 'WORK',
  job: 'WORK',
  office: 'WORK',
  write: 'WRITE',
  writes: 'WRITE',
  writing: 'WRITE',
  notes: 'WRITE',
  sign: 'SIGN',
  signs: 'SIGN',
  signing: 'SIGN',
  isl: 'SIGN',
  question: 'QUESTION',
  questions: 'QUESTION',
  ask: 'QUESTION',
  asking: 'QUESTION',
  who: 'QUESTION',
  student: 'STUDENT',
  students: 'STUDENT',
  teacher: 'TEACHER',
  teachers: 'TEACHER',
  sir: 'TEACHER',
  madam: 'TEACHER',
  professor: 'TEACHER',
  bus: 'BUS',
  buses: 'BUS',
  car: 'CAR',
  cars: 'CAR',
  drive: 'CAR',
  driving: 'CAR',
  taxi: 'CAR',
  cab: 'CAR',
  walk: 'WALK',
  walks: 'WALK',
  walking: 'WALK',
  city: 'CITY',
  town: 'CITY',
  stop: 'STOP',
  stops: 'STOP',
  call: 'CALL',
  calling: 'CALL',
  phone: 'CALL',
  ring: 'CALL',
  love: 'LOVE',
  pen: 'PEN',
  pens: 'PEN',
  ballpen: 'PEN',
  pencil: 'PENCIL',
  pencils: 'PENCIL',
  paper: 'PAPER',
  papers: 'PAPER',
  page: 'PAPER',
  pages: 'PAPER',
  table: 'TABLE',
  tables: 'TABLE',
  desk: 'TABLE',
  desks: 'TABLE',
  chair: 'CHAIR',
  chairs: 'CHAIR',
  seat: 'CHAIR',
  bag: 'BAG',
  bags: 'BAG',
  backpack: 'BAG',
  briefcase: 'BAG',
  bottle: 'BOTTLE',
  bottles: 'BOTTLE',
  cup: 'CUP',
  cups: 'CUP',
  mug: 'CUP',
  mugs: 'CUP',
  plate: 'PLATE',
  plates: 'PLATE',
  dish: 'PLATE',
  dishes: 'PLATE',
  spoon: 'SPOON',
  spoons: 'SPOON',
  bowl: 'BOWL',
  bowls: 'BOWL',
  glass: 'GLASS',
  glasses: 'GLASSES',
  spectacles: 'GLASSES',
  specs: 'GLASSES',
  mobile: 'PHONE',
  cellphone: 'PHONE',
  smartphone: 'PHONE',
  phones: 'PHONE',
  key: 'KEY',
  keys: 'KEY',
  door: 'DOOR',
  doors: 'DOOR',
  window: 'WINDOW',
  windows: 'WINDOW',
  fan: 'FAN',
  fans: 'FAN',
  lamp: 'LAMP',
  lamps: 'LAMP',
  light: 'LAMP',
  lights: 'LAMP',
  bulb: 'LAMP',
  tv: 'TELEVISION',
  television: 'TELEVISION',
  laptop: 'LAPTOP',
  laptops: 'LAPTOP',
  computer: 'LAPTOP',
  computers: 'LAPTOP',
  pc: 'LAPTOP',
  clock: 'CLOCK',
  clocks: 'CLOCK',
  watch: 'CLOCK',
  money: 'MONEY',
  cash: 'MONEY',
  rupee: 'MONEY',
  rupees: 'MONEY',
  box: 'BOX',
  boxes: 'BOX',
  soap: 'SOAP',
  towel: 'TOWEL',
  towels: 'TOWEL',
  mirror: 'MIRROR',
  mirrors: 'MIRROR',
  scissors: 'SCISSORS',
  scissor: 'SCISSORS',
  umbrella: 'UMBRELLA',
  umbrellas: 'UMBRELLA',
  sofa: 'SOFA',
  couch: 'SOFA',
  zero: '0',
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
};

function normalizePhraseKey(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[?.!,।|]+$/g, '')
    .replace(/\s+/g, ' ');
}

const CONVERSATIONAL_PHRASES_TO_EN: Record<string, string> = {
  // Telugu common spoken phrases
  'మీరు ఎలా ఉన్నారు': 'How are you doing?',
  'మీరు ఎలా ఉన్నారు?': 'How are you doing?',
  'ఎలా ఉన్నారు': 'How are you?',
  'ఎలా ఉన్నావు': 'How are you?',
  'ఎలా ఉన్నావ్': 'How are you?',
  'నువ్వు ఎలా ఉన్నావు': 'How are you?',
  'నేను బాగున్నాను': 'I am fine.',
  'నేను బాగున్నాను ధన్యవాదాలు': 'I am fine, thank you',
  'మీరు బాగున్నారా': 'Are you fine?',
  'బాగున్నావా': 'Are you fine?',
  'ధన్యవాదాలు': 'Thank you.',
  'నమస్కారం': 'Hello',
  'శుభోదయం': 'Good morning',
  'శుభోదయం దయచేసి రండి': 'Good morning, please come',
  'శుభ రాత్రి': 'Good night',
  'దయచేసి రండి': 'Please come',
  'టీ లేదా నీళ్ళు ఇవ్వండి': 'Tea or water please',
  'దయచేసి నీళ్ళు ఇవ్వండి': 'Please give me water.',
  'నాకు నీళ్ళు కావాలి': 'I need water.',
  'నాకు మంచి నీళ్ళు కావాలి': 'I need water.',
  'నాకు భోజనం కావాలి': 'I want some food.',
  'నాకు ఆకలిగా ఉంది': 'I am hungry.',
  'నాకు సహాయం కావాలి': 'I need help.',
  'దయచేసి సహాయం చేయండి': 'Please help me.',
  'నాకు డాక్టర్ కావాలి': 'I need a doctor.',
  'మీ పేరు ఏమిటి': 'What is your name?',
  'మీరు ఏం చేస్తున్నారు': 'What are you doing?',
  'ఏం చేస్తున్నావు': 'What are you doing?',
  'నేను ఇంటికి వెళ్తున్నాను': 'I am going home.',
  'ఆసుపత్రి ఎక్కడ ఉంది': 'Where is the hospital?',
  'బాత్రూమ్ ఎక్కడ ఉంది': 'Where is the bathroom?',
  'క్షమించండి': 'Sorry',
  // Hindi common spoken phrases
  'आप कैसे हैं': 'How are you doing?',
  'आप कैसे हो': 'How are you?',
  'तुम कैसे हो': 'How are you?',
  'कैसे हैं': 'How are you?',
  'कैसे हो': 'How are you?',
  'मैं ठीक हूँ': 'I am fine.',
  'मैं ठीक हूँ धन्यवाद': 'I am fine, thank you',
  'मैं अच्छा हूँ': 'I am fine.',
  'धन्यवाद': 'Thank you.',
  'शुक्रिया': 'Thank you.',
  'नमस्ते': 'Hello',
  'सुप्रभात': 'Good morning',
  'शुभ प्रभात': 'Good morning',
  'सुप्रभात कृपया आइए': 'Good morning, please come',
  'शुभ रात्रि': 'Good night',
  'कृपया आइए': 'Please come',
  'चाय या पानी दीजिए': 'Tea or water please',
  'कृपया पानी दीजिए': 'Please give me water.',
  'मुझे पानी चाहिए': 'I need water.',
  'मुझे खाना चाहिए': 'I want some food.',
  'मुझे भूख लगी है': 'I am hungry.',
  'मुझे मदद चाहिए': 'I need help.',
  'मुझे डॉक्टर चाहिए': 'I need a doctor.',
  'कृपया मदद करें': 'Please help me.',
  'आपका नाम क्या है': 'What is your name?',
  'आप क्या कर रहे हैं': 'What are you doing?',
  'आप क्या कर रहे हो': 'What are you doing?',
  'मैं घर जा रहा हूँ': 'I am going home.',
  'मैं घर जा रही हूँ': 'I am going home.',
  'अस्पताल कहाँ है': 'Where is the hospital?',
  'शौचालय कहाँ है': 'Where is the bathroom?',
  'माफ़ कीजिए': 'Sorry',
  'क्षमा करें': 'Sorry',
  // Romanized Telugu spoken & Speech-to-Text phonetic variants
  'ela vunnavu': 'How are you?',
  'ela unnavu': 'How are you?',
  'ela vunnav': 'How are you?',
  'ela unnav': 'How are you?',
  'yela vunnavu': 'How are you?',
  'yela unnavu': 'How are you?',
  'yela vunnav': 'How are you?',
  'yela unnav': 'How are you?',
  'ala vunnavu': 'How are you?',
  'ala unnavu': 'How are you?',
  'ila unnavu': 'How are you?',
  'elavunnavu': 'How are you?',
  'elaunnaru': 'How are you?',
  'ela unnaru': 'How are you?',
  'ela vunnaru': 'How are you?',
  'nuvvu ela unnavu': 'How are you?',
  'nuvvu ela vunnavu': 'How are you?',
  'meeru ela unnaru': 'How are you doing?',
  'meeru ela vunnaru': 'How are you doing?',
  'bagunnava': 'Are you fine?',
  'baagunnava': 'Are you fine?',
  'bagunnara': 'Are you fine?',
  'baagunnara': 'Are you fine?',
  'bagunnanu': 'I am fine.',
  'nenu baagunnanu': 'I am fine.',
  'nenu bagunnanu': 'I am fine.',
  'mee peru emiti': 'What is your name?',
  'nee peru enti': 'What is your name?',
  'em chestunnavu': 'What are you doing?',
  'meeru em chestunnaru': 'What are you doing?',
  'naku neellu kavali': 'I need water.',
  'naku water kavali': 'I need water.',
  'manchi neellu ivvandi': 'Please give me water.',
  'dayachesi neellu ivvandi': 'Please give me water.',
  'naku sahayam kavali': 'I need help.',
  'dayachesi sahayam cheyandi': 'Please help me.',
  'naku doctor kavali': 'I need a doctor.',
  'naku pain ga undi': 'I am in pain.',
  'bathroom ekkada undi': 'Where is the bathroom?',
  'hospital ekkada undi': 'Where is the hospital?',
  'dhanyavadalu': 'Thank you.',
  'namaskaram': 'Hello',
  // Romanized Hindi spoken & Speech-to-Text phonetic variants
  'aap kaise hain': 'How are you doing?',
  'aap kaise ho': 'How are you?',
  'tum kaise ho': 'How are you?',
  'kaise ho': 'How are you?',
  'kaise hain': 'How are you?',
  'main theek hoon': 'I am fine.',
  'main theek hu': 'I am fine.',
  'main thik hoon': 'I am fine.',
  'main thik hu': 'I am fine.',
  'aap kya kar rahe ho': 'What are you doing?',
  'aap kya kar rahe hain': 'What are you doing?',
  'kya kar rahe ho': 'What are you doing?',
  'kya kar rahe hain': 'What are you doing?',
  'aapka naam kya hai': 'What is your name?',
  'mujhe paani chahiye': 'I need water.',
  'mujhe pani chahiye': 'I need water.',
  'mujhe madad chahiye': 'I need help.',
  'mujhe doctor chahiye': 'I need a doctor.',
  'kripya madad karein': 'Please help me.',
  'bathroom kahan hai': 'Where is the bathroom?',
  'hospital kahan hai': 'Where is the hospital?',
  'dhanyawad': 'Thank you.',
  'namaste': 'Hello',
};

const MULTI_WORD_TE_HI_TOKENS: Array<[string, string]> = [
  ['ఎలా ఉన్నారు', 'how are you'],
  ['ఏం చేస్తున్నారు', 'what are you doing'],
  ['బాగున్నాను', 'i am fine'],
  ['శుభ రాత్రి', 'good night'],
  ['దయచేసి రండి', 'please come'],
  ['ఎక్కడ ఉంది', 'where is'],
  ['మంచి నీళ్ళు', 'water'],
  ['కాల్ చేయండి', 'call'],
  ['కళ్ళద్దాలు', 'glasses'],
  ['కैसे हैं', 'how are you'],
  ['क्या कर रहे हैं', 'what are you doing'],
  ['ठीक हूँ', 'i am fine'],
  ['शुभ रात्रि', 'good night'],
  ['शुभ प्रभात', 'good morning'],
  ['माफ़ कीजिए', 'sorry'],
  ['कहाँ है', 'where is'],
  ['ज़रूरत है', 'need'],
  ['कॉल करें', 'call'],
];

const SINGLE_TE_HI_TOKENS: Record<string, string> = {
  // Telugu words & inflections
  'నమస్కారం': 'hello',
  'హలో': 'hello',
  'ధన్యవాదాలు': 'thank you',
  'దయచేసి': 'please',
  'క్షమించండి': 'sorry',
  'నేను': 'i',
  'నాకు': 'i',
  'నా': 'my',
  'మీరు': 'you',
  'మీ': 'your',
  'అవును': 'yes',
  'కాదు': 'no',
  'లేదు': 'no',
  'వద్దు': 'no',
  'కావాలి': 'want',
  'అవసరం': 'need',
  'నీళ్ళు': 'water',
  'నీరు': 'water',
  'మంచినీళ్ళు': 'water',
  'భోజనం': 'food',
  'ఆహారం': 'food',
  'అన్నం': 'food',
  'తిండి': 'food',
  'టీ': 'tea',
  'చాయ్': 'tea',
  'కాఫీ': 'coffee',
  'పాలు': 'milk',
  'సహాయం': 'help',
  'డాక్టర్': 'doctor',
  'వైద్యుడు': 'doctor',
  'ఆసుపత్రి': 'hospital',
  'నొప్పి': 'pain',
  'అత్యవసర': 'emergency',
  'అత్యవసరం': 'emergency',
  'మందులు': 'medicine',
  'మందు': 'medicine',
  'పేరు': 'name',
  'ఏమిటి': 'what',
  'ఏం': 'what',
  'ఎక్కడ': 'where',
  'ఎలా': 'how',
  'ఎప్పుడు': 'when',
  'బాత్రూమ్': 'bathroom',
  'పాఠశాల': 'school',
  'స్కూల్': 'school',
  'పుస్తకం': 'book',
  'నేర్చుకోండి': 'learn',
  'తెలుసు': 'know',
  'తెలియదు': 'not know',
  'బస్సు': 'bus',
  'కారు': 'car',
  'ఆగండి': 'stop',
  'మంచిది': 'good',
  'మంచి': 'good',
  'బాగుంది': 'good',
  'చెడు': 'bad',
  'శుభోదయం': 'good morning',
  'ఉదయం': 'morning',
  'సంతోషం': 'happy',
  'రండి': 'come',
  'వెళ్ళండి': 'go',
  'వెళ్తున్నాను': 'go',
  'వస్తున్నాను': 'come',
  'ఆలస్యం': 'wait',
  'వేచి': 'wait',
  'ఇక్కడ': 'here',
  'ఈరోజు': 'today',
  'ఇప్పుడు': 'now',
  'సమయం': 'time',
  'ఇల్లు': 'home',
  'ఇంటికి': 'home',
  'స్నేహితుడు': 'friend',
  'అమ్మ': 'mother',
  'కుటుంబం': 'family',
  'పిల్లలు': 'child',
  'దగ్గర': 'near',
  'చలి': 'cold',
  'జ్వరం': 'fever',
  'పని': 'work',
  'రాయండి': 'write',
  'ప్రశ్న': 'question',
  'విద్యార్థి': 'student',
  'ఉపాధ్యాయుడు': 'teacher',
  'నడవండి': 'walk',
  'నగరం': 'city',
  'పోలీసు': 'police',
  'పోలీసులు': 'police',
  'ప్రమాదం': 'accident',
  'మంట': 'fire',
  'అగ్ని': 'fire',
  'ఆకలి': 'hungry',
  'ఆకలిగా': 'hungry',
  'నిద్ర': 'sleep',
  'ప్రేమ': 'love',
  'పెన్ను': 'pen',
  'పెన్సిల్': 'pencil',
  'కాగితం': 'paper',
  'బల్ల': 'table',
  'టేబుల్': 'table',
  'కుర్చీ': 'chair',
  'బ్యాగ్': 'bag',
  'బాటిల్': 'bottle',
  'కప్పు': 'cup',
  'ఫోన్': 'phone',
  'గడియారం': 'clock',
  'డబ్బు': 'money',
  'లేదా': 'or',
  'మరియు': 'and',
  'ఇవ్వండి': 'please',
  'చేయండి': 'do',
  'చూపించండి': 'show',
  'తినాలి': 'food',
  'తాగాలి': 'water',
  'తలనొప్పి': 'pain',
  'తలనొప్పిగా': 'pain',
  'చెప్పండి': 'speak',
  'తీసుకోండి': 'take',
  'వస్తారా': 'come',
  'వస్తున్నావా': 'come',
  'పిలవండి': 'call',
  'చేశారా': 'do',
  'తిన్నారా': 'food',
  'ఉంది': '',
  'ఉన్నాయి': '',
  'ఉన్నారు': '',

  // Hindi words & inflections
  'नमस्ते': 'hello',
  'नमस्कार': 'hello',
  'हलो': 'hello',
  'धन्यवाद': 'thank you',
  'शुक्रिया': 'thank you',
  'कृपया': 'please',
  'माफ़': 'sorry',
  'क्षमा': 'sorry',
  'मैं': 'i',
  'मुझे': 'i',
  'मेरा': 'my',
  'मेरी': 'my',
  'हम': 'we',
  'आप': 'you',
  'तुम': 'you',
  'आपका': 'your',
  'आपकी': 'your',
  'हाँ': 'yes',
  'जी': 'yes',
  'नहीं': 'no',
  'मत': 'no',
  'चाहिए': 'want',
  'चाहता': 'want',
  'चाहती': 'want',
  'ज़रूरत': 'need',
  'आवश्यकता': 'need',
  'पानी': 'water',
  'जल': 'water',
  'खाना': 'food',
  'भोजन': 'food',
  'चाय': 'tea',
  'कॉफी': 'coffee',
  'दूध': 'milk',
  'मदद': 'help',
  'सहायता': 'help',
  'डॉक्टर': 'doctor',
  'अस्पताल': 'hospital',
  'दर्द': 'pain',
  'आपातकाल': 'emergency',
  'दवाई': 'medicine',
  'दवा': 'medicine',
  'गोली': 'tablet',
  'नाम': 'name',
  'क्या': 'what',
  'कहाँ': 'where',
  'कैसे': 'how',
  'कब': 'when',
  'शौचालय': 'bathroom',
  'बाथरूम': 'bathroom',
  'स्कूल': 'school',
  'किताब': 'book',
  'सीखना': 'learn',
  'पता': 'know',
  'जानना': 'know',
  'बस': 'bus',
  'कार': 'car',
  'गाड़ी': 'car',
  'रुको': 'stop',
  'रुकिए': 'stop',
  'अच्छा': 'good',
  'बढ़िया': 'good',
  'बुरा': 'bad',
  'सुप्रभात': 'good morning',
  'प्रभात': 'morning',
  'सुबह': 'morning',
  'खुश': 'happy',
  'आओ': 'come',
  'आइए': 'come',
  'जाओ': 'go',
  'जाइए': 'go',
  'जा': 'go',
  'इंतज़ार': 'wait',
  'यहाँ': 'here',
  'आज': 'today',
  'अभी': 'now',
  'समय': 'time',
  'घर': 'home',
  'दोस्त': 'friend',
  'मित्र': 'friend',
  'माँ': 'mother',
  'माता': 'mother',
  'परिवार': 'family',
  'बच्चा': 'child',
  'पास': 'near',
  'बंद': 'close',
  'ठंड': 'cold',
  'सर्दी': 'cold',
  'बुखार': 'fever',
  'काम': 'work',
  'लिखना': 'write',
  'लिखो': 'write',
  'सवाल': 'question',
  'छात्र': 'student',
  'शिक्षक': 'teacher',
  'चलना': 'walk',
  'शहर': 'city',
  'पुलिस': 'police',
  'दुर्घटना': 'accident',
  'हादसा': 'accident',
  'आग': 'fire',
  'भूख': 'hungry',
  'भूखा': 'hungry',
  'नींद': 'sleep',
  'सोना': 'sleep',
  'प्यार': 'love',
  'पेन': 'pen',
  'कलम': 'pen',
  'पेंसिल': 'pencil',
  'कागज़': 'paper',
  'मेज़': 'table',
  'कुर्सी': 'chair',
  'बैग': 'bag',
  'बोतल': 'bottle',
  'कप': 'cup',
  'फ़ोन': 'phone',
  'फोन': 'phone',
  'घड़ी': 'clock',
  'पैसा': 'money',
  'रुपये': 'money',
  'या': 'or',
  'और': 'and',
  'दीजिए': 'please',
  'दो': 'give',
  'करो': 'do',
  'करें': 'do',
  'पीना': 'water',
  'खाऊँगा': 'food',
  'जाना': 'go',
  'आना': 'come',
  'बुलाओ': 'call',
  'बुलाइए': 'call',
  'बताओ': 'speak',
  'बताइए': 'speak',
  'सिर': 'pain',
  'रहा': '',
  'रही': '',
  'रहे': '',
  'है': '',
  'हैं': '',
  'हूँ': '',
  'हो': '',
  'को': '',
  'का': '',
  'की': '',
  'के': '',
  'में': '',
  'से': '',
  'लिए': 'for',
};

const ROMANIZED_TE_HI_TO_EN: Record<string, string> = {
  namaskaram: 'hello',
  namaste: 'hello',
  dhanyavadalu: 'thank you',
  dhanyawad: 'thank you',
  shukriya: 'thank you',
  dayachesi: 'please',
  kripya: 'please',
  kshaminchandi: 'sorry',
  maaf: 'sorry',
  nenu: 'i',
  naku: 'i',
  meeru: 'you',
  nuvvu: 'you',
  meeku: 'you',
  neeku: 'you',
  vunnavu: 'you',
  unnavu: 'you',
  vunnav: 'you',
  unnav: 'you',
  unnaru: 'you',
  vunnaru: 'you',
  unnara: 'you',
  vunnara: 'you',
  avunu: 'yes',
  kadu: 'no',
  ledu: 'no',
  kavali: 'want',
  kavala: 'want',
  avasaram: 'need',
  neellu: 'water',
  neeru: 'water',
  manchi: 'good',
  bhojanam: 'food',
  sahayam: 'help',
  noppi: 'pain',
  mandu: 'medicine',
  mandulu: 'medicine',
  peru: 'name',
  emiti: 'what',
  enti: 'what',
  emi: 'what',
  ekkada: 'where',
  ela: 'how',
  yela: 'how',
  eppudu: 'when',
  enduku: 'why',
  shubhodayam: 'good morning',
  bagunnava: 'fine',
  baagunnava: 'fine',
  bagunnara: 'fine',
  baagunnara: 'fine',
  bagunnanu: 'fine',
  baagunnanu: 'fine',
  chestunnavu: 'doing',
  chestunnaru: 'doing',
  velthunnanu: 'go',
  vasthunnanu: 'come',
  vasthava: 'come',
  vastava: 'come',
  randi: 'come',
  vellandi: 'go',
  agandi: 'stop',
  ivvandi: 'please',
  cheyandi: 'do',
  illu: 'home',
  aakali: 'hungry',
  nidra: 'sleep',
  main: 'i',
  mujhe: 'i',
  mera: 'my',
  meri: 'my',
  mere: 'my',
  aap: 'you',
  aapka: 'your',
  aapki: 'your',
  tum: 'you',
  tumhara: 'your',
  haan: 'yes',
  nahi: 'no',
  chahiye: 'want',
  paani: 'water',
  pani: 'water',
  khana: 'food',
  chai: 'tea',
  doodh: 'milk',
  madad: 'help',
  dard: 'pain',
  dawai: 'medicine',
  aspatal: 'hospital',
  naam: 'name',
  kya: 'what',
  kahan: 'where',
  kaise: 'how',
  kaun: 'who',
  kyon: 'why',
  kyun: 'why',
  kab: 'when',
  kar: 'do',
  theek: 'fine',
  thik: 'fine',
  ghar: 'home',
  suprabhat: 'good morning',
  aaiye: 'come',
  jaaiye: 'go',
  rukiye: 'stop',
  aao: 'come',
  jao: 'go',
  batao: 'speak',
  bulao: 'call',
  bhookh: 'hungry',
  bhukh: 'hungry',
  neend: 'sleep',
  aag: 'fire',
  durghatna: 'accident',
  rahe: '',
  raha: '',
  rahi: '',
  hain: '',
  hoon: '',
  hu: '',
  hai: '',
  ho: '',
  undi: '',
};

const DICT_TOKEN_TO_EN: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const entry of ISL_DICTIONARY) {
    const enPrimary = entry.meanings.en
      .split('/')[0]
      .replace(/^(Number|Letter)\s+/i, '')
      .trim()
      .toLowerCase();
    for (const lang of ['te', 'hi'] as const) {
      const raw = entry.meanings[lang];
      for (const variant of raw.split('/')) {
        const clean = variant.replace(/\(.*?\)/g, '').trim().toLowerCase();
        if (clean && !map[clean]) {
          map[clean] = enPrimary;
        }
      }
    }
  }
  return map;
})();

export function findExactOfflineEnglishTranslation(
  text: string,
  sourceLanguage?: SupportedLanguage
): string | null {
  const ruleMatch = lookupRuleTranslationToEnglish(text, sourceLanguage);
  if (ruleMatch) return ruleMatch;

  const normalized = normalizePhraseKey(text);
  if (!normalized) return null;

  for (const phrase of DEFAULT_EMERGENCY_PHRASES) {
    const langs: Array<'te' | 'hi'> =
      sourceLanguage === 'te' ? ['te'] : sourceLanguage === 'hi' ? ['hi'] : ['te', 'hi'];
    for (const l of langs) {
      if (normalizePhraseKey(phrase.text[l]) === normalized) {
        return phrase.text.en;
      }
    }
  }

  if (CONVERSATIONAL_PHRASES_TO_EN[normalized]) {
    return CONVERSATIONAL_PHRASES_TO_EN[normalized];
  }

  return null;
}

export function translateToEnglishOffline(
  text: string,
  sourceLanguage?: SupportedLanguage
): { englishText: string; translated: boolean } {
  const trimmed = text.trim();
  if (!trimmed) return { englishText: '', translated: false };

  const detected = detectScriptLanguage(trimmed) ?? inferRomanizedLanguage(trimmed);
  const effectiveLang =
    sourceLanguage && sourceLanguage !== 'en'
      ? sourceLanguage
      : detected ?? sourceLanguage ?? 'en';

  if (effectiveLang === 'en' && !detected) {
    return { englishText: trimmed, translated: false };
  }

  const exact = findExactOfflineEnglishTranslation(trimmed, effectiveLang);
  if (exact) {
    return { englishText: exact, translated: true };
  }

  let working = trimmed.toLowerCase().replace(/[?.!,।|]+/g, ' ').replace(/\s+/g, ' ').trim();
  let translatedAny = false;

  for (const [phrase, enPhrase] of MULTI_WORD_TE_HI_TOKENS) {
    if (working.includes(phrase)) {
      working = working.split(phrase).join(` ${enPhrase} `);
      translatedAny = true;
    }
  }

  const rawTokens = working.split(/\s+/).filter(Boolean);
  const outTokens: string[] = [];

  for (const tok of rawTokens) {
    if (tok in SINGLE_TE_HI_TOKENS) {
      const mapped = SINGLE_TE_HI_TOKENS[tok];
      translatedAny = true;
      if (mapped) outTokens.push(mapped);
      continue;
    }
    if (tok in DICT_TOKEN_TO_EN) {
      outTokens.push(DICT_TOKEN_TO_EN[tok]);
      translatedAny = true;
      continue;
    }
    if (effectiveLang !== 'en' && tok in ROMANIZED_TE_HI_TO_EN) {
      const mapped = ROMANIZED_TE_HI_TO_EN[tok];
      translatedAny = true;
      if (mapped) outTokens.push(mapped);
      continue;
    }
    outTokens.push(tok);
  }

  if (outTokens.length === 0) {
    return { englishText: trimmed, translated: false };
  }

  const joined = outTokens.join(' ').replace(/\s+/g, ' ').trim();
  const formatted =
    joined.charAt(0).toUpperCase() + joined.slice(1).replace(/\bi\b/g, 'I');
  const isQuestion =
    trimmed.endsWith('?') || /\b(what|where|how|who|why|when)\b/i.test(formatted);
  const finalEnglish = isQuestion && !formatted.endsWith('?') ? `${formatted}?` : formatted;

  return { englishText: finalEnglish, translated: translatedAny };
}

const ROMANIZED_TE_DETECT_SET = new Set([
  'namaskaram', 'dhanyavadalu', 'dayachesi', 'kshaminchandi', 'nenu', 'naku',
  'meeru', 'nuvvu', 'meeku', 'neeku', 'vunnavu', 'unnavu', 'vunnav', 'unnav',
  'unnaru', 'vunnaru', 'unnara', 'vunnara', 'kavali', 'kavala', 'avasaram',
  'neellu', 'neeru', 'bhojanam', 'sahayam', 'noppi', 'mandulu', 'emiti', 'enti',
  'ekkada', 'ela', 'yela', 'eppudu', 'enduku', 'shubhodayam', 'bagunnava',
  'baagunnava', 'bagunnara', 'baagunnara', 'bagunnanu', 'baagunnanu',
  'chestunnavu', 'chestunnaru', 'velthunnanu', 'vasthunnanu', 'vasthava',
  'vastava', 'randi', 'vellandi', 'agandi', 'ivvandi', 'cheyandi', 'illu',
  'aakali', 'nidra', 'avunu', 'kadu', 'ledu', 'elavunnavu', 'elaunnaru',
]);

const ROMANIZED_HI_DETECT_SET = new Set([
  'dhanyawad', 'shukriya', 'kripya', 'mujhe', 'mera', 'meri', 'mere',
  'aapka', 'aapki', 'tumhara', 'haan', 'nahi', 'chahiye', 'paani', 'pani',
  'khana', 'doodh', 'madad', 'dard', 'dawai', 'aspatal', 'naam', 'kya',
  'kahan', 'kaise', 'kaun', 'kyon', 'kyun', 'kab', 'theek', 'thik', 'ghar',
  'suprabhat', 'aaiye', 'jaaiye', 'rukiye', 'bhookh', 'bhukh', 'neend',
  'durghatna', 'hoon', 'hain', 'rahe', 'raha', 'rahi', 'batao', 'bulao',
]);

const ROMANIZED_MARKER_SET = new Set(
  Object.keys(ROMANIZED_TE_HI_TO_EN).filter(
    (k) => k !== 'tea' && k !== 'chai' && k !== 'main' && k !== 'ho'
  )
);

function looksLikeRomanizedTeHi(text: string): boolean {
  const words = text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  return words.some((w) => ROMANIZED_MARKER_SET.has(w));
}

export function inferRomanizedLanguage(text: string): 'te' | 'hi' | null {
  const normalized = normalizePhraseKey(text);
  if (!normalized) return null;

  const words = normalized
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (words.some((w) => ROMANIZED_TE_DETECT_SET.has(w))) {
    return 'te';
  }
  if (words.some((w) => ROMANIZED_HI_DETECT_SET.has(w))) {
    return 'hi';
  }
  if (CONVERSATIONAL_PHRASES_TO_EN[normalized]) {
    if (words.includes('namaste')) return null; // Mapped directly to NAMASTE sign in English mode
    return words.some((w) => w === 'aap' || w === 'tum' || w === 'kar' || w === 'hai' || w === 'ho')
      ? 'hi'
      : 'te';
  }
  return null;
}

async function translateWithPublicApi(
  text: string,
  sourceLanguage: 'te' | 'hi'
): Promise<string | null> {
  if (typeof fetch !== 'function') return null;

  const isAcceptableEnglish = (candidate: string): boolean => {
    const cleaned = candidate.replace(/^["'\u201c\u201d]+|["'\u201c\u201d]+$/g, '').trim();
    if (!cleaned) return false;
    if (/^MYMEMORY WARNING/i.test(cleaned) || /^PLEASE SELECT/i.test(cleaned)) return false;
    if (detectScriptLanguage(cleaned)) return false;
    if (cleaned.toLowerCase() === text.toLowerCase()) return false;
    if (looksLikeRomanizedTeHi(cleaned)) return false;
    return true;
  };

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 5000) : null;

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sourceLanguage}|en`;
    const resp = await fetch(url, { signal: controller?.signal });
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      responseData?: { translatedText?: string };
      matches?: Array<{
        translation?: string;
        'created-by'?: string;
        model?: string;
      }>;
    };

    const matches = Array.isArray(data.matches) ? data.matches : [];
    for (const m of matches) {
      if (m['created-by'] === 'MT!' || m.model === 'neural') {
        const candidate = (m.translation || '').replace(/^["']|["']$/g, '').trim();
        if (isAcceptableEnglish(candidate)) {
          return candidate;
        }
      }
    }

    const primary = (data.responseData?.translatedText || '').replace(/^["']|["']$/g, '').trim();
    if (isAcceptableEnglish(primary)) {
      return primary;
    }

    for (const m of matches) {
      const candidate = (m.translation || '').replace(/^["']|["']$/g, '').trim();
      if (isAcceptableEnglish(candidate)) {
        return candidate;
      }
    }

    return null;
  } catch {
    return null;
  } finally {
    if (timeoutId !== null) clearTimeout(timeoutId);
  }
}

export async function translateSpeechOrTextToIsl(
  inputText: string,
  preferredSourceLang: SupportedLanguage,
  options?: { isOnline?: boolean; apiBaseUrl?: string }
): Promise<MultilingualIslTranslation> {
  const trimmed = inputText.trim();
  const detected = detectScriptLanguage(trimmed);
  const inferredRomanized = !detected ? inferRomanizedLanguage(trimmed) : null;
  const sourceLanguage: SupportedLanguage =
    detected ??
    inferredRomanized ??
    (preferredSourceLang !== 'en' && looksLikeRomanizedTeHi(trimmed)
      ? preferredSourceLang
      : 'en');

  if (!trimmed) {
    return {
      originalText: inputText,
      sourceLanguage: detected ?? inferredRomanized ?? preferredSourceLang,
      englishText: '',
      wasTranslatedToEnglish: false,
      usedBackend: false,
      reverse: translateTextToIsl(''),
    };
  }

  if (sourceLanguage === 'en') {
    return {
      originalText: trimmed,
      sourceLanguage: 'en',
      englishText: trimmed,
      wasTranslatedToEnglish: false,
      usedBackend: false,
      reverse: translateTextToIsl(trimmed),
    };
  }

  // 1. Fast exact offline phrase match
  const exactEnglish = findExactOfflineEnglishTranslation(trimmed, sourceLanguage);
  if (exactEnglish) {
    return {
      originalText: trimmed,
      sourceLanguage,
      englishText: exactEnglish,
      wasTranslatedToEnglish: true,
      usedBackend: false,
      reverse: translateTextToIsl(exactEnglish),
    };
  }

  // 2. Backend translation (Gemini + GTX + MyMemory) when online, then CORS-open MyMemory fallback
  let englishText = '';
  let usedBackend = false;
  const isOnline = options?.isOnline ?? true;

  if (isOnline) {
    const apiBase = options?.apiBaseUrl ?? getApiBaseUrl();
    const backendRes = await translateWithBackend(trimmed, 'en', apiBase, sourceLanguage);
    const candidate = backendRes.translatedText.trim();
    if (
      candidate &&
      !detectScriptLanguage(candidate) &&
      !inferRomanizedLanguage(candidate) &&
      candidate.toLowerCase() !== trimmed.toLowerCase()
    ) {
      englishText = candidate;
      usedBackend = true;
    }

    if (!englishText && (sourceLanguage === 'te' || sourceLanguage === 'hi')) {
      const publicCandidate = await translateWithPublicApi(trimmed, sourceLanguage);
      if (publicCandidate) {
        englishText = publicCandidate;
      }
    }
  }

  // 3. Offline dictionary/phrase fallback if backend & public MT are unreachable or returned untranslated text
  if (!englishText) {
    const offline = translateToEnglishOffline(trimmed, sourceLanguage);
    englishText = offline.englishText;
  }

  return {
    originalText: trimmed,
    sourceLanguage,
    englishText,
    wasTranslatedToEnglish: true,
    usedBackend,
    reverse: translateTextToIsl(englishText),
  };
}

function normalizeContractions(text: string): string {
  return text
    .toLowerCase()
    .replace(/\bi['’]m\b/g, 'i')
    .replace(/\byou['’]re\b/g, 'you')
    .replace(/\bwe['’]re\b/g, 'we')
    .replace(/\bthey['’]re\b/g, 'they')
    .replace(/\b(what|where|how|who|that|there|it)['’]s\b/g, '$1')
    .replace(/\b(don|doesn|didn|won|can|couldn|wouldn|shouldn|isn|aren|wasn|weren)['’]t\b/g, 'not')
    .replace(/['’](ll|ve|d|re)\b/g, '')
    .replace(/\blet['’]s\b/g, 'let')
    .replace(/[^\w\u0C00-\u0C7F\u0900-\u097F\s]/g, ' ')
    .trim();
}

export function translateTextToIsl(inputText: string): ReverseTranslationResult {
  const detected = detectScriptLanguage(inputText) ?? inferRomanizedLanguage(inputText);
  const textForIsl = detected
    ? translateToEnglishOffline(inputText, detected).englishText
    : inputText;
  const cleaned = normalizeContractions(textForIsl);

  if (!cleaned) {
    return {
      originalText: inputText,
      matchedSigns: [],
      unsupportedTokens: [],
      islGlossSequence: [],
    };
  }

  const words = cleaned.split(/\s+/);
  const matchedSigns: SignDictionaryEntry[] = [];
  const unsupportedTokens: string[] = [];
  const seenGlosses = new Set<string>();

  const pushGloss = (gloss: string) => {
    const entry = ISL_DICTIONARY.find((s) => s.gloss === gloss);
    if (entry && !seenGlosses.has(entry.gloss)) {
      matchedSigns.push(entry);
      seenGlosses.add(entry.gloss);
    }
    return Boolean(entry);
  };

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const next = words[i + 1];

    // Multi-word phrase checks
    if ((word === 'thank' && next === 'you') || (word === 'excuse' && next === 'me')) {
      pushGloss(word === 'thank' ? 'THANK_YOU' : 'EXCUSE_ME');
      i++;
      continue;
    }

    if (word === 'good' && next === 'night') {
      pushGloss('GOOD_NIGHT');
      i++;
      continue;
    }

    if (word === 'how' && next === 'many') {
      pushGloss('HOW_MANY');
      i++;
      continue;
    }

    if (word === 'no' && next === 'problem') {
      pushGloss('FINE');
      i++;
      continue;
    }

    if (word === 'sign' && next === 'language') {
      pushGloss('SIGN');
      i++;
      continue;
    }

    if (STOP_WORDS.has(word)) {
      continue;
    }

    const mappedGloss = SYNONYM_TO_GLOSS[word] ?? word.toUpperCase();
    const matched = pushGloss(mappedGloss);

    if (!matched) {
      unsupportedTokens.push(word);
    }
  }

  // Reorder WH-question words to the end for authentic ISL WH-final syntax
  const whGlosses = new Set(['WHAT', 'WHERE', 'HOW', 'WHY', 'WHEN', 'HOW_MANY']);
  const whSigns = matchedSigns.filter((s) => whGlosses.has(s.gloss));
  const nonWhSigns = matchedSigns.filter((s) => !whGlosses.has(s.gloss));
  const orderedSigns = [...nonWhSigns, ...whSigns];

  return {
    originalText: inputText,
    matchedSigns: orderedSigns,
    unsupportedTokens,
    islGlossSequence: orderedSigns.map((s) => s.gloss),
  };
}
