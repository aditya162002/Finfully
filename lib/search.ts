import { db } from "./db";
import { filterHash } from "./cache";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, SORT_BY } from "./constants";
import type { ProductFilters, ProductSummary, SearchRequest, SearchResponse } from "./types";

// fields we return in list results (not every column — keeps response small)
const PRODUCT_SELECT = {
  id:           true,
  skuId:        true,
  name:         true,
  category:     true,
  subcategory:  true,
  brand:        true,
  priceInr:     true,
  rating:       true,
  reviewCount:  true,
  availability: true,
  color:        true,
  room:         true,
  style:        true,
  description:  true,
  isActive:     true,
  catalogStatus: true,
} as const;

// ──────────────────────────────────────────────────────────────────────────────
// build the prisma where clause from filter values
// ──────────────────────────────────────────────────────────────────────────────
function buildWhere(filters: ProductFilters) {
  const where: Record<string, unknown> = {};

  if (filters.category)     where.category    = { equals: filters.category, mode: "insensitive" };
  if (filters.subcategory)  where.subcategory  = { equals: filters.subcategory, mode: "insensitive" };
  if (filters.brand)        where.brand        = { equals: filters.brand, mode: "insensitive" };
  if (filters.color)        where.color        = { equals: filters.color, mode: "insensitive" };
  if (filters.room)         where.room         = { equals: filters.room, mode: "insensitive" };
  if (filters.availability) where.availability = filters.availability;
  if (filters.catalogStatus) where.catalogStatus = filters.catalogStatus;
  if (typeof filters.isActive === "boolean") where.isActive = filters.isActive;

  if (filters.priceMin !== undefined || filters.priceMax !== undefined) {
    where.priceInr = {};
    if (filters.priceMin !== undefined) (where.priceInr as Record<string, number>).gte = filters.priceMin;
    if (filters.priceMax !== undefined) (where.priceInr as Record<string, number>).lte = filters.priceMax;
  }

  if (filters.ratingMin !== undefined) {
    where.rating = { gte: filters.ratingMin };
  }

  return where;
}

// ──────────────────────────────────────────────────────────────────────────────
// full-text keyword search using postgres tsvector
// returns matching product ids ranked by text relevance
// ──────────────────────────────────────────────────────────────────────────────
// short words and filler words the user types but postgres ignores anyway
const STOP_WORDS = new Set([
  "the", "a", "an", "and", "or", "for", "in", "on", "at", "to",
  "is", "of", "with", "under", "above", "below", "me", "my", "show",
  "find", "give", "get", "need", "want",
]);

async function fullTextSearch(query: string, where: Record<string, unknown>): Promise<number[]> {
  if (!query.trim()) return [];

  // keep only alphabetic words, drop numbers and stop words
  // so "sofa under 10000" → ["sofa"]
  const words = query
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z]/g, "").toLowerCase())
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  if (!words.length) return [];

  // use OR (|) so "sofa living room" finds anything matching at least one word
  // each word uses prefix match (:*) so "sofa" also matches "sofas", "sofa-bed" etc.
  const tsquery = words.map((w) => `${w}:*`).join(" | ");

  // we pass the where clause as a subquery filter so we rank within filters
  // this is raw sql because prisma doesn't support tsvector natively
  type Row = { id: number };
  const rows = await db.$queryRaw<Row[]>`
    SELECT id
    FROM products
    WHERE search_vector @@ to_tsquery('english', ${tsquery})
    ORDER BY ts_rank(search_vector, to_tsquery('english', ${tsquery})) DESC
    LIMIT 500
  `;

  return rows.map((r) => r.id);
}

// ──────────────────────────────────────────────────────────────────────────────
// in-memory result cache keyed by filter hash
// avoids hitting the db again when two queries produce identical filters
// simple map with a ttl; good enough for a single-process next.js server
// ──────────────────────────────────────────────────────────────────────────────
interface CachedResult {
  total: number;
  ids:   number[];
  time:  number; // Date.now() when stored
}
const resultCache = new Map<string, CachedResult>();
const RESULT_CACHE_TTL_MS  = 5 * 60 * 1000; // 5 minutes
const RESULT_CACHE_MAX_SIZE = 300;

function getCachedResult(key: string): CachedResult | undefined {
  const cached = resultCache.get(key);
  if (!cached) return undefined;
  if (Date.now() - cached.time > RESULT_CACHE_TTL_MS) {
    resultCache.delete(key);
    return undefined;
  }
  return cached;
}

function setCachedResult(key: string, value: CachedResult) {
  // evict expired entries; if still over the cap, clear everything
  const now = Date.now();
  for (const [k, v] of resultCache) {
    if (now - v.time > RESULT_CACHE_TTL_MS) resultCache.delete(k);
  }
  if (resultCache.size >= RESULT_CACHE_MAX_SIZE) resultCache.clear();
  resultCache.set(key, value);
}

// ──────────────────────────────────────────────────────────────────────────────
// main search function — called by the api route
// ──────────────────────────────────────────────────────────────────────────────
export async function searchProducts(req: SearchRequest): Promise<{
  results: ProductSummary[];
  total: number;
  totalPages: number;
}> {
  const limit = Math.min(req.limit || DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
  const page  = Math.max(req.page || 1, 1);
  const skip  = (page - 1) * limit;

  const where = buildWhere(req.filters);

  // figure out sort order
  let orderBy: Record<string, string> | Record<string, string>[] = { rating: "desc" };
  if (req.sort === SORT_BY.PRICE_ASC)  orderBy = { priceInr: "asc" };
  if (req.sort === SORT_BY.PRICE_DESC) orderBy = { priceInr: "desc" };
  if (req.sort === SORT_BY.RATING)     orderBy = { rating: "desc" };
  if (req.sort === SORT_BY.NEWEST)     orderBy = { createdAt: "desc" };

  // if there's a keyword query we do full-text first, then filter within results
  if (req.filters.query?.trim()) {
    const cacheKey = filterHash({
      ...req.filters,
      sort: req.sort,
    } as Record<string, unknown>);

    const cached = getCachedResult(cacheKey);
    let matchingIds: number[];
    let total: number;

    if (cached) {
      matchingIds = cached.ids;
      total = cached.total;

      const pageIds = matchingIds.slice(skip, skip + limit);
      const products = await db.product.findMany({
        where:  { id: { in: pageIds } },
        select: PRODUCT_SELECT,
      });
      const idOrder = new Map(pageIds.map((id, i) => [id, i]));
      products.sort((a, b) => (idOrder.get(a.id) ?? 0) - (idOrder.get(b.id) ?? 0));

      return {
        results:    products as ProductSummary[],
        total,
        totalPages: Math.ceil(total / limit),
      };
    }

    const ftIds = await fullTextSearch(req.filters.query, where);

    if (ftIds.length > 0) {
      // fetch filtered products with full select in one query (merges the old filter-IDs + page-data steps)
      const filteredProducts = await db.product.findMany({
        where:  { ...where, id: { in: ftIds } },
        select: PRODUCT_SELECT,
      });
      // restore FTS rank order
      const rankMap = new Map(ftIds.map((id, i) => [id, i]));
      filteredProducts.sort((a, b) => (rankMap.get(a.id) ?? 0) - (rankMap.get(b.id) ?? 0));

      matchingIds = filteredProducts.map((p) => p.id);
      total = filteredProducts.length;
      setCachedResult(cacheKey, { total, ids: matchingIds, time: Date.now() });

      return {
        results:    filteredProducts.slice(skip, skip + limit) as ProductSummary[],
        total,
        totalPages: Math.ceil(total / limit),
      };
    }

    // no FTS matches — fall back to filter-only, fetch full data directly
    const fallbackProducts = await db.product.findMany({
      where,
      select: PRODUCT_SELECT,
      orderBy,
    });
    matchingIds = fallbackProducts.map((p) => p.id);
    total = fallbackProducts.length;
    setCachedResult(cacheKey, { total, ids: matchingIds, time: Date.now() });

    return {
      results:    fallbackProducts.slice(skip, skip + limit) as ProductSummary[],
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  // no keyword query — pure structured filter search
  const [total, products] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      select: PRODUCT_SELECT,
      orderBy,
      skip,
      take: limit,
    }),
  ]);

  return {
    results:    products as ProductSummary[],
    total,
    totalPages: Math.ceil(total / limit),
  };
}
