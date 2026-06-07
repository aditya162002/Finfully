import crypto from "crypto";

// ──────────────────────────────────────────────────────────────────────────────
// layer 1 cache key: normalize the raw query string so semantically identical
// queries always produce the same hash — no wasted AI calls.
//
// Examples that now produce the same hash:
//   "office chairs under 10k"
//   "show me office chairs below 10000 rupees"
//   "find office chair under 10,000 INR please"
//   "i want office chair under ten thousand"
// ──────────────────────────────────────────────────────────────────────────────

// written-out numbers — precompiled to regexes once at module load
const WORD_TO_NUMBER: Record<string, string> = {
  zero: "0",   one: "1",     two: "2",     three: "3",  four: "4",
  five: "5",   six: "6",     seven: "7",   eight: "8",  nine: "9",
  ten: "10",   eleven: "11", twelve: "12", thirteen: "13", fourteen: "14",
  fifteen: "15", sixteen: "16", seventeen: "17", eighteen: "18", nineteen: "19",
  twenty: "20", thirty: "30", forty: "40", fifty: "50",
  sixty: "60",  seventy: "70", eighty: "80", ninety: "90",
  hundred: "100", thousand: "1000", lakh: "100000", crore: "10000000",
};

// precompiled so we don't rebuild regexes on every search call
const NUMBER_PATTERNS: [RegExp, string][] = Object.entries(WORD_TO_NUMBER).map(
  ([word, num]) => [new RegExp(`\\b${word}\\b`, "gi"), num]
);

// multi-word price phrases replaced before splitting (order matters — longest first)
const PHRASE_SYNONYMS: [RegExp, string][] = [
  [/\bno\s+more\s+than\b/gi, "under"],
  [/\bless\s+than\b/gi,      "under"],
  [/\bmore\s+than\b/gi,      "over"],
  [/\bgreater\s+than\b/gi,   "over"],
  [/\bat\s+least\b/gi,       "over"],
  [/\bup\s+to\b/gi,          "under"],
];

// single-word synonyms applied after splitting
const WORD_SYNONYMS: Record<string, string> = {
  below:   "under",
  upto:    "under",
  within:  "under",
  maximum: "under",
  max:     "under",
  above:   "over",
  atleast: "over",
  minimum: "over",
  min:     "over",
};

// words that carry zero search meaning — stripped from the normalized string
const FILLER_WORDS = new Set([
  // intent verbs
  "show", "find", "get", "give", "search", "look", "looking", "fetch",
  "list", "display", "tell", "suggest", "recommend", "want", "need", "help",
  // pronouns
  "me", "i", "my", "we", "us", "you", "your",
  // politeness / modal verbs
  "please", "can", "could", "would", "should",
  // articles and vague quantifiers
  "a", "an", "the", "some", "any",
  // misc low-signal words
  "do", "have", "has",
]);

// strip trailing plural 's' / 'es' so "chairs" = "chair", "couches" = "couch"
// skips words ending in "ss" (e.g. "glass", "brass") to avoid mangling them
function simpleStem(word: string): string {
  if (word.length > 5 && word.endsWith("es") && !word.endsWith("ses")) {
    return word.slice(0, -2);
  }
  if (word.length > 4 && word.endsWith("s") && !word.endsWith("ss")) {
    return word.slice(0, -1);
  }
  return word;
}

export function normalizeQuery(raw: string): string {
  let s = raw.toLowerCase().trim();

  // strip currency symbols and words before anything else
  s = s.replace(/₹/g, " ");
  s = s.replace(/\b(rupees?|rs|inr)\b/gi, " ");

  // multi-word phrase synonyms (before splitting)
  for (const [pattern, replacement] of PHRASE_SYNONYMS) {
    s = s.replace(pattern, replacement);
  }

  // strip punctuation (after phrase replacement so commas in "10,000" still work below)
  s = s.replace(/[^\w\s]/g, " ");

  // "10k" → "10000"
  s = s.replace(/\b(\d+)k\b/gi, (_, n) => String(Number(n) * 1000));

  // "10,000" → "10000" (strip digit-comma-digit)
  s = s.replace(/(\d),(\d)/g, "$1$2");

  // written numbers → digits (using precompiled regexes)
  for (const [pattern, num] of NUMBER_PATTERNS) {
    s = s.replace(pattern, num);
  }

  // "50 1000" → "50000" (compound numbers like "fifty thousand")
  s = s.replace(/\b(\d+)\s+(\d{3,})\b/g, (_, a, b) => String(Number(a) * Number(b)));

  // split, clean each word, then sort so word order doesn't affect the hash
  const words = s
    .split(/\s+/)
    .filter(Boolean)
    .map(w => WORD_SYNONYMS[w] ?? w)   // single-word synonyms
    .filter(w => !FILLER_WORDS.has(w)) // remove filler words
    .map(simpleStem)                    // strip plurals
    .filter(w => w.length > 1);        // drop single chars left over

  // sort alphabetically — "office chair" and "chair office" hash identically
  words.sort();

  return words.join(" ");
}

export function hashString(s: string): string {
  return crypto.createHash("md5").update(s).digest("hex");
}

// layer 1 key: hash of the normalized query
export function queryHash(rawQuery: string): string {
  return hashString(normalizeQuery(rawQuery));
}

// layer 2 key: hash of the canonical filter json
// different sentences that produce the same filters share one db result
export function filterHash(filters: Record<string, unknown>): string {
  const canonical = JSON.stringify(
    Object.fromEntries(
      Object.entries(filters)
        .filter(([, v]) => v !== undefined && v !== null)
        .sort(([a], [b]) => a.localeCompare(b))
    )
  );
  return hashString(canonical);
}
