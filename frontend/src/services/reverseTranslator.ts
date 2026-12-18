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
  we: 'I',
  us: 'I',
  our: 'I',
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
  time: 'TIME',
  when: 'TIME',
  soon: 'TIME',
  later: 'TIME',
  hour: 'TIME',
  home: 'HOME',
  house: 'HOME',
  room: 'HOME',
  friend: 'FRIEND',
  friends: 'FRIEND',
  buddy: 'FRIEND',
  mother: 'MOTHER',
  mom: 'MOTHER',
  mama: 'MOTHER',
  amma: 'MOTHER',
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
  school: 'SCHOOL',
  schools: 'SCHOOL',
  college: 'SCHOOL',
  class: 'SCHOOL',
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
