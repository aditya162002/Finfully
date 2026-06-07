// default page size for all paginated responses
export const DEFAULT_PAGE_SIZE = 20;

// absolute maximum page size a caller can request
export const MAX_PAGE_SIZE = 100;

// minimum rating a "high rated" query maps to
export const HIGH_RATING_THRESHOLD = 4.5;

// minimum rating a "good rating" query maps to
export const GOOD_RATING_THRESHOLD = 4.0;

// products with fewer results than this trigger a wider search fallback
export const MIN_RESULTS_BEFORE_FALLBACK = 3;

// how many hours we keep a cached ai interpretation before considering it stale
// (queries are rarely time-sensitive so we keep them a long time)
export const AI_CACHE_TTL_HOURS = 72;

// openrouter model to use — cheap, fast, excellent at json extraction
export const AI_MODEL = "google/gemini-2.5-flash-lite";

// max tokens we expect the llm to output (the filter json is small)
export const AI_MAX_OUTPUT_TOKENS = 200;

// availability values exactly as they appear in the database
export const AVAILABILITY = {
  IN_STOCK:    "in_stock",
  LOW_STOCK:   "low_stock",
  OUT_OF_STOCK: "out_of_stock",
} as const;

// catalog status values exactly as they appear in the database
export const CATALOG_STATUS = {
  CURRENT:     "Current",
  NON_CURRENT: "Non Current",
} as const;

// search modes the api accepts
export const SEARCH_MODE = {
  KEYWORD: "keyword",
  NATURAL: "natural",
} as const;

// sort options the api accepts
export const SORT_BY = {
  RELEVANCE: "relevance",
  PRICE_ASC: "price_asc",
  PRICE_DESC: "price_desc",
  RATING:    "rating",
  NEWEST:    "newest",
} as const;
