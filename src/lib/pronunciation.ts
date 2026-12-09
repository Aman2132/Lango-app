import type {
  GrammarTip,
  PronunciationReport,
  WordFeedback,
} from "../types/lango.ts";

export interface TrickyDictionaryEntry {
  ipa: string;
  syllables: string;
  tip: string;
}

/**
 * Curated high-frequency English words that commonly trip up learners due to
 * silent letters, reduced syllables, TH/V/R-L contrasts, or unexpected stress.
 */
export const TRICKY_WORD_DICTIONARY: Record<string, TrickyDictionaryEntry> = {
  comfortable: {
    ipa: "/ˈkʌmf.tə.bəl/",
    syllables: "KUMF-tuh-bul",
    tip: "Say 3 smooth beats ('KUMF-tuh-bul'), not 4. Drop the 'or' sound.",
  },
  vegetable: {
    ipa: "/ˈvedʒ.tə.bəl/",
    syllables: "VEJ-tuh-bul",
    tip: "3 syllables: 'VEJ-tuh-bul'. Keep the middle 'e' silent.",
  },
  wednesday: {
    ipa: "/ˈwenz.deɪ/",
    syllables: "WENZ-day",
    tip: "The first 'd' and middle 'e' are silent: say 'WENZ-day'.",
  },
  february: {
    ipa: "/ˈfeb.ru.er.i/",
    syllables: "FEB-roo-air-ee",
    tip: "Round your lips gently for the 'r' or use the common 'FEB-yoo-air-ee'.",
  },
  pronunciation: {
    ipa: "/prəˌnʌn.siˈeɪ.ʃən/",
    syllables: "pruh-nun-see-AY-shun",
    tip: "It is 'nun' (like 'none'), NOT 'noun'. Stress falls on 'AY'.",
  },
  clothes: {
    ipa: "/kloʊðz/",
    syllables: "klohz",
    tip: "In fast speech, 'clothes' often sounds like 'klohz' (close) with a soft /z/.",
  },
  receipt: {
    ipa: "/rɪˈsiːt/",
    syllables: "rih-SEET",
    tip: "The 'p' is completely silent! Stress the second syllable: 'rih-SEET'.",
  },
  debt: {
    ipa: "/det/",
    syllables: "det",
    tip: "Silent 'b' — pronounce it just like 'det'.",
  },
  subtle: {
    ipa: "/ˈsʌt.əl/",
    syllables: "SUT-ul",
    tip: "The 'b' is silent! Say 'SUT-ul', never 'sub-tul'.",
  },
  plumber: {
    ipa: "/ˈplʌm.ər/",
    syllables: "PLUM-er",
    tip: "The 'b' is silent — say 'PLUM-er'.",
  },
  knight: {
    ipa: "/naɪt/",
    syllables: "nyt",
    tip: "Silent 'k' and 'gh' — sounds identical to 'night'.",
  },
  island: {
    ipa: "/ˈaɪ.lənd/",
    syllables: "EYE-lund",
    tip: "The 's' is silent! Start with 'EYE' and glide into 'lund'.",
  },
  colonel: {
    ipa: "/ˈkɜːr.nəl/",
    syllables: "KUR-nul",
    tip: "Pronounced just like 'kernel' — ignore the first 'l' spelling.",
  },
  entrepreneur: {
    ipa: "/ˌɒn.trə.prəˈnɜːr/",
    syllables: "on-truh-pruh-NUR",
    tip: "Start with 'on' (not 'en'), and stress the final 'NUR'.",
  },
  schedule: {
    ipa: "/ˈskedʒ.uːl/",
    syllables: "SKEJ-ool",
    tip: "US uses 'SKEJ-ool'; UK often uses 'SHED-yool'. Pick one consistently!",
  },
  squirrel: {
    ipa: "/ˈskwɜːr.əl/",
    syllables: "SKWUR-ul",
    tip: "Round your lips for 'skw', then pull tongue back for 'ur-ul'.",
  },
  rural: {
    ipa: "/ˈrʊr.əl/",
    syllables: "ROOR-ul",
    tip: "Keep your tongue curled back for the first 'r', then tap lightly to 'l'.",
  },
  literally: {
    ipa: "/ˈlɪt.ər.əl.i/",
    syllables: "LIT-er-uh-lee",
    tip: "Tap the 't' softly in US English ('LID-er-uh-lee') or crisp /t/ in UK.",
  },
  specifically: {
    ipa: "/spəˈsɪf.ɪ.kəl.i/",
    syllables: "spuh-SIF-ik-lee",
    tip: "Start cleanly with 'sp-' (no 'uh' before s) and stress 'SIF'.",
  },
  probably: {
    ipa: "/ˈprɒb.ə.bli/",
    syllables: "PROB-uh-blee",
    tip: "Stress the first syllable 'PROB' and keep both 'b's crisp.",
  },
  library: {
    ipa: "/ˈlaɪ.brer.i/",
    syllables: "LY-brair-ee",
    tip: "Include both 'r' sounds: 'LY-brair-ee', not 'ly-bair-ee'.",
  },
  jewelry: {
    ipa: "/ˈdʒuː.əl.ri/",
    syllables: "JOO-ul-ree",
    tip: "Say 'JOO-ul-ree' smoothly in 3 light beats.",
  },
  chocolate: {
    ipa: "/ˈtʃɒk.lət/",
    syllables: "CHOK-lut",
    tip: "2 syllables in natural speech: 'CHOK-lut', not 'cho-co-late'.",
  },
  restaurant: {
    ipa: "/ˈres.tə.rɒnt/",
    syllables: "RES-tuh-ront",
    tip: "Reduce the middle 'au' to a soft 'uh': 'RES-tuh-ront'.",
  },
  actually: {
    ipa: "/ˈæk.tʃu.ə.li/",
    syllables: "AK-choo-uh-lee",
    tip: "Blend 't + u' into a soft 'ch' sound: 'AK-choo-uh-lee'.",
  },
  usually: {
    ipa: "/ˈjuː.ʒu.ə.li/",
    syllables: "YOO-zhuh-lee",
    tip: "Use the soft /ʒ/ sound (like 'measure') in the middle.",
  },
  thought: {
    ipa: "/θɔːt/",
    syllables: "thawt",
    tip: "Place tongue tip lightly between teeth and blow air for voiceless /θ/.",
  },
  through: {
    ipa: "/θruː/",
    syllables: "throo",
    tip: "Unvoiced 'th' between teeth, then glide quickly to rounded 'oo'.",
  },
  though: {
    ipa: "/ðoʊ/",
    syllables: "thoh",
    tip: "Vibrate your throat for voiced /ð/ ('th'), ending with a long 'oh'.",
  },
  thorough: {
    ipa: "/ˈθɜːr.oʊ/",
    syllables: "THUR-oh",
    tip: "Voiceless 'th' + 'ur' + 'oh'. Do not confuse with 'through' (/θruː/).",
  },
  throughout: {
    ipa: "/θruːˈaʊt/",
    syllables: "throo-OUT",
    tip: "Combine 'throo' + stressed 'OUT' without dropping the 'th'.",
  },
  world: {
    ipa: "/wɜːrld/",
    syllables: "wurld",
    tip: "Round lips for 'w', curl tongue for 'ur', then touch alveolar ridge for 'ld'.",
  },
  word: {
    ipa: "/wɜːrd/",
    syllables: "wurd",
    tip: "Round lips first for 'w' (never 'v'), then hold the 'ur' vowel.",
  },
  work: {
    ipa: "/wɜːrk/",
    syllables: "wurk",
    tip: "Say 'wurk' (rhymes with 'clerk'), not 'walk'.",
  },
  walk: {
    ipa: "/wɔːk/",
    syllables: "wawk",
    tip: "The 'l' is silent! Open your jaw for 'wawk'.",
  },
  three: {
    ipa: "/θriː/",
    syllables: "three",
    tip: "Tongue gently between teeth for 'th' — don't stop the air like 'tree'!",
  },
  tree: {
    ipa: "/triː/",
    syllables: "tree",
    tip: "Tongue taps behind upper teeth for /t/ before curling into /r/.",
  },
  think: {
    ipa: "/θɪŋk/",
    syllables: "thingk",
    tip: "Put tongue between teeth for 'th' so it doesn't sound like 'sink'.",
  },
  sink: {
    ipa: "/sɪŋk/",
    syllables: "singk",
    tip: "Keep tongue behind teeth for a crisp /s/ hiss.",
  },
  very: {
    ipa: "/ˈver.i/",
    syllables: "VEH-ree",
    tip: "Touch upper teeth gently to lower lip for /v/ — never round lips like /w/.",
  },
  wary: {
    ipa: "/ˈwer.i/",
    syllables: "WAIR-ee",
    tip: "Make a tight circle with your lips for /w/ before opening to 'air'.",
  },
  live: {
    ipa: "/lɪv/",
    syllables: "liv",
    tip: "Short relaxed /ɪ/ vowel (verb) — don't stretch it like 'leave'.",
  },
  leave: {
    ipa: "/liːv/",
    syllables: "leev",
    tip: "Stretch the smiling /iː/ vowel clearly so it stands apart from 'live'.",
  },
  sheep: {
    ipa: "/ʃiːp/",
    syllables: "sheep",
    tip: "Long smiling /iː/ vowel — hold it twice as long as 'ship'.",
  },
  ship: {
    ipa: "/ʃɪp/",
    syllables: "ship",
    tip: "Short relaxed /ɪ/ vowel — keep lips neutral, not smiling.",
  },
  focus: {
    ipa: "/ˈfoʊ.kəs/",
    syllables: "FOH-kus",
    tip: "Start with a clear 'OH' glide ('FOH-kus'), stress on the first beat.",
  },
  dessert: {
    ipa: "/dɪˈzɜːrt/",
    syllables: "dih-ZURT",
    tip: "Double 's' = sweet treat! Stress the SECOND syllable: 'dih-ZURT'.",
  },
  desert: {
    ipa: "/ˈdez.ərt/",
    syllables: "DEZ-ert",
    tip: "Dry sand (noun): stress the FIRST syllable 'DEZ-ert'.",
  },
  determine: {
    ipa: "/dɪˈtɜːr.mɪn/",
    syllables: "dih-TUR-min",
    tip: "End with a short 'min', NOT 'mine'.",
  },
  archive: {
    ipa: "/ˈɑːr.kaɪv/",
    syllables: "AR-kyv",
    tip: "Pronounce 'ch' as hard /k/ ('AR-kyv'), not 'ch'.",
  },
  chaos: {
    ipa: "/ˈkeɪ.ɒs/",
    syllables: "KAY-os",
    tip: "'ch' sounds like /k/: 'KAY-os'.",
  },
  choir: {
    ipa: "/ˈkwaɪ.ər/",
    syllables: "KWY-er",
    tip: "Sounds like 'KWY-er' — 'ch' becomes /kw/.",
  },
  genre: {
    ipa: "/ˈʒɒn.rə/",
    syllables: "ZHON-ruh",
    tip: "Begin with the soft /ʒ/ sound (like 'vision'), then 'on-ruh'.",
  },
  niche: {
    ipa: "/niːʃ/",
    syllables: "neesh",
    tip: "Say 'neesh' (or 'nitch' in US), with a soft 'sh' ending.",
  },
  queue: {
    ipa: "/kjuː/",
    syllables: "kyoo",
    tip: "Sounds identical to the letter 'Q' ('kyoo') — ignore the last 4 letters!",
  },
  salmon: {
    ipa: "/ˈsæm.ən/",
    syllables: "SAM-un",
    tip: "The 'l' is silent! Say 'SAM-un'.",
  },
  almond: {
    ipa: "/ˈɑː.mənd/",
    syllables: "AH-mund",
    tip: "Keep the 'l' silent or very light: 'AH-mund'.",
  },
  often: {
    ipa: "/ˈɒf.ən/",
    syllables: "AW-fun",
    tip: "Traditionally the 't' is silent ('AW-fun'), though light /t/ is heard too.",
  },
  asked: {
    ipa: "/æskt/",
    syllables: "askt",
    tip: "Keep the '-skt' cluster crisp without turning it into 'aksed'.",
  },
  months: {
    ipa: "/mʌnθs/",
    syllables: "munths",
    tip: "Lightly touch tongue for 'th' before sliding into /s/.",
  },
  career: {
    ipa: "/kəˈrɪr/",
    syllables: "kuh-REER",
    tip: "Stress the second syllable 'REER', not the first.",
  },
  interesting: {
    ipa: "/ˈɪn.trəs.tɪŋ/",
    syllables: "IN-truh-sting",
    tip: "Often 3 beats in natural conversation: 'IN-truh-sting'.",
  },
  develop: {
    ipa: "/dɪˈvel.əp/",
    syllables: "dih-VEL-up",
    tip: "Stress the middle syllable 'VEL', not 'de-' or '-lop'.",
  },
};

export const STARTER_TRICKY_WORDS = [
  "comfortable",
  "wednesday",
  "pronunciation",
  "receipt",
  "thought",
  "squirrel",
];

interface GrammarRule {
  pattern: RegExp;
  corrected: string | ((match: string, ...groups: string[]) => string);
  explanation: string;
}

const GRAMMAR_RULES: GrammarRule[] = [
  {
    pattern: /\bi am agree\b/i,
    corrected: "I agree",
    explanation: "'Agree' is already a verb, so omit 'am' and say 'I agree'.",
  },
  {
    pattern: /\bi didn'?t (went|ate|saw|came|did|bought|took|made|had)\b/i,
    corrected: (_m, verb) => {
      const baseMap: Record<string, string> = {
        went: "go",
        ate: "eat",
        saw: "see",
        came: "come",
        did: "do",
        bought: "buy",
        took: "take",
        made: "make",
        had: "have",
      };
      return `I didn't ${baseMap[verb.toLowerCase()] ?? verb}`;
    },
    explanation: "After 'didn't', always use the base form of the verb.",
  },
  {
    pattern: /\bdiscuss about\b/i,
    corrected: "discuss",
    explanation: "'Discuss' doesn't need 'about' — say 'discuss the topic'.",
  },
  {
    pattern: /\bexplain me\b/i,
    corrected: "explain to me",
    explanation: "Use 'to' before the person: 'explain it to me'.",
  },
  {
    pattern: /\bmarried with\b/i,
    corrected: "married to",
    explanation: "In English, we say 'married to' someone, not 'married with'.",
  },
  {
    pattern: /\breturn back\b/i,
    corrected: "return",
    explanation: "'Return' already means 'go/come back', so drop 'back'.",
  },
  {
    pattern: /\bmore better\b/i,
    corrected: "much better",
    explanation: "'Better' is already comparative — say 'much better'.",
  },
  {
    pattern: /\bmore easier\b/i,
    corrected: "much easier",
    explanation: "'Easier' is already comparative — say 'much easier'.",
  },
  {
    pattern: /(?<!\b(?:does|did|will|can|would|should|could|let|help)\s)\b(he|she|it) (go|have|do|like|want|need|work|live)\b/i,
    corrected: (_m, subj, verb) => {
      const forms: Record<string, string> = {
        go: "goes",
        have: "has",
        do: "does",
        like: "likes",
        want: "wants",
        need: "needs",
        work: "works",
        live: "lives",
      };
      return `${subj} ${forms[verb.toLowerCase()] ?? `${verb}s`}`;
    },
    explanation: "With he/she/it in present simple, add '-s' or '-es' to the verb.",
  },
  {
    pattern: /\bi have (\d+) years\b/i,
    corrected: (_m, age) => `I am ${age} years old`,
    explanation: "In English, use 'be' for age: 'I am ... years old'.",
  },
  {
    pattern: /\blook forward to (see|meet|hear|work|talk)\b/i,
    corrected: (_m, verb) => `look forward to ${verb.toLowerCase()}ing`,
    explanation: "After 'look forward to', use the '-ing' verb form.",
  },
  {
    pattern: /\b(informations|advices|equipments|furnitures)\b/i,
    corrected: (_m, word) => word.slice(0, -1),
    explanation: "Words like information, advice, and equipment are uncountable (no '-s').",
  },
  {
    pattern: /\bone of my (friend|colleague|brother|sister|teacher|student)\b/i,
    corrected: (_m, noun) => `one of my ${noun.toLowerCase()}s`,
    explanation: "Use a plural noun after 'one of my': 'one of my friends'.",
  },
  {
    pattern: /\bpeoples\b/i,
    corrected: "people",
    explanation: "'People' is already plural — no extra '-s' needed unless referring to nations.",
  },
  {
    pattern: /\bdepend of\b/i,
    corrected: "depend on",
    explanation: "The natural preposition with 'depend' is 'on': 'It depends on...'.",
  },
  {
    pattern: /\bgood in (english|math|sports|cooking|speaking)\b/i,
    corrected: (_m, topic) => `good at ${topic}`,
    explanation: "Use 'good at' for skills and subjects: 'good at English'.",
  },
  {
    pattern: /\bi am boring\b/i,
    corrected: "I am bored",
    explanation: "'I am bored' describes your feeling; 'boring' means you make others bored!",
  },
  {
    pattern: /\bi very like\b/i,
    corrected: "I really like",
    explanation: "Use 'really' or 'very much' with verbs: 'I really like it'.",
  },
  {
    pattern: /\bthanks god\b/i,
    corrected: "thank God",
    explanation: "The fixed English idiom is 'thank God' (without '-s').",
  },
  {
    pattern: /\btoday morning\b/i,
    corrected: "this morning",
    explanation: "Say 'this morning' or 'this afternoon', not 'today morning'.",
  },
  {
    pattern: /\byesterday night\b/i,
    corrected: "last night",
    explanation: "Say 'last night' instead of 'yesterday night'.",
  },
  {
    pattern: /\blisten music\b/i,
    corrected: "listen to music",
    explanation: "Always pair 'listen' with 'to': 'listen to music'.",
  },
  {
    pattern: /\bi am working here since\b/i,
    corrected: "I have been working here since",
    explanation: "For an action continuing from the past until now, use 'have been + -ing'.",
  },
];

/** Normalize text to lowercase alphanumeric words without punctuation. */
export function tokenizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9'\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^'+|'+$/g, ""))
    .filter(Boolean);
}

/**
 * Lightweight phonetic key collapsing common ESL sound confusions
 * (th -> t/s, v/w, r/l, silent e/gh, doubled letters) so near-misses can be matched.
 */
export function phoneticKey(word: string): string {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) return "";
  return clean
    .replace(/^kn/, "n")
    .replace(/^wr/, "r")
    .replace(/ph/g, "f")
    .replace(/gh/g, "")
    .replace(/th/g, "t")
    .replace(/sh/g, "s")
    .replace(/ch/g, "c")
    .replace(/[vw]/g, "w")
    .replace(/[rl]/g, "l")
    .replace(/qu/g, "kw")
    .replace(/([a-z])\1+/g, "$1")
    .replace(/[aeiouy]+/g, "a");
}

function levenshtein(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const dp: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let i = 0; i < rows; i++) dp[i][0] = i;
  for (let j = 0; j < cols; j++) dp[0][j] = j;
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
    }
  }
  return dp[a.length][b.length];
}

/** Returns similarity in [0, 1] combining exact spelling and phonetic likeness. */
export function wordSimilarity(a: string, b: string): number {
  const wa = a.toLowerCase().replace(/[^a-z']/g, "");
  const wb = b.toLowerCase().replace(/[^a-z']/g, "");
  if (!wa || !wb) return 0;
  if (wa === wb) return 1;

  const maxLen = Math.max(wa.length, wb.length);
  const editSim = 1 - levenshtein(wa, wb) / maxLen;
  const pa = phoneticKey(wa);
  const pb = phoneticKey(wb);
  const phonSim =
    pa && pb ? 1 - levenshtein(pa, pb) / Math.max(pa.length, pb.length) : 0;

  return Math.max(editSim, phonSim * 0.92);
}

function scoreToLabel(score: number): PronunciationReport["clarityLabel"] {
  if (score >= 86) return "Crystal Clear";
  if (score >= 68) return "Good Flow";
  return "Keep Practicing";
}

function buildSpecificSoundTip(expected: string, spoken: string): string | undefined {
  const dict = TRICKY_WORD_DICTIONARY[expected];
  if (dict) return dict.tip;

  if (expected.includes("th") && !spoken.includes("th")) {
    return `Place your tongue tip gently between your teeth for the 'th' in "${expected}".`;
  }
  if (
    (expected.startsWith("v") && spoken.startsWith("w")) ||
    (expected.startsWith("w") && spoken.startsWith("v"))
  ) {
    return expected.startsWith("v")
      ? `Touch upper teeth to lower lip for /v/ in "${expected}" instead of /w/.`
      : `Round your lips cleanly for /w/ in "${expected}" without biting your lip.`;
  }
  if (
    (expected.includes("r") && spoken.includes("l")) ||
    (expected.includes("l") && spoken.includes("r"))
  ) {
    return `Separate R (tongue curled back) and L (tongue touching upper ridge) in "${expected}".`;
  }
  if (spoken && spoken !== expected) {
    return `Heard "${spoken}" instead of "${expected}". Slow down and stress the key vowel.`;
  }
  return undefined;
}

/**
 * Compares a user's spoken transcript against an expected drill/challenge phrase
 * and returns word-level feedback, score, and targeted articulation advice.
 */
export function analyzeShadowingAttempt(
  expectedPhrase: string,
  spokenTranscript: string,
  alternatives: string[] = [],
): PronunciationReport {
  const expectedWords = tokenizeWords(expectedPhrase);
  const candidatePool = [spokenTranscript, ...alternatives].filter(Boolean);

  let bestWords: WordFeedback[] = [];
  let bestScore = -1;

  for (const candidate of candidatePool.length ? candidatePool : [""]) {
    const spokenWords = tokenizeWords(candidate);
    const usedIndices = new Set<number>();
    const feedback: WordFeedback[] = [];
    let totalPoints = 0;

    for (let i = 0; i < expectedWords.length; i++) {
      const exp = expectedWords[i];
      const dict = TRICKY_WORD_DICTIONARY[exp];
      let matchedIndex = -1;
      let matchedSim = 0;

      // Search nearby window first to preserve word order alignment.
      const windowStart = Math.max(0, i - 2);
      const windowEnd = Math.min(spokenWords.length - 1, i + 3);
      for (let j = windowStart; j <= windowEnd; j++) {
        if (usedIndices.has(j)) continue;
        const sim = wordSimilarity(exp, spokenWords[j]);
        if (sim > matchedSim) {
          matchedSim = sim;
          matchedIndex = j;
        }
      }

      if (matchedIndex === -1 || matchedSim < 0.45) {
        for (let j = 0; j < spokenWords.length; j++) {
          if (usedIndices.has(j)) continue;
          const sim = wordSimilarity(exp, spokenWords[j]);
          if (sim > matchedSim) {
            matchedSim = sim;
            matchedIndex = j;
          }
        }
      }

      const spoken = matchedIndex >= 0 ? spokenWords[matchedIndex] : "";
      if (spoken === exp) {
        usedIndices.add(matchedIndex);
        totalPoints += 1;
        feedback.push({
          spoken,
          expected: exp,
          status: "correct",
          ipa: dict?.ipa,
          syllables: dict?.syllables,
          tip: dict?.tip,
        });
      } else if (matchedSim >= 0.62 && matchedIndex >= 0) {
        usedIndices.add(matchedIndex);
        totalPoints += 0.62;
        feedback.push({
          spoken,
          expected: exp,
          status: "close",
          ipa: dict?.ipa,
          syllables: dict?.syllables,
          tip: buildSpecificSoundTip(exp, spoken),
        });
      } else {
        feedback.push({
          spoken: spoken || "—",
          expected: exp,
          status: "missed",
          ipa: dict?.ipa,
          syllables: dict?.syllables,
          tip:
            dict?.tip ??
            `Articulate "${exp}" clearly — tap to hear it slowly at 0.7x.`,
        });
      }
    }

    const score = expectedWords.length
      ? Math.round((totalPoints / expectedWords.length) * 100)
      : 0;

    if (score > bestScore) {
      bestScore = score;
      bestWords = feedback;
    }
  }

  const finalScore = Math.max(0, Math.min(100, bestScore));
  const tips: string[] = [];
  const flaggedTrickyWords: string[] = [];

  for (const w of bestWords) {
    if (w.status !== "correct") {
      if (TRICKY_WORD_DICTIONARY[w.expected]) {
        flaggedTrickyWords.push(w.expected);
      }
      if (w.tip && tips.length < 3 && !tips.includes(w.tip)) {
        tips.push(w.tip);
      }
    }
  }

  if (tips.length === 0) {
    tips.push("Great rhythm and clear word endings! Try speaking at full natural speed.");
  }

  return {
    score: finalScore,
    clarityLabel: scoreToLabel(finalScore),
    words: bestWords,
    tips,
    grammarTips: [],
    flaggedTrickyWords: Array.from(new Set(flaggedTrickyWords)),
  };
}

/** Detects grammar and natural phrasing improvements in free-form English text. */
export function detectGrammarTips(text: string): {
  grammarTips: GrammarTip[];
  naturalRephrase?: string;
} {
  const grammarTips: GrammarTip[] = [];
  let rephrased = text.trim();

  for (const rule of GRAMMAR_RULES) {
    const match = rephrased.match(rule.pattern);
    if (!match) continue;
    const replacement =
      typeof rule.corrected === "function"
        ? rule.corrected(match[0], ...match.slice(1))
        : rule.corrected;

    grammarTips.push({
      original: match[0],
      corrected: replacement,
      explanation: rule.explanation,
    });
    rephrased = rephrased.replace(rule.pattern, replacement);
  }

  return {
    grammarTips,
    naturalRephrase:
      grammarTips.length > 0 && rephrased !== text.trim()
        ? rephrased
        : undefined,
  };
}

/**
 * Evaluates a free conversational utterance for pronunciation clarity,
 * tricky ESL trap words, ASR ambiguity across alternatives, and grammar slips.
 */
export function analyzeConversationSpeech(
  spokenTranscript: string,
  confidence?: number,
  alternatives: string[] = [],
): PronunciationReport {
  const tokens = tokenizeWords(spokenTranscript);
  const altTokens = alternatives.flatMap((alt) => tokenizeWords(alt));
  const { grammarTips, naturalRephrase } = detectGrammarTips(spokenTranscript);

  const words: WordFeedback[] = [];
  const tips: string[] = [];
  const flaggedTrickyWords: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];
    const dict = TRICKY_WORD_DICTIONARY[word];
    const altConflict = altTokens.find(
      (alt) => alt !== word && wordSimilarity(word, alt) >= 0.65,
    );

    if (dict) {
      flaggedTrickyWords.push(word);
      words.push({
        spoken: word,
        expected: word,
        status: "tip",
        ipa: dict.ipa,
        syllables: dict.syllables,
        tip: dict.tip,
      });
      if (tips.length < 3) {
        tips.push(`"${word}" (${dict.syllables}): ${dict.tip}`);
      }
    } else if (
      typeof confidence === "number" &&
      confidence > 0 &&
      confidence < 0.78 &&
      altConflict
    ) {
      words.push({
        spoken: word,
        expected: word,
        status: "close",
        tip: `Sounded close to "${altConflict}" — emphasize crisp consonant endings.`,
      });
      if (tips.length < 3) {
        tips.push(
          `"${word}" sounded close to "${altConflict}". Enunciate its ending slightly more.`,
        );
      }
    } else {
      words.push({
        spoken: word,
        expected: word,
        status: "correct",
      });
    }
  }

  let score = 92;
  if (typeof confidence === "number" && confidence > 0) {
    score = Math.round(60 + Math.min(1, confidence) * 38);
  }
  score -= grammarTips.length * 6;
  const closeCount = words.filter((w) => w.status === "close").length;
  score -= closeCount * 5;
  if (tokens.length <= 2) {
    score = Math.min(score, 85);
  }
  score = Math.max(48, Math.min(99, score));

  if (tips.length === 0 && grammarTips.length === 0) {
    tips.push(
      tokens.length >= 6
        ? "Clear flow and steady pacing! Keep speaking in full thoughts."
        : "Clear pronunciation! Try expanding with an extra detail next turn.",
    );
  }

  return {
    score,
    clarityLabel: scoreToLabel(score),
    words,
    tips,
    grammarTips,
    naturalRephrase,
    flaggedTrickyWords: Array.from(new Set(flaggedTrickyWords)),
  };
}
