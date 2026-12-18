import { ISL_DICTIONARY } from '../data/islDictionary';
import type { SignDictionaryEntry } from '../types/sign';

export interface ReverseTranslationResult {
  originalText: string;
  matchedSigns: SignDictionaryEntry[];
  unsupportedTokens: string[];
  islGlossSequence: string[];
}

const STOP_WORDS = new Set([
  'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'the', 'a', 'an', 'some', 'any', 'this', 'that', 'these', 'those',
  'to', 'of', 'for', 'in', 'on', 'at', 'by', 'with', 'from', 'into', 'about',
  'do', 'does', 'did', 'can', 'could', 'would', 'will', 'shall', 'should', 'may', 'might', 'must',
  'have', 'has', 'had', 'having',
  'and', 'or', 'but', 'so', 'then', 'than', 'really', 'just', 'too',
  'it', 'its', 'there', 'lets', 'let', 'down', 'up', 'getting',
]);

const SYNONYM_TO_GLOSS: Record<string, string> = {
  hi: 'HELLO',
  hey: 'HELLO',
  hello: 'HELLO',
  namaste: 'HELLO',
  greetings: 'HELLO',
  welcome: 'WELCOME',
  thanks: 'THANK_YOU',
  thank: 'THANK_YOU',
  very: 'VERY',
  much: 'VERY',
  please: 'PLEASE',
  kindly: 'PLEASE',
  sorry: 'SORRY',
  apologize: 'SORRY',
  excuse: 'EXCUSE',
  pardon: 'SORRY',
  i: 'I',
  me: 'ME',
  my: 'I',
  mine: 'I',
  myself: 'I',
  we: 'WE',
  us: 'WE',
  our: 'WE',
  they: 'THEY',
  them: 'THEY',
  their: 'THEY',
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
  drink: 'DRINK',
  drinking: 'DRINK',
  thirsty: 'THIRSTY',
  food: 'FOOD',
  eat: 'EAT',
  eaten: 'EAT',
  eating: 'EAT',
  hungry: 'HUNGRY',
  rice: 'RICE',
  meal: 'FOOD',
  lunch: 'FOOD',
  dinner: 'FOOD',
  breakfast: 'FOOD',
  tea: 'TEA',
  chai: 'TEA',
  coffee: 'COFFEE',
  milk: 'MILK',
  help: 'HELP',
  helps: 'HELP',
  helping: 'HELP',
  helped: 'HELP',
  assist: 'HELP',
  assistance: 'HELP',
  doctor: 'DOCTOR',
  doctors: 'DOCTOR',
  hospital: 'DOCTOR',
  clinic: 'DOCTOR',
  medicine: 'MEDICINE',
  medicines: 'MEDICINE',
  tablet: 'MEDICINE',
  tablets: 'MEDICINE',
  pill: 'MEDICINE',
  pills: 'MEDICINE',
  deaf: 'DEAF',
  lost: 'LOST',
  missing: 'LOST',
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
  nice: 'NICE',
  meet: 'MEET',
  meeting: 'MEET',
  awesome: 'GOOD',
  better: 'GOOD',
  best: 'GOOD',
  bad: 'BAD',
  terrible: 'BAD',
  wrong: 'BAD',
  morning: 'MORNING',
  afternoon: 'AFTERNOON',
  evening: 'EVENING',
  night: 'NIGHT',
  happy: 'HAPPY',
  glad: 'HAPPY',
  joy: 'HAPPY',
  sad: 'SAD',
  unhappy: 'SAD',
  angry: 'ANGRY',
  mad: 'ANGRY',
  tired: 'TIRED',
  exhausted: 'TIRED',
  sleep: 'SLEEP',
  sleeping: 'SLEEP',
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
  time: 'TIME',
  when: 'TIME',
  soon: 'LATER',
  later: 'LATER',
  tomorrow: 'TOMORROW',
  day: 'DAY',
  late: 'LATE',
  hour: 'TIME',
  home: 'HOME',
  house: 'HOME',
  room: 'HOME',
  live: 'LIVE',
  living: 'LIVE',
  stay: 'LIVE',
  busy: 'BUSY',
  free: 'FREE',
  available: 'FREE',
  sit: 'SIT',
  sitting: 'SIT',
  stand: 'STAND',
  standing: 'STAND',
  see: 'SEE',
  repeat: 'REPEAT',
  again: 'REPEAT',
  speak: 'SPEAK',
  say: 'SPEAK',
  talk: 'SPEAK',
  slowly: 'SLOWLY',
  slow: 'SLOWLY',
  feel: 'FEEL',
  feeling: 'FEEL',
  worry: 'WORRY',
  worrying: 'WORRY',
  friend: 'FRIEND',
  friends: 'FRIEND',
  buddy: 'FRIEND',
  mother: 'MOTHER',
  mom: 'MOTHER',
  mama: 'MOTHER',
  amma: 'MOTHER',
  father: 'FATHER',
  dad: 'FATHER',
  papa: 'FATHER',
  brother: 'BROTHER',
  brothers: 'BROTHER',
  sister: 'SISTER',
  sisters: 'SISTER',
  family: 'FAMILY',
  college: 'COLLEGE',
  university: 'COLLEGE',
  school: 'SCHOOL',
  schools: 'SCHOOL',
  class: 'SCHOOL',
  office: 'OFFICE',
  workplace: 'OFFICE',
  understand: 'UNDERSTAND',
  understood: 'UNDERSTAND',
  child: 'CHILD',
  children: 'CHILD',
  kid: 'CHILD',
  kids: 'CHILD',
  baby: 'CHILD',
  close: 'CLOSE',
  near: 'CLOSE',
  shut: 'CLOSE',
  cold: 'COLD',
  chilly: 'COLD',
  fever: 'COLD',
  sick: 'COLD',
  india: 'INDIA',
  indian: 'INDIA',
  bathroom: 'BATHROOM',
  washroom: 'BATHROOM',
  restroom: 'BATHROOM',
  toilet: 'BATHROOM',
  book: 'BOOK',
  books: 'BOOK',
  read: 'BOOK',
  reading: 'BOOK',
  learn: 'LEARN',
  learning: 'LEARN',
  study: 'LEARN',
  studying: 'LEARN',
  know: 'KNOW',
  knows: 'KNOW',
  knowing: 'KNOW',
  work: 'WORK',
  works: 'WORK',
  working: 'WORK',
  job: 'WORK',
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
  why: 'QUESTION',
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
    .replace(/[^\w\s]/g, ' ')
    .trim();
}

export function translateTextToIsl(inputText: string): ReverseTranslationResult {
  const cleaned = normalizeContractions(inputText);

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
    if (word === 'thank' && next === 'you') {
      pushGloss('THANK_YOU');
      i++;
      continue;
    }

    if (word === 'excuse' && next === 'me') {
      pushGloss('EXCUSE');
      pushGloss('ME');
      i++;
      continue;
    }

    if ((word === 'sit' && next === 'down') || (word === 'stand' && next === 'up')) {
      pushGloss(word === 'sit' ? 'SIT' : 'STAND');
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
  const whGlosses = new Set(['WHAT', 'WHERE', 'HOW']);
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
